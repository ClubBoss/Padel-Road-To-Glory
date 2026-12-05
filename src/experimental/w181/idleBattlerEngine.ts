/**
 * W18.1 ISOLATED EXPERIMENTAL PROTOTYPE — VARIANT BETA
 * Champion-Gated Sports Idle Battler (Pure Deterministic Engine).
 *
 * STRICT ISOLATION GUARANTEES:
 * - Zero access to canonical localStorage, IndexedDB, or production gameStore.
 * - Zero mutation of production saves or competition progress.
 * - Uses genuine `simulatePracticeMatch`, canonical ledger (`creditCash`/`debitCash`),
 *   real `racketTuning`, real `partnerGrowth`, and deterministic seeds.
 * - Zero guaranteed arbitrary cash printing; every encounter outcome derives from
 *   actual athlete axes, equipment tuning, partner chemistry/growth, game plan, and rival axes.
 * - Unattended frontier champion advancement is strictly disabled: champion encounters
 *   require explicit deliberate player initiation.
 */

import { EQUIPMENT_CATALOG, PARTNERS_CATALOG } from '../../content/catalogs/gameCatalog';
import { creditCash, debitCash } from '../../core/economy/ledger';
import { addCareerXp, addSkillXp, allocateAxisPoint, selectPartner, setPreferredSide } from '../../core/engine';
import { matchSkillExperience } from '../../core/match/matchExperience';
import { simulatePracticeMatch, type PracticeMatch } from '../../core/match/practiceMatch';
import type { MatchPlan } from '../../core/match/rallyTrace';
import { applyReadinessDelta } from '../../core/needs/needs';
import { getRacketTuningLevel, racketTuningMatchModifiers, tuneRacket } from '../../core/progression/racketTuning';
import type { AthleteState, CourtSide, PrimaryAxes, PrimaryAxisId } from '../../core/types';
import { recordPairProgress } from '../../core/world/pairHistory';

export interface FrontierRivalDef {
  readonly name: string;
  readonly style: string;
  readonly axes: Readonly<PrimaryAxes>;
}

export interface FrontierDef {
  readonly index: number;
  readonly id: 'municipal' | 'regional_clay' | 'coastal_masters' | 'champions_arena';
  readonly name: string;
  readonly subtitle: string;
  readonly ordinaryRivals: readonly [FrontierRivalDef, FrontierRivalDef];
  readonly champion: FrontierRivalDef;
  readonly ordinaryWinCents: number;
  readonly ordinaryLossCents: number;
  readonly ordinaryWinXp: number;
  readonly ordinaryLossXp: number;
  readonly championWinCents: number;
  readonly championLossCents: number;
  readonly championWinXp: number;
  readonly championLossXp: number;
}

/**
 * 4 genuine competitive frontiers with escalating rival strength and earned income tiers.
 * At calibration = 1.0 (Equal-Budget), ordinary payouts match canonical W18 Local/Regional/Champions scales.
 */
export const FRONTIERS: readonly FrontierDef[] = [
  {
    index: 0,
    id: 'municipal',
    name: 'Frontier 1 · Municipal Club',
    subtitle: 'Local neighborhood pairs guarding the club title',
    ordinaryRivals: [
      { name: 'Mia & Leo', style: 'Club Regulars', axes: { power: 5, agility: 5, control: 5 } },
      { name: 'Nora & Sam', style: 'Glass Retrievers', axes: { power: 4, agility: 8, control: 6 } },
    ],
    champion: {
      name: 'Inez & Dani',
      style: 'Municipal Champions · Power Finishers',
      axes: { power: 9, agility: 6, control: 8 },
    },
    ordinaryWinCents: 2000,
    ordinaryLossCents: 600,
    ordinaryWinXp: 36,
    ordinaryLossXp: 20,
    championWinCents: 6500,
    championLossCents: 1600,
    championWinXp: 75,
    championLossXp: 30,
  },
  {
    index: 1,
    id: 'regional_clay',
    name: 'Frontier 2 · Regional Clay Circuit',
    subtitle: 'Disciplined regional duos with crisp net pressure',
    ordinaryRivals: [
      { name: 'Lina & Hugo', style: 'Net Pressers', axes: { power: 8, agility: 8, control: 7 } },
      { name: 'Rafa & Bea', style: 'Lob Tacticians', axes: { power: 7, agility: 9, control: 8 } },
    ],
    champion: {
      name: 'Camila & Diego',
      style: 'Regional Champions · Net Tacticians',
      axes: { power: 11, agility: 10, control: 11 },
    },
    ordinaryWinCents: 3200,
    ordinaryLossCents: 1000,
    ordinaryWinXp: 52,
    ordinaryLossXp: 28,
    championWinCents: 11000,
    championLossCents: 2800,
    championWinXp: 110,
    championLossXp: 42,
  },
  {
    index: 2,
    id: 'coastal_masters',
    name: 'Frontier 3 · Coastal Masters',
    subtitle: 'High-tempo academy pairs testing complete builds',
    ordinaryRivals: [
      { name: 'Marcos & Elena', style: 'All-Court Tempo', axes: { power: 11, agility: 10, control: 10 } },
      { name: 'Nadia & Victor', style: 'Wall Specialists', axes: { power: 10, agility: 12, control: 11 } },
    ],
    champion: {
      name: 'Valeria & Tomas',
      style: 'Masters Champions · Counter-Punchers',
      axes: { power: 14, agility: 13, control: 13 },
    },
    ordinaryWinCents: 4800,
    ordinaryLossCents: 1400,
    ordinaryWinXp: 72,
    ordinaryLossXp: 38,
    championWinCents: 16500,
    championLossCents: 4200,
    championWinXp: 150,
    championLossXp: 56,
  },
  {
    index: 3,
    id: 'champions_arena',
    name: 'Frontier 4 · Champions Arena',
    subtitle: 'Premier exhibition arena with elite contenders',
    ordinaryRivals: [
      { name: 'Bruno & Alba', style: 'Arena Strikers', axes: { power: 14, agility: 14, control: 13 } },
      { name: 'Santi & Clara', style: 'Precision Veterans', axes: { power: 15, agility: 13, control: 14 } },
    ],
    champion: {
      name: 'Helena & Marco',
      style: 'Arena Legends · Complete Masters',
      axes: { power: 17, agility: 16, control: 17 },
    },
    ordinaryWinCents: 6800,
    ordinaryLossCents: 2000,
    ordinaryWinXp: 92,
    ordinaryLossXp: 48,
    championWinCents: 24000,
    championLossCents: 6000,
    championWinXp: 200,
    championLossXp: 75,
  },
] as const;

export type IncomeCalibration = 0.35 | 0.85 | 1.0 | 1.25;

export const MAX_AUTO_ORDINARY_BLOCK = 6;
export const MAX_OFFLINE_ORDINARY_MATCHES = 8;

export interface BattlerEncounterLog {
  readonly id: number;
  readonly kind: 'ordinary' | 'champion' | 'offline_ordinary';
  readonly frontierIndex: number;
  readonly rivalName: string;
  readonly won: boolean;
  readonly scoreLine: string;
  readonly cashCents: number;
  readonly xp: number;
  readonly frontierAdvanced?: boolean;
  readonly match: PracticeMatch;
}

export interface OfflineReturnSummary {
  readonly awayHours: number;
  readonly encountersSimulated: number;
  readonly wins: number;
  readonly losses: number;
  readonly cashCents: number;
  readonly xp: number;
  readonly frontierName: string;
}

export interface IdleBattlerState {
  readonly athlete: AthleteState;
  readonly frontierIndex: number;
  readonly highestClearedFrontier: number; // -1 none cleared, 0..3 cleared
  readonly arenaTitles: number;
  readonly encounterSeq: number;
  readonly ordinaryWinsAtFrontier: number;
  readonly championAttemptsAtFrontier: number;
  readonly championDefeatsTotal: number;
  readonly championWinsTotal: number;
  readonly autoBlockRemaining: number;
  readonly incomeCalibration: IncomeCalibration;
  readonly lastLog: readonly BattlerEncounterLog[];
  readonly lastOfflineReturn: OfflineReturnSummary | null;
}

function scaleCents(base: number, calibration: IncomeCalibration): number {
  return Math.max(100, Math.round((base * calibration) / 100) * 100);
}

export function createIdleBattlerState(
  athlete: AthleteState,
  options?: {
    frontierIndex?: number;
    incomeCalibration?: IncomeCalibration;
    ordinaryWinsAtFrontier?: number;
    championAttemptsAtFrontier?: number;
    championDefeatsTotal?: number;
  },
): IdleBattlerState {
  const idx = Math.max(0, Math.min(FRONTIERS.length - 1, options?.frontierIndex ?? 0));
  return {
    athlete: { ...athlete, careerStarted: true },
    frontierIndex: idx,
    highestClearedFrontier: idx - 1,
    arenaTitles: 0,
    encounterSeq: 0,
    ordinaryWinsAtFrontier: options?.ordinaryWinsAtFrontier ?? 0,
    championAttemptsAtFrontier: options?.championAttemptsAtFrontier ?? 0,
    championDefeatsTotal: options?.championDefeatsTotal ?? 0,
    championWinsTotal: 0,
    autoBlockRemaining: 0,
    incomeCalibration: options?.incomeCalibration ?? 1.0,
    lastLog: [],
    lastOfflineReturn: null,
  };
}

export function currentFrontier(b: IdleBattlerState): FrontierDef {
  return FRONTIERS[b.frontierIndex] ?? FRONTIERS[0]!;
}

export function nextOrdinaryRival(b: IdleBattlerState): FrontierRivalDef {
  const f = currentFrontier(b);
  return f.ordinaryRivals[b.encounterSeq % f.ordinaryRivals.length]!;
}

export function canChallengeFrontierChampion(b: IdleBattlerState): { allowed: boolean; reason?: string } {
  if (b.ordinaryWinsAtFrontier < 2 && b.championAttemptsAtFrontier === 0) {
    return {
      allowed: false,
      reason: `Earn ${2 - b.ordinaryWinsAtFrontier} more ordinary frontier win${2 - b.ordinaryWinsAtFrontier === 1 ? '' : 's'} to draw the Champion.`,
    };
  }
  return { allowed: true };
}

function applyEncounterSettlement(
  b: IdleBattlerState,
  kind: 'ordinary' | 'champion' | 'offline_ordinary',
  rival: FrontierRivalDef,
  match: PracticeMatch,
  cashCents: number,
  xp: number,
): { next: IdleBattlerState; entry: BattlerEncounterLog } {
  const won = match.winner === 'player_pair';
  const f = currentFrontier(b);
  const seq = b.encounterSeq + 1;
  const ledgerRes = creditCash(b.athlete.economy, cashCents, `w181_beta:${kind}:${f.id}:${seq}`);
  const partnerId = b.athlete.selectedPartnerId;
  const partner = PARTNERS_CATALOG[partnerId];
  const nextChem = partner
    ? {
        ...b.athlete.partnerChemistry,
        [partner.id]: Math.min(100, (b.athlete.partnerChemistry[partner.id] ?? partner.baseChemistry) + (kind === 'champion' ? 4 : 2)),
      }
    : b.athlete.partnerChemistry;
  const skillXp = matchSkillExperience(match.events);
  const activeRacketId = b.athlete.equippedItems.racket;
  const tuneMods = racketTuningMatchModifiers(activeRacketId, getRacketTuningLevel(b.athlete, activeRacketId));

  // Gentle condition swing for ordinary encounters so idle-battler loop stays fluid without mandatory micromanagement
  const fatigueDelta = kind === 'champion' ? Math.max(6, 12 + tuneMods.fatigueMod) : 0;
  const energyDelta = kind === 'champion' ? -10 : 0;

  const updatedAthlete: AthleteState = {
    ...b.athlete,
    ...addCareerXp(b.athlete.careerLevel, b.athlete.careerXp, b.athlete.unspentAxisPoints, xp),
    economy: ledgerRes.ledger,
    partnerChemistry: nextChem,
    skills: addSkillXp(b.athlete.skills, skillXp),
    story: recordPairProgress(b.athlete.story, partnerId, 'match', won),
    readiness:
      fatigueDelta || energyDelta
        ? applyReadinessDelta(b.athlete.readiness, {
            energy: energyDelta,
            fatigue: fatigueDelta,
            morale: won ? 4 : -2,
          })
        : b.athlete.readiness,
    reputation: b.athlete.reputation + (won ? (kind === 'champion' ? 4 : 1) : 0),
  };

  let frontierIndex = b.frontierIndex;
  let highestClearedFrontier = b.highestClearedFrontier;
  let arenaTitles = b.arenaTitles;
  let ordinaryWinsAtFrontier = b.ordinaryWinsAtFrontier + (kind !== 'champion' && won ? 1 : 0);
  let championAttemptsAtFrontier = b.championAttemptsAtFrontier + (kind === 'champion' ? 1 : 0);
  let championDefeatsTotal = b.championDefeatsTotal + (kind === 'champion' && !won ? 1 : 0);
  let championWinsTotal = b.championWinsTotal + (kind === 'champion' && won ? 1 : 0);
  let frontierAdvanced = false;

  if (kind === 'champion' && won) {
    highestClearedFrontier = Math.max(highestClearedFrontier, b.frontierIndex);
    if (b.frontierIndex + 1 < FRONTIERS.length) {
      frontierIndex = b.frontierIndex + 1;
      ordinaryWinsAtFrontier = 0;
      championAttemptsAtFrontier = 0;
      frontierAdvanced = true;
    } else {
      arenaTitles += 1;
    }
  }

  const entry: BattlerEncounterLog = {
    id: seq,
    kind,
    frontierIndex: b.frontierIndex,
    rivalName: rival.name,
    won,
    scoreLine: `${match.finalScore.gamesPlayer}-${match.finalScore.gamesOpponent}`,
    cashCents,
    xp,
    frontierAdvanced,
    match,
  };

  const next: IdleBattlerState = {
    ...b,
    athlete: updatedAthlete,
    frontierIndex,
    highestClearedFrontier,
    arenaTitles,
    encounterSeq: seq,
    ordinaryWinsAtFrontier,
    championAttemptsAtFrontier,
    championDefeatsTotal,
    championWinsTotal,
    lastLog: [entry, ...b.lastLog].slice(0, 12),
  };

  return { next, entry };
}

/**
 * Run ONE real sporting ordinary encounter at the current achieved frontier.
 * Never advances past the frontier champion automatically.
 */
export function runOrdinaryFrontierEncounter(
  b: IdleBattlerState,
  plan: MatchPlan = 'balanced',
  isAutoStep = false,
): { state: IdleBattlerState; entry: BattlerEncounterLog } {
  const f = currentFrontier(b);
  const rival = nextOrdinaryRival(b);
  const seed = `${b.athlete.createdAtMs}:w181-beta:ord:${f.id}:${b.encounterSeq + 1}`;
  const match = simulatePracticeMatch(b.athlete, seed, { name: rival.name, axes: rival.axes as PrimaryAxes }, plan);
  const won = match.winner === 'player_pair';
  const cashCents = scaleCents(won ? f.ordinaryWinCents : f.ordinaryLossCents, b.incomeCalibration);
  const xp = won ? f.ordinaryWinXp : f.ordinaryLossXp;
  const { next, entry } = applyEncounterSettlement(b, 'ordinary', rival, match, cashCents, xp);
  const autoBlockRemaining = isAutoStep ? Math.max(0, next.autoBlockRemaining - 1) : next.autoBlockRemaining;
  return { state: { ...next, autoBlockRemaining }, entry };
}

/**
 * Deliberate-only Frontier Champion encounter.
 * Unattended auto-blocks NEVER invoke this function.
 */
export function runFrontierChampionEncounter(
  b: IdleBattlerState,
  plan: MatchPlan = 'balanced',
  tactic?: MatchPlan,
): { state: IdleBattlerState; entry?: BattlerEncounterLog; error?: string } {
  const check = canChallengeFrontierChampion(b);
  if (!check.allowed) return { state: b, error: check.reason };
  const f = currentFrontier(b);
  const seed = `${b.athlete.createdAtMs}:w181-beta:boss:${f.id}:${b.championAttemptsAtFrontier + 1}:${b.encounterSeq + 1}`;
  const match = simulatePracticeMatch(
    b.athlete,
    seed,
    { name: f.champion.name, axes: f.champion.axes as PrimaryAxes },
    plan,
    tactic,
  );
  const won = match.winner === 'player_pair';
  const cashCents = scaleCents(won ? f.championWinCents : f.championLossCents, b.incomeCalibration);
  const xp = won ? f.championWinXp : f.championLossXp;
  const { next, entry } = applyEncounterSettlement(b, 'champion', f.champion, match, cashCents, xp);
  return { state: { ...next, autoBlockRemaining: 0 }, entry };
}

export function startBoundedAutoBlock(b: IdleBattlerState, count = MAX_AUTO_ORDINARY_BLOCK): IdleBattlerState {
  const bounded = Math.max(1, Math.min(MAX_AUTO_ORDINARY_BLOCK, Math.floor(count)));
  return { ...b, autoBlockRemaining: bounded };
}

export function stopAutoBlock(b: IdleBattlerState): IdleBattlerState {
  return { ...b, autoBlockRemaining: 0 };
}

/**
 * Genuine deterministic 8h bounded offline return for Variant Beta:
 * Simulates up to `min(MAX_OFFLINE_ORDINARY_MATCHES, floor(awayHours))` REAL ordinary
 * frontier matches using `simulatePracticeMatch`. Zero hardcoded cash, zero unattended boss wins.
 */
export function simulateBetaOfflineReturn(
  b: IdleBattlerState,
  awayHours: number,
  plan: MatchPlan = 'balanced',
): { state: IdleBattlerState; summary: OfflineReturnSummary } {
  const boundedHours = Math.max(0, Math.min(8, awayHours));
  const count = Math.min(MAX_OFFLINE_ORDINARY_MATCHES, Math.floor(boundedHours));
  let cur = stopAutoBlock(b);
  let wins = 0;
  let losses = 0;
  let cashCents = 0;
  let xp = 0;
  const f = currentFrontier(cur);

  for (let i = 0; i < count; i += 1) {
    const rival = nextOrdinaryRival(cur);
    const seed = `${cur.athlete.createdAtMs}:w181-beta:offline:${f.id}:${cur.encounterSeq + 1}`;
    const match = simulatePracticeMatch(cur.athlete, seed, { name: rival.name, axes: rival.axes as PrimaryAxes }, plan);
    const won = match.winner === 'player_pair';
    const matchCash = scaleCents(won ? f.ordinaryWinCents : f.ordinaryLossCents, cur.incomeCalibration);
    const matchXp = won ? f.ordinaryWinXp : f.ordinaryLossXp;
    const res = applyEncounterSettlement(cur, 'offline_ordinary', rival, match, matchCash, matchXp);
    cur = res.next;
    if (won) wins += 1;
    else losses += 1;
    cashCents += matchCash;
    xp += matchXp;
  }

  const summary: OfflineReturnSummary = {
    awayHours: boundedHours,
    encountersSimulated: count,
    wins,
    losses,
    cashCents,
    xp,
    frontierName: f.name,
  };

  return {
    state: { ...cur, lastOfflineReturn: summary },
    summary,
  };
}

/** Reinvestment helpers using canonical pure functions on the isolated sandbox athlete state. */
export function buyAndEquipSandboxRacket(
  b: IdleBattlerState,
  racketId: 'racket_light_control' | 'racket_balanced_hybrid' | 'racket_heavy_power',
): { state: IdleBattlerState; error?: string } {
  const item = EQUIPMENT_CATALOG[racketId];
  if (!item || item.slot !== 'racket') return { state: b, error: 'Unknown racket.' };
  if (b.athlete.ownedItemIds.includes(racketId)) {
    return {
      state: {
        ...b,
        athlete: { ...b.athlete, equippedItems: { ...b.athlete.equippedItems, racket: racketId } },
      },
    };
  }
  const debit = debitCash(b.athlete.economy, item.priceCents, `w181_beta_buy:${racketId}`);
  if (!debit.applied) return { state: b, error: debit.error ?? 'Insufficient cash.' };
  return {
    state: {
      ...b,
      athlete: {
        ...b.athlete,
        economy: debit.ledger,
        ownedItemIds: [...b.athlete.ownedItemIds, racketId],
        equippedItems: { ...b.athlete.equippedItems, racket: racketId },
      },
    },
  };
}

export function tuneSandboxRacket(b: IdleBattlerState, racketId: string): { state: IdleBattlerState; milestone?: string; error?: string } {
  const res = tuneRacket(b.athlete, racketId);
  if (res.error) return { state: b, error: res.error };
  return {
    state: { ...b, athlete: res.state },
    milestone: res.milestoneUnlocked,
  };
}

export function spendSandboxAxisPoint(b: IdleBattlerState, axis: PrimaryAxisId): IdleBattlerState {
  const res = allocateAxisPoint(b.athlete, axis);
  return res.error ? b : { ...b, athlete: res.state };
}

export function changeSandboxPartner(b: IdleBattlerState, partnerId: string): IdleBattlerState {
  const res = selectPartner(b.athlete, partnerId);
  return res.error ? b : { ...b, athlete: res.state };
}

export function changeSandboxSide(b: IdleBattlerState, side: CourtSide): IdleBattlerState {
  return { ...b, athlete: setPreferredSide(b.athlete, side) };
}

export function runQuickPrepSession(b: IdleBattlerState): IdleBattlerState {
  // Free focused training/recovery prep between champion attempts: refreshes readiness & adds +15 Career XP + +3 chem
  const partnerId = b.athlete.selectedPartnerId;
  const partner = PARTNERS_CATALOG[partnerId];
  const nextChem = partner
    ? {
        ...b.athlete.partnerChemistry,
        [partner.id]: Math.min(100, (b.athlete.partnerChemistry[partner.id] ?? partner.baseChemistry) + 3),
      }
    : b.athlete.partnerChemistry;
  return {
    ...b,
    athlete: {
      ...b.athlete,
      ...addCareerXp(b.athlete.careerLevel, b.athlete.careerXp, b.athlete.unspentAxisPoints, 18),
      partnerChemistry: nextChem,
      readiness: { energy: 100, nutrition: 95, morale: Math.min(100, b.athlete.readiness.morale + 10), fatigue: 0 },
      story: {
        ...b.athlete.story,
        completedTrainingSessions: b.athlete.story.completedTrainingSessions + 1,
      },
    },
  };
}
