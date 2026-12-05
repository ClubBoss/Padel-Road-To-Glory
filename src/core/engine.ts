import { settleSponsorship } from './progression/sponsorship';
import { DEVELOPMENT_PROGRAMS, developmentCareerXp, isLegacyDevelopmentRun } from './progression/developmentPrograms';
/**
 * Pure deterministic simulation engine for Padel: Road to Glory (P00 Sports Foundation).
 * Zero React, Phaser, browser timer, or Math.random dependencies.
 * Preserves:
 * - Single main athlete activity + valid Up Next queue (max 2)
 * - Strict chronological tick resolution (deliveries -> active completion -> queued start)
 * - Bounded 8-hour offline progression + clock rollback protection
 * - Exact discrete-unit partial settlement on Stop + truthful completion receipts
 * - Separate permanent abilities (Power/Agility/Control + Skills) vs temporary Readiness
 * - Partner chemistry, court side selection, and retroactive Chapter 1 goal claims
 */

import type { ActivityDef } from './types';
import { LOB_PERK_ID, settleTargetedPractice } from './builds/techniquePractice';
import { COASTAL_EXCHANGE, ARENA_EXCHANGE, worldActivityBlocker } from './world/worldJourney';
import { HOMES, homeId } from './progression/housing';
import {
  ACTIVITIES_CATALOG,
  ALL_SKILL_IDS,
  BACKGROUNDS_CATALOG,
  CHAPTER_1_GOALS,
  EQUIPMENT_CATALOG,
  PARTNERS_CATALOG,
  getCareerXpThreshold,
  getSkillXpThreshold,
} from '../content/catalogs/gameCatalog';
import { partnerActivityBlocker, recordPairProgress, PARTNER_DRILLS } from './world/pairHistory';
import { advanceDeliveries } from './delivery/delivery';
import { createInitialDiscoveryState, syncDiscoveryState } from './discovery/discovery';
import { canAffordOrdinaryPurchase, creditCash, debitCash, createInitialLedger } from './economy/ledger';
import {
  applyReadinessDelta,
  createInitialReadiness,
  getReadinessEfficiencyMultiplier,
} from './needs/needs';
import { getEquipmentAggregateEffects } from './progression/effects';
import {
  MAX_ACTIVITY_QUEUE_LENGTH,
  MAX_OFFLINE_ELAPSED_MS,
  PRODUCT_ID,
  SAVE_SCHEMA_VERSION,
  type ActiveActivity,
  type ActivityCompletionReceipt,
  type AthleteState,
  type BackgroundId,
  type ChapterGoalDef,
  type CourtSide,
  type PrimaryAxisId,
  type ReadinessState,
  type SkillId,
  type SkillsState,
  type StoppedQueueNotice,
} from './types';

function createInitialSkills(): SkillsState {
  const skills = {} as SkillsState;
  for (const id of ALL_SKILL_IDS) {
    skills[id] = { level: 1, xp: 0 };
  }
  return skills;
}

function createInitialPartnerChemistry(): Record<string, number> {
  const chem: Record<string, number> = {};
  for (const partner of Object.values(PARTNERS_CATALOG)) {
    chem[partner.id] = partner.baseChemistry;
  }
  return chem;
}

export function createInitialAthleteState(
  backgroundId: BackgroundId,
  nowMs: number,
  athleteName = 'Alex',
): AthleteState {
  const bg = BACKGROUNDS_CATALOG[backgroundId] ?? BACKGROUNDS_CATALOG.cafe_runner;
  const trimmedName = athleteName.trim().slice(0, 18) || 'Alex';

  const defaultPartnerId =
    bg.preferredSideDefault === 'left' ? 'partner_sofia' : 'partner_mateo';

  return {
    productId: PRODUCT_ID,
    schemaVersion: SAVE_SCHEMA_VERSION,
    saveRevision: 1,
    createdAtMs: nowMs,
    lastTickAtMs: nowMs,
    careerStarted: false,
    athleteName: trimmedName,
    backgroundId: bg.id,
    preferredSide: bg.preferredSideDefault,
    selectedPartnerId: defaultPartnerId,
    partnerChemistry: createInitialPartnerChemistry(),
    careerLevel: 1,
    careerXp: 0,
    reputation: 0,
    unspentAxisPoints: 1,
    axes: {
      power: 4 + (bg.axisBonuses.power ?? 0),
      agility: 4 + (bg.axisBonuses.agility ?? 0),
      control: 4 + (bg.axisBonuses.control ?? 0),
    },
    readiness: createInitialReadiness(),
    skills: createInitialSkills(),
    perkMastery: {
      [bg.startingPerkId]: { level: 1, xp: 0 },
    },
    loadout: {
      equippedPerkIds: [bg.startingPerkId],
      maxCapacity: 4,
    },
    economy: createInitialLedger(bg.startingCashCents),
    ownedItemIds: [
      bg.startingRacketId,
      'bed_starter',
      'gear_starter_mat',
      'desk_starter',
      'decor_starter',
    ],
    equippedItems: {
      racket: bg.startingRacketId,
      bed: 'bed_starter',
      training_gear: 'gear_starter_mat',
      desk: 'desk_starter',
      decor: 'decor_starter',
    },
    deliveries: [],
    activeActivity: null,
    activityQueue: [],
    lastActivityReceipt: null,
    stoppedQueueNotice: null,
    story: {
      home: 'spare_room',
      coachIntroSeen: false,
      chapterIndex: 1,
      claimedGoalIds: [],
      completedWorkShifts: 0,
      completedTrainingSessions: 0,
      completedRecoverySessions: 0,
      courtPreviewVisits: 0,
    },
    discovery: createInitialDiscoveryState(),
    settings: {
      muted: false,
      reducedMotion: false,
      textScale: 'normal',
    },
    offlineSummary: null,
    rngCounter: 0,
    league: { rating: 100, totalPlayed: 0, totalWins: 0, historyStartRating: 100, seasonTrainingBaseline: 0, results: [] },
  };
}

// ---------------------------------------------------------------------------
// Activity Wage / Reward Calculations (Snapshotted at Start)
// ---------------------------------------------------------------------------

export function computeExpectedWorkPayCents(state: AthleteState, activityId: string): number {
  const act = ACTIVITIES_CATALOG[activityId];
  if (!act || act.basePayCents <= 0) return 0;
  const mods = getEquipmentAggregateEffects(state.equippedItems);
  const careerMult = 1 + Math.min(0.4, (state.careerLevel - 1) * 0.04);
  const gearMult = 1 + mods.workPayBonusPct / 100;
  return Math.round(act.basePayCents * careerMult * gearMult);
}

export function activityDurationSec(state: AthleteState, act: ActivityDef): number {
  return act.durationSec - (act.id === 'rest_bed_recovery' ? HOMES[homeId(state)].restSecondsSaved : 0);
}

export function canStartActivity(
  state: AthleteState,
  activityId: string,
  ignoreBusy = false,
): { allowed: boolean; reason?: string } {
  const act = ACTIVITIES_CATALOG[activityId];
  if (!act) return { allowed: false, reason: 'Unknown activity.' };
  const worldBlocker=worldActivityBlocker(state,activityId);
  if(worldBlocker)return {allowed:false,reason:worldBlocker};
  const pairBlocker=partnerActivityBlocker(state,activityId);
  if(pairBlocker)return {allowed:false,reason:pairBlocker};
  if (!ignoreBusy && state.activeActivity) {
    return { allowed: false, reason: 'Finish or stop your current activity first.' };
  }
  if (state.readiness.energy < act.minEnergyRequired) {
    return {
      allowed: false,
      reason: `Needs ${act.minEnergyRequired} Energy (have ${state.readiness.energy}). Rest on Bed for free.`,
    };
  }
  if (act.maxFatigueAllowed !== undefined && state.readiness.fatigue > act.maxFatigueAllowed) {
    return {
      allowed: false,
      reason: `Fatigue too high (${state.readiness.fatigue}/${act.maxFatigueAllowed}). Take a free Stretch or Rest.`,
    };
  }
  if (act.requiredLeagueMatches !== undefined && state.league.totalPlayed < act.requiredLeagueMatches) {
    return { allowed: false, reason: 'Play ' + act.requiredLeagueMatches + ' league fixtures to gain club experience.' };
  }
  if (act.requiredSkillLevel) {
    const curLvl = state.skills[act.requiredSkillLevel.skill]?.level ?? 1;
    if (curLvl < act.requiredSkillLevel.level) {
      return {
        allowed: false,
        reason: `Requires ${act.requiredSkillLevel.skill.replace('_', ' ')} Lv ${act.requiredSkillLevel.level}.`,
      };
    }
  }
  if (act.requiredReputation !== undefined && state.reputation < act.requiredReputation) {
    return {
      allowed: false,
      reason: `Requires ${act.requiredReputation} Reputation.`,
    };
  }
  if (act.costCents > 0) {
    const afford = canAffordOrdinaryPurchase(state.economy, act.costCents);
    if (!afford.allowed) {
      return { allowed: false, reason: afford.reason };
    }
  }
  return { allowed: true };
}

export function startActivity(
  state: AthleteState,
  activityId: string,
  nowMs: number,
): { state: AthleteState; error?: string } {
  const check = canStartActivity(state, activityId, false);
  if (!check.allowed) {
    return { state, error: check.reason };
  }
  const act = ACTIVITIES_CATALOG[activityId]!;
  let nextEconomy = state.economy;
  const instanceId = `act_${act.id}_${nowMs}_${state.rngCounter + 1}`;

  if (act.costCents > 0) {
    const debited = debitCash(nextEconomy, act.costCents, `tx_act_cost_${instanceId}`);
    if (!debited.applied) {
      return { state, error: debited.error };
    }
    nextEconomy = debited.ledger;
  }

  const durationMs = activityDurationSec(state, act) * 1000;
  const rewardCentsTotal =
    act.category === 'work' ? computeExpectedWorkPayCents(state, act.id) : 0;

  const active: ActiveActivity = {
    instanceId,
    activityId: act.id,
    startedAtMs: nowMs,
    endsAtMs: nowMs + durationMs,
    durationMs,
    discreteUnitsTotal: act.discreteUnits,
    discreteUnitsSettled: 0,
    rewardCentsTotal,
    partnerIdAtStart: state.selectedPartnerId,
    settled: false,
  };

  return {
    state: {
      ...state,
      economy: nextEconomy,
      activeActivity: active,
      stoppedQueueNotice: null,
      rngCounter: state.rngCounter + 1,
    },
  };
}

// ---------------------------------------------------------------------------
// Activity Progress Metrics & Discrete Unit Settlement
// ---------------------------------------------------------------------------

export interface ActiveActivityProgressMetrics {
  elapsedMs: number;
  remainingMs: number;
  progressFraction: number;
  completedUnits: number;
  totalUnits: number;
  creditedCashCents: number;
  expectedTotalCashCents: number;
}

export function getActiveActivityProgressMetrics(
  active: ActiveActivity,
  nowMs: number,
): ActiveActivityProgressMetrics {
  const elapsedMs = Math.max(0, Math.min(active.durationMs, nowMs - active.startedAtMs));
  const remainingMs = Math.max(0, active.endsAtMs - nowMs);
  const progressFraction = active.durationMs > 0 ? elapsedMs / active.durationMs : 1;
  const completedUnits = Math.min(
    active.discreteUnitsTotal,
    Math.floor(progressFraction * active.discreteUnitsTotal),
  );
  const creditedCashCents =
    active.discreteUnitsTotal > 0
      ? Math.floor((active.rewardCentsTotal * completedUnits) / active.discreteUnitsTotal)
      : 0;

  return {
    elapsedMs,
    remainingMs,
    progressFraction,
    completedUnits,
    totalUnits: active.discreteUnitsTotal,
    creditedCashCents,
    expectedTotalCashCents: active.rewardCentsTotal,
  };
}

export function addSkillXp(
  skills: SkillsState,
  additions: Partial<Record<SkillId, number>>,
): SkillsState {
  let changed = false;
  const next = { ...skills };
  for (const [key, xpAdd] of Object.entries(additions)) {
    if (!xpAdd || xpAdd <= 0) continue;
    const skillId = key as SkillId;
    const current = next[skillId];
    if (!current) continue;
    let level = current.level;
    let xp = current.xp + Math.round(xpAdd);
    while (xp >= getSkillXpThreshold(level)) {
      xp -= getSkillXpThreshold(level);
      level += 1;
    }
    next[skillId] = { level, xp };
    changed = true;
  }
  return changed ? next : skills;
}

export function addCareerXp(
  careerLevel: number,
  careerXp: number,
  unspentAxisPoints: number,
  xpGain: number,
): { careerLevel: number; careerXp: number; unspentAxisPoints: number } {
  let level = careerLevel;
  let xp = careerXp + Math.max(0, Math.round(xpGain));
  let pts = unspentAxisPoints;
  while (xp >= getCareerXpThreshold(level)) {
    xp -= getCareerXpThreshold(level);
    level += 1;
    pts += 1;
  }
  return { careerLevel: level, careerXp: xp, unspentAxisPoints: pts };
}

function settleActiveActivity(
  state: AthleteState,
  completedUnits: number,
  completedAtMs: number,
  wasPartial: boolean,
): { state: AthleteState; receipt: ActivityCompletionReceipt } {
  const active = state.activeActivity!;
  const act = ACTIVITIES_CATALOG[active.activityId]!;
  const totalUnits = Math.max(1, active.discreteUnitsTotal);
  const safeUnits = Math.max(0, Math.min(totalUnits, completedUnits));
  const ratio = safeUnits / totalUnits;

  const mods = getEquipmentAggregateEffects(state.equippedItems);
  const readinessMult = getReadinessEfficiencyMultiplier(state.readiness);

  // Cash reward (proportional to discrete units, exact integer cents)
  const cashEarnedCents =
    active.rewardCentsTotal > 0 ? Math.floor((active.rewardCentsTotal * safeUnits) / totalUnits) : 0;

  let nextEconomy = state.economy;
  if (cashEarnedCents > 0) {
    const credited = creditCash(
      nextEconomy,
      cashEarnedCents,
      `tx_act_pay_${active.instanceId}`,
    );
    nextEconomy = credited.ledger;
  }

  // Training / Career XP
  const trainingBoost =
    act.category === 'training' ? (1 + mods.trainingXpBonusPct / 100) * readinessMult : 1;
  const careerXpEarned = Math.round(act.careerXp * ratio * (act.category === 'training' ? trainingBoost : 1));
  const skillXpEarned: Partial<Record<SkillId, number>> = {};
  for (const [k, v] of Object.entries(act.skillXp)) {
    if (!v) continue;
    const gained = Math.round(v * ratio * trainingBoost);
    if (gained > 0) {
      skillXpEarned[k as SkillId] = gained;
    }
  }

  // Readiness delta with home recovery modifiers
  const appliedDelta: Partial<ReadinessState> = {};
  if (act.readinessDelta.energy !== undefined) {
    let e = act.readinessDelta.energy * ratio;
    if (act.category === 'rest' && e > 0) {
      e *= 1 + mods.restRecoveryBonusPct / 100;
    }
    appliedDelta.energy = Math.round(e);
  }
  if (act.readinessDelta.nutrition !== undefined) {
    appliedDelta.nutrition = Math.round(act.readinessDelta.nutrition * ratio);
  }
  if (act.readinessDelta.morale !== undefined) {
    let m = act.readinessDelta.morale * ratio;
    if ((act.category === 'rest' || act.category === 'food') && m > 0) {
      m += mods.moraleRecoveryBonus * ratio;
    }
    appliedDelta.morale = Math.round(m);
  }
  if (act.readinessDelta.fatigue !== undefined) {
    let f = act.readinessDelta.fatigue * ratio;
    if (f < 0) {
      f -= mods.fatigueReliefBonus * ratio;
    }
    appliedDelta.fatigue = Math.round(f);
  }

  const nextReadiness = applyReadinessDelta(state.readiness, appliedDelta);
  const nextSkills = addSkillXp(state.skills, skillXpEarned);
  const techniquePractice = settleTargetedPractice(state, act.id, safeUnits);
  const careerUp = addCareerXp(
    state.careerLevel,
    state.careerXp,
    state.unspentAxisPoints,
    careerXpEarned,
  );
  const repGain = !wasPartial ? act.reputationGain : 0;

  // Chemistry nudge on court-location drills or pro-shop shift
  const nextChem = { ...state.partnerChemistry };
  if (!wasPartial && (act.location === 'court' || act.skillXp.partner_sync)) {
    const pid = active.partnerIdAtStart ?? state.selectedPartnerId;
    if (PARTNERS_CATALOG[pid]) nextChem[pid] = Math.min(100, (nextChem[pid] ?? PARTNERS_CATALOG[pid]!.baseChemistry) + (act.id === 'train_partner_session' || Object.values(PARTNER_DRILLS).includes(act.id) ? 5 : 2));
  }

  const pairSession=!wasPartial&&(act.id==='train_partner_session'||Object.values(PARTNER_DRILLS).includes(act.id));
  const nextStory = {
    ...(pairSession?recordPairProgress(state.story,active.partnerIdAtStart??state.selectedPartnerId,'session'):state.story),
    ...(!wasPartial&&safeUnits===totalUnits&&act.id===COASTAL_EXCHANGE?{coastalAcademyVisited:true as const}:{}),
    ...(!wasPartial&&safeUnits===totalUnits&&act.id===ARENA_EXCHANGE?{championsArenaVisited:true as const}:{}),
    completedWorkShifts:
      state.story.completedWorkShifts + (!wasPartial && act.category === 'work' ? 1 : 0),
    completedTrainingSessions:
      state.story.completedTrainingSessions + (!wasPartial && act.category === 'training' ? 1 : 0),
    completedRecoverySessions:
      state.story.completedRecoverySessions +
      (!wasPartial && (act.category === 'rest' || act.category === 'food') ? 1 : 0),
  };

  const receipt: ActivityCompletionReceipt = {
    receiptId: `rcpt_${active.instanceId}`,
    activityId: act.id,
    activityName: act.name,
    category: act.category,
    completedAtMs,
    completedUnits: safeUnits,
    totalUnits,
    wasPartial,
    cashEarnedCents,
    careerXpEarned,
    skillXpEarned,
    ...(Object.keys(techniquePractice.gains).length ? { techniquePracticeGains: techniquePractice.gains } : {}),
    ...(techniquePractice.gains[LOB_PERK_ID] ? { techniquePracticeEarned: techniquePractice.gains[LOB_PERK_ID] } : {}),
    reputationEarned: repGain,
    needsDelta: appliedDelta,
  };

  let nextState: AthleteState = {
    ...state,
    economy: nextEconomy,
    readiness: nextReadiness,
    skills: nextSkills,
    perkMastery: techniquePractice.perkMastery,
    careerLevel: careerUp.careerLevel,
    careerXp: careerUp.careerXp,
    unspentAxisPoints: careerUp.unspentAxisPoints,
    reputation: state.reputation + repGain,
    partnerChemistry: nextChem,
    activeActivity: null,
    lastActivityReceipt: receipt,
    story: nextStory,
  };

  nextState = evaluateAndClaimChapterGoals(nextState);
  nextState = { ...nextState, discovery: syncDiscoveryState(nextState) };

  return { state: nextState, receipt };
}

export function stopActiveActivity(
  state: AthleteState,
  nowMs: number,
): { state: AthleteState; receipt?: ActivityCompletionReceipt } {
  if (!state.activeActivity) return { state };
  const metrics = getActiveActivityProgressMetrics(state.activeActivity, nowMs);
  const { state: settled, receipt } = settleActiveActivity(
    state,
    metrics.completedUnits,
    nowMs,
    metrics.completedUnits < metrics.totalUnits,
  );
  return { state: settled, receipt };
}

// ---------------------------------------------------------------------------
// Activity Queue (Up Next, Max 2 Slots, Truthful Revalidation)
// ---------------------------------------------------------------------------

export function enqueueActivity(
  state: AthleteState,
  activityId: string,
  nowMs: number,
): { state: AthleteState; error?: string } {
  if (!ACTIVITIES_CATALOG[activityId]) {
    return { state, error: 'Unknown activity.' };
  }
  if (state.activityQueue.length >= MAX_ACTIVITY_QUEUE_LENGTH) {
    return {
      state,
      error: `Up Next queue is full (${MAX_ACTIVITY_QUEUE_LENGTH}/${MAX_ACTIVITY_QUEUE_LENGTH}). Replace a slot or remove one first.`,
    };
  }
  // If athlete is completely idle, start immediately instead of queuing behind nothing
  if (!state.activeActivity) {
    return startActivity(state, activityId, nowMs);
  }
  const queueItemId = `q_${activityId}_${nowMs}_${state.activityQueue.length + 1}`;
  return {
    state: {
      ...state,
      activityQueue: [
        ...state.activityQueue,
        { queueItemId, activityId, queuedAtMs: nowMs },
      ],
      stoppedQueueNotice: null,
    },
  };
}

export function replaceQueuedActivity(
  state: AthleteState,
  slotIndex: number,
  activityId: string,
  nowMs: number,
): { state: AthleteState; error?: string } {
  if (!ACTIVITIES_CATALOG[activityId]) return { state, error: 'Unknown activity.' };
  if (slotIndex < 0 || slotIndex >= state.activityQueue.length) {
    return { state, error: 'Invalid queue slot.' };
  }
  const nextQueue = state.activityQueue.map((item, idx) =>
    idx === slotIndex
      ? { queueItemId: `q_${activityId}_${nowMs}_${idx}`, activityId, queuedAtMs: nowMs }
      : item,
  );
  return {
    state: { ...state, activityQueue: nextQueue, stoppedQueueNotice: null },
  };
}

export function removeQueuedActivity(state: AthleteState, queueItemId: string): AthleteState {
  return {
    ...state,
    activityQueue: state.activityQueue.filter((q) => q.queueItemId !== queueItemId),
  };
}

export function clearActivityQueue(state: AthleteState): AthleteState {
  return {
    ...state,
    activityQueue: [],
  };
}

function tryStartNextQueuedActivity(
  state: AthleteState,
  atMs: number,
): { state: AthleteState; startedName?: string; stoppedNotice?: StoppedQueueNotice } {
  if (state.activeActivity || state.activityQueue.length === 0) {
    return { state };
  }
  const [nextItem, ...rest] = state.activityQueue;
  if (!nextItem) return { state };

  const act = ACTIVITIES_CATALOG[nextItem.activityId];
  const check = canStartActivity(state, nextItem.activityId, false);
  if (!check.allowed || !act) {
    const notice: StoppedQueueNotice = {
      noticeId: `qstop_${nextItem.queueItemId}_${atMs}`,
      activityId: nextItem.activityId,
      activityName: act?.name ?? nextItem.activityId,
      reason: check.reason ?? 'Requirements no longer met.',
      occurredAtMs: atMs,
    };
    return {
      state: {
        ...state,
        activityQueue: [],
        stoppedQueueNotice: notice,
      },
      stoppedNotice: notice,
    };
  }

  const started = startActivity({ ...state, activityQueue: rest }, nextItem.activityId, atMs);
  if (started.error) {
    const notice: StoppedQueueNotice = {
      noticeId: `qstop_${nextItem.queueItemId}_${atMs}`,
      activityId: nextItem.activityId,
      activityName: act.name,
      reason: started.error,
      occurredAtMs: atMs,
    };
    return {
      state: {
        ...state,
        activityQueue: [],
        stoppedQueueNotice: notice,
      },
      stoppedNotice: notice,
    };
  }

  // Reconcile receipt so it accurately reports the auto-started queued activity
  const nextReceipt = started.state.lastActivityReceipt
    ? { ...started.state.lastActivityReceipt, queuedNextActivityName: act.name }
    : null;

  return {
    state: {
      ...started.state,
      lastActivityReceipt: nextReceipt,
    },
    startedName: act.name,
  };
}

// ---------------------------------------------------------------------------
// Chronological Clock Tick & Bounded Offline Simulation
// ---------------------------------------------------------------------------

export function processClockTick(
  state: AthleteState,
  nowMs: number,
  options?: { recordOfflineSummaryIfSignificant?: boolean },
): AthleteState {
  // Clock rollback safety: never go backwards or corrupt state
  if (!Number.isFinite(nowMs) || nowMs <= state.lastTickAtMs) {
    return state;
  }

  const rawElapsedMs = nowMs - state.lastTickAtMs;
  const wasCapped = rawElapsedMs > MAX_OFFLINE_ELAPSED_MS;
  const cappedMs = Math.min(rawElapsedMs, MAX_OFFLINE_ELAPSED_MS);
  const targetMs = state.lastTickAtMs + cappedMs;

  const startCash = state.economy.cashCents;
  const startXp = state.careerXp + state.careerLevel * 1000;
  const activitiesCompleted: string[] = [];
  const deliveriesInstalled: string[] = [];
  let lastStoppedNotice: StoppedQueueNotice | undefined;

  let cur = state;
  let guard = 0;

  while (guard < 32) {
    guard += 1;
    // Find earliest event <= targetMs among active deliveries and active activity completion
    let nextEventMs = targetMs + 1;

    for (const d of cur.deliveries) {
      if (d.status === 'ordered' && d.dispatchAtMs <= targetMs && d.dispatchAtMs < nextEventMs) {
        nextEventMs = d.dispatchAtMs;
      }
      if (
        (d.status === 'ordered' || d.status === 'in_transit') &&
        d.arrivalAtMs <= targetMs &&
        d.arrivalAtMs < nextEventMs
      ) {
        nextEventMs = d.arrivalAtMs;
      }
    }

    if (cur.activeActivity && cur.activeActivity.endsAtMs <= targetMs && cur.activeActivity.endsAtMs < nextEventMs) {
      nextEventMs = cur.activeActivity.endsAtMs;
    }

    if (nextEventMs > targetMs) break;

    // 1. Advance deliveries due at nextEventMs first
    const delRes = advanceDeliveries(cur, nextEventMs);
    cur = delRes.state;
    for (const id of delRes.installedItemIds) {
      const name = EQUIPMENT_CATALOG[id]?.name ?? id;
      deliveriesInstalled.push(name);
    }

    // 2. Complete active activity due at nextEventMs
    if (cur.activeActivity && cur.activeActivity.endsAtMs <= nextEventMs) {
      const settled = settleActiveActivity(
        cur,
        cur.activeActivity.discreteUnitsTotal,
        nextEventMs,
        false,
      );
      cur = settled.state;
      activitiesCompleted.push(settled.receipt.activityName);

      // 3. Immediately start next queued activity if valid
      const qRes = tryStartNextQueuedActivity(cur, nextEventMs);
      cur = qRes.state;
      if (qRes.stoppedNotice) {
        lastStoppedNotice = qRes.stoppedNotice;
      }
    }
  }

  // Final delivery pass at targetMs
  const finalDel = advanceDeliveries(cur, targetMs);
  cur = finalDel.state;
  for (const id of finalDel.installedItemIds) {
    deliveriesInstalled.push(EQUIPMENT_CATALOG[id]?.name ?? id);
  }

  const sponsorship = settleSponsorship(cur, nowMs);
  cur = sponsorship.state;
  const run = cur.developmentRun;
  const developmentCompleted = run && run.endsAtMs <= targetMs
    ? { id: run.id, xp: run.xp, endsAtMs: run.endsAtMs }
    : undefined;
  if (developmentCompleted && run) {
    const skill = DEVELOPMENT_PROGRAMS[developmentCompleted.id].skill;
    const careerBonus = isLegacyDevelopmentRun(run) ? 0 : developmentCareerXp(developmentCompleted.xp);
    cur = {
      ...cur,
      ...(careerBonus > 0
        ? addCareerXp(cur.careerLevel, cur.careerXp, cur.unspentAxisPoints, careerBonus)
        : {}),
      developmentRun: undefined,
      lastDevelopment: developmentCompleted,
      skills: addSkillXp(cur.skills, { [skill]: developmentCompleted.xp }),
    };
  }
  cur = evaluateAndClaimChapterGoals(cur);
  cur = {
    ...cur,
    lastTickAtMs: nowMs,
    discovery: syncDiscoveryState(cur),
  };

  // Optional welcome-back offline summary for absences >= 60s
  if (
    options?.recordOfflineSummaryIfSignificant &&
    rawElapsedMs >= 60_000 &&
    (activitiesCompleted.length > 0 || deliveriesInstalled.length > 0 || Boolean(lastStoppedNotice) || Boolean(developmentCompleted) || sponsorship.paidCents > 0)
  ) {
    const endXp = cur.careerXp + cur.careerLevel * 1000;
    cur = {
      ...cur,
      offlineSummary: {
        fromMs: state.lastTickAtMs,
        toMs: nowMs,
        cappedMs,
        wasCapped,
        activitiesCompleted,
        deliveriesInstalled,
        cashDeltaCents: cur.economy.cashCents - startCash,
        careerXpDelta: Math.max(0, endXp - startXp),
        stoppedQueueNotice: lastStoppedNotice,
        developmentCompleted,
        sponsorCashCents: sponsorship.paidCents || undefined,
      },
    };
  }

  return cur;
}

// ---------------------------------------------------------------------------
// Athlete Development, Partners & Goals
// ---------------------------------------------------------------------------

export function allocateAxisPoint(
  state: AthleteState,
  axis: PrimaryAxisId,
): { state: AthleteState; error?: string } {
  if (state.unspentAxisPoints <= 0) {
    return { state, error: 'No unspent axis points available.' };
  }
  return {
    state: {
      ...state,
      unspentAxisPoints: state.unspentAxisPoints - 1,
      axes: {
        ...state.axes,
        [axis]: state.axes[axis] + 1,
      },
    },
  };
}

export function selectPartner(
  state: AthleteState,
  partnerId: string,
): { state: AthleteState; error?: string } {
  const partner = PARTNERS_CATALOG[partnerId];
  if (!partner) return { state, error: 'Unknown partner.' };
  return {
    state: {
      ...state,
      selectedPartnerId: partner.id,
      partnerChemistry: {
        ...state.partnerChemistry,
        [partner.id]: state.partnerChemistry[partner.id] ?? partner.baseChemistry,
      },
    },
  };
}

export function setPreferredSide(state: AthleteState, side: CourtSide): AthleteState {
  if (state.preferredSide === side) return state;
  return {
    ...state,
    preferredSide: side,
  };
}

export function recordCourtPreviewVisit(state: AthleteState): AthleteState {
  const next: AthleteState = {
    ...state,
    story: {
      ...state.story,
      courtPreviewVisits: state.story.courtPreviewVisits + 1,
    },
  };
  const withGoals = evaluateAndClaimChapterGoals(next);
  return { ...withGoals, discovery: syncDiscoveryState(withGoals) };
}

export function getChapterGoalProgress(
  state: AthleteState,
  goalId: string,
): { current: number; target: number; achieved: boolean; label: string } {
  const upgradedCount = state.ownedItemIds.filter(
    (id) => (EQUIPMENT_CATALOG[id]?.tier ?? 1) >= 2,
  ).length;

  switch (goalId) {
    case 'goal_first_shift': {
      const c = Math.min(1, state.story.completedWorkShifts);
      return { current: c, target: 1, achieved: c >= 1, label: `${c}/1 shift` };
    }
    case 'goal_first_training': {
      const c = Math.min(1, state.story.completedTrainingSessions);
      return { current: c, target: 1, achieved: c >= 1, label: `${c}/1 drill` };
    }
    case 'goal_steady_week': {
      const w = Math.min(2, state.story.completedWorkShifts);
      const tr = Math.min(2, state.story.completedTrainingSessions);
      const total = w + tr;
      return {
        current: total,
        target: 4,
        achieved: w >= 2 && tr >= 2,
        label: `${w}/2 shifts · ${tr}/2 drills`,
      };
    }
    case 'goal_first_racket_or_gear': {
      const c = Math.min(1, upgradedCount);
      return { current: c, target: 1, achieved: c >= 1, label: `${c}/1 upgrade` };
    }
    case 'goal_visit_court_pair': {
      const c = Math.min(1, state.story.courtPreviewVisits);
      return { current: c, target: 1, achieved: c >= 1, label: `${c}/1 court check` };
    }
    default:
      return { current: 0, target: 1, achieved: false, label: '0/1' };
  }
}

export function evaluateAndClaimChapterGoals(state: AthleteState): AthleteState {
  let cur = state;
  for (const goal of CHAPTER_1_GOALS) {
    if (cur.story.claimedGoalIds.includes(goal.id)) continue;
    const prog = getChapterGoalProgress(cur, goal.id);
    if (!prog.achieved) continue;

    const careerUp = addCareerXp(
      cur.careerLevel,
      cur.careerXp,
      cur.unspentAxisPoints + goal.rewardAxisPoints,
      goal.rewardCareerXp,
    );

    cur = {
      ...cur,
      careerLevel: careerUp.careerLevel,
      careerXp: careerUp.careerXp,
      unspentAxisPoints: careerUp.unspentAxisPoints,
      reputation: cur.reputation + goal.rewardReputation,
      story: {
        ...cur.story,
        claimedGoalIds: [...cur.story.claimedGoalIds, goal.id],
      },
    };
  }
  return cur;
}

export function getActiveChapterGoal(state: AthleteState): ChapterGoalDef | null {
  return CHAPTER_1_GOALS.find((g) => !state.story.claimedGoalIds.includes(g.id)) ?? null;
}

export function getCompletedActivityReceipt(
  state: AthleteState,
): ActivityCompletionReceipt | null {
  return state.lastActivityReceipt;
}
