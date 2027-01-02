import {SMOOTH_RATED_PURSE,smoothReceiptMark,type SmoothReceipt} from '../economyPilot/comparableEconomy';
import { hasThirdPairs, ordinaryRoster, threePairCard } from '../liveSettlement/threePairRoster';
import { rivalKey } from '../careerWorld/rivalIdentity';
import { initManualMerge } from '../bplus/manualMerge';
import type { Ground } from '../livePractice/ground';
import { formatPurse, matchFormat, type MatchFormat } from '../livePractice/courtLaw';
import {hasWorldCourtMark,admittedWorldCourtPair,type WorldCourtHistoryV1} from '../longTerm/worldCourtAdmission';
import {validWorldCourtProfile,type WorldCourtProfileV1} from '../longTerm/worldCourtProfile';
import {validPrimeQuickForm,withPrimeQuick} from '../longTerm/primeQuick';
import { kitBonus, type AthleteKit } from '../v10h/athleteKit';
import { careerPartnerEligible, ELITE_CASE_CAP, recordCareerWorld, usesTitleSeries, type CareerWorld } from '../v10d/career';
import { advanceDevelopment, HOME_EQUIPMENT_COST, type Development, type EffortCurve } from '../v10c/development';
import { architectureBonus } from '../v10b/architectureResearch';
import { attachEquipmentReward, equipmentEntitlement, frameProfile, type EquipmentProgress } from '../v10b/rewards';
import { dailyWinsLeft, archiveBonus, archiveBaseBudget, projectArchiveBudget, settleArchiveMatch, type ArchiveLoadout, type ArchiveProgress } from '../bplus/archive';
import type { FrameId } from '../v10b/catalog';
import { CLUB_FRAMES, type ClubFrameId } from '../v9a/equipment';
/**
 * W19 Delta experiment. Pure transitions; never imports storage or the game store.
 * Match achievements only enter through an explicitly initiated canonical simulation.
 */
import { PARTNERS_CATALOG } from '../../content/catalogs/gameCatalog';
import {
  accrueExactCents,
  creditCash,
  debitCash,
  isExpandedLedger,
  ledgerCapFor,
  ledgerCreditHeadroom,
  refundCash,
} from '../../core/economy/ledger';
import { createInitialAthleteState } from '../../core/engine';
import { MASTERY_MAX, MASTERY_THRESHOLD, settleTechniqueMastery } from '../../core/builds/mastery';
import { simulatePracticeMatch, type PracticeMatch } from '../../core/match/practiceMatch';
import type { MatchPlan } from '../../core/match/rallyTrace';
import type { AthleteState, BackgroundId, CourtSide, PrimaryAxes, PrimaryAxisId } from '../../core/types';
import { recordPairProgress } from '../../core/world/pairHistory';
import { admittedCallPair, callAxes, hasCallMark, type CallPairV1 } from '../longTerm/callPair';
import { roadChampionAxes, roadFinalDue, roadNext, roadSettle, type RoadFoe, type RoadMark, type RoadV1 } from '../longTerm/preCrownRoad';
import { canPrepareClubRevisit, hasClubRevisitMark, veteranRevisitRival, validClubRevisitAxes, type ClubRevisitV1 } from '../road8/clubRevisit';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { INTEGRATED_RPG_V4, INTEGRATED_RPG_V5, type HeroMasteryV1 } from '../livePractice/heroMasteryV1';
import { readOpponentPolicyV1 } from '../livePractice/opponentPolicyV1';

export const DELTA_CAP_MS = 8 * 60 * 60 * 1000;
export const DELTA_AXES = ['power', 'agility', 'control'] as const;
const XP_CAP = 1000000;
export const DELTA_REVIEW_BATCH = 3;
const RATES = [0, 600, 1200, 2400, 4200, 6000] as const;
export const DELTA_PLANS = ['balanced', 'net_pressure', 'patient_defense'] as const;
export type DeltaIncomeScale = 0.5 | 1 | 1.5;
export type DeltaModifierMode = 'additive' | 'percentage';
export type DeltaOpening = 'w19' | 'club' | 'gentle';
export type DeltaEdition = 'placement' | 'overhead';
// Optional, explicit post-career invitations. The legacy rotation remains the default
// so saved drafts and benchmark policies retain the same rival and seed.
export const DELTA_ARENA_EVENTS = ['glass', 'overhead', 'precision'] as const;
export type DeltaArenaEvent = typeof DELTA_ARENA_EVENTS[number];
export const DELTA_ARENA_RIVALS = {
  glass: { name: 'Yara & Noa', style: 'Glass Cup · Counterattack specialists', axes: { power: 14, agility: 18, control: 17 } },
  overhead: { name: 'Jules & Ren', style: 'Overhead Cup · Net pressure specialists', axes: { power: 19, agility: 14, control: 16 } },
  precision: { name: 'Aya & Emil', style: 'Precision Cup · Placement specialists', axes: { power: 14, agility: 15, control: 20 } },
} as const;
// Optional post-trophy sporting objectives. These evaluate recorded points, not
// another currency, a timer, equipment level, or a fabricated manual shot.
export type DeltaArenaObjectiveVersion = 1 | 2 | 3;
export const DELTA_ARENA_OBJECTIVE_VERSION = 2 as const;
interface DeltaCupObjectiveResult {
  value: number;
  target: number;
  comparison: 'at_least' | 'at_most';
  errors?: number;
  errorLimit?: number;
  achieved: boolean;
}
export function deltaCupObjective(event: DeltaArenaEvent, match: PracticeMatch,
  version: DeltaArenaObjectiveVersion = match.sportingEngine ? 3 : DELTA_ARENA_OBJECTIVE_VERSION): DeltaCupObjectiveResult {
  const own = match.events.filter(point => point.winningPair === 'player_pair');
  const errors = match.events.filter(point => point.winningPair === 'opponent_pair' && point.shotType === 'unforced_error').length;
  const overhead = own.filter(point => point.shotType === 'smash' || point.shotType === 'vibora').length;
  const won = match.winner === 'player_pair';
  // V1 remains authoritative for already-recorded receipts and in-flight drafts.
  if (version === 1) {
    const value = event === 'glass' ? own.filter(point => point.rallyLength >= 6).length : event === 'overhead' ? overhead : errors;
    const target = event === 'precision' ? 2 : 3;
    const comparison = event === 'precision' ? 'at_most' : 'at_least';
    return { value, target, comparison, achieved: won && (comparison === 'at_most' ? value <= target : value >= target) };
  }
  // V3 preserves thresholds but counts actual successful defensive/setup actions
  // followed by a won point, rather than requiring a defensive shot to be a winner.
  if (version === 3 && event !== 'overhead') {
    const effective = (point: PracticeMatch['events'][number], action: 'lob' | 'glass_return') => {
      const x=point.causalExchange;
      return x?.actor==='player_pair'&&x.action===action&&x.execution.success;
    };
    const value=event==='glass'?own.filter(point=>effective(point,'glass_return')).length
      :own.filter(point=>effective(point,'lob')||point.shotType==='bandeja').length;
    const target=event==='glass'?3:4;
    return {value,target,comparison:'at_least',...(event==='precision'?{errors,errorLimit:2}:{}),achieved:won&&value>=target&&(event==='glass'||errors<=2)};
  }
  // Candidate V2 uses evaluated scoring outcomes, not illustrative rally strokes.
  // Thresholds are experimental until matched-seed and human validation.
  if (event === 'precision') {
    const value = own.filter(point => point.shotType === 'lob' || point.shotType === 'bandeja').length;
    const target = 4;
    const errorLimit = 2;
    return { value, target, comparison: 'at_least', errors, errorLimit, achieved: won && value >= target && errors <= errorLimit };
  }
  const value = event === 'glass' ? own.filter(point => point.shotType === 'glass_return').length : overhead;
  const target = 3;
  return { value, target, comparison: 'at_least', achieved: won && value >= target };
}
const EDITIONS = {
  placement: { name: 'Placement Carbon', racket: 'racket_light_control', axes: { power: -0.65, agility: 0.45, control: 1.1 } },
  overhead: { name: 'Overhead Carbon', racket: 'racket_heavy_power', axes: { power: 1.2, agility: -0.5, control: -0.35 } },
} as const;
export const DELTA_EDITIONS = ['placement', 'overhead'] as const;
export const DELTA_TOUR_FORMATS = ['styles', 'mastery'] as const;
export type DeltaTourFormat = typeof DELTA_TOUR_FORMATS[number];
export interface DeltaTourRound {
  event: DeltaArenaEvent;
  tactic: MatchPlan;
  seq: number;
}
export type DeltaTourTier = 'regular' | 'elite';
export type DeltaTourCompletion = Readonly<{ordinal: number; rounds: readonly DeltaTourRound[]}>;
export type DeltaTourJournal = Partial<Record<DeltaTourTier, Partial<Record<DeltaTourFormat,DeltaTourCompletion>>>>;

export interface DeltaTourState {
  completed: Record<DeltaTourFormat, number>;
  eliteCompleted?: Record<DeltaTourFormat, number>;
  latest?: DeltaTourJournal;
  active?: { format: DeltaTourFormat; rounds: DeltaTourRound[]; elite?: true };
}
export const DELTA_ELITE_RIVAL_BOOST = 6;
export type EliteCalibration = 'sport-first-v1';
export function deltaArenaRival(event: DeltaArenaEvent, elite = false, calibration?: EliteCalibration) {
  // Fixed opponent roster for the isolated sport-first challenger; never depends on player performance.
  const boost = calibration === 'sport-first-v1' ? 4 : DELTA_ELITE_RIVAL_BOOST;
  const rival = DELTA_ARENA_RIVALS[event];
  return elite ? { ...rival, axes: {
    power: rival.axes.power + boost,
    agility: rival.axes.agility + boost,
    control: rival.axes.control + boost,
  } } : rival;
}
export function deltaEliteUnlocked(s: DeltaState): boolean {
  return deltaTourUnlocked(s) && Boolean(s.tour && (s.tour.completed.styles > 0 || s.tour.completed.mastery > 0));
}
export const DELTA_COACH_COST_CENTS = 2500;
const CUP_STYLE_PLAN: Record<DeltaArenaEvent, MatchPlan> = {
  glass: 'patient_defense', overhead: 'net_pressure', precision: 'balanced',
};
/** A featured cup changes each completed Styles circuit. Its usual tactic is
 * excluded only from the optional series score, never from normal match play. */
export function deltaTourFeatured(tour: DeltaTourState): { event: DeltaArenaEvent; usualPlan: MatchPlan } {
  const index = tour.active?.elite ? tour.eliteCompleted?.styles ?? 0 : tour.completed.styles;
  const event = DELTA_ARENA_EVENTS[index % DELTA_ARENA_EVENTS.length]!;
  return { event, usualPlan: CUP_STYLE_PLAN[event] };
}
/** Legal choices must leave a complete assignment for the remaining cups.
 * A player can still play a normal match with any tactic; it just will not
 * count toward Styles if that choice would strand the featured cup. */
export function deltaTourAllowedPlans(tour: DeltaTourState, event: DeltaArenaEvent, winOnly = false): MatchPlan[] {
  const active = tour.active;
  if (!active || active.rounds.some(round => round.event === event)) return [];
  if (winOnly || active.format !== 'styles') return [...DELTA_PLANS];
  const featured = deltaTourFeatured(tour);
  const remaining = DELTA_ARENA_EVENTS.filter(cup => cup !== event && !active.rounds.some(round => round.event === cup));
  const available = DELTA_PLANS.filter(plan => !active.rounds.some(round => round.tactic === plan));
  const allowed = (cup: DeltaArenaEvent, plan: MatchPlan) => cup !== featured.event || plan !== featured.usualPlan;
  const canFinish = (cups: DeltaArenaEvent[], plans: MatchPlan[]): boolean => {
    const [cup, ...rest] = cups;
    return cup === undefined || plans.some(plan => allowed(cup, plan) && canFinish(rest, plans.filter(other => other !== plan)));
  };
  return available.filter(plan => allowed(event, plan) && canFinish(remaining, available.filter(other => other !== plan)));
}
export function deltaTourUnlocked(s: DeltaState): boolean {
  return s.cleared === FRONTIERS.length && DELTA_ARENA_EVENTS.every(event => s.arenaMedals?.includes(event));
}
export function startDeltaTour(s: DeltaState, format: DeltaTourFormat, elite = false): DeltaState {
  if (!deltaTourUnlocked(s) || s.draft || s.tour?.active || !DELTA_TOUR_FORMATS.includes(format) ||
      (elite && !deltaEliteUnlocked(s))) return s;
  const tour = s.tour ?? { completed: { styles: 0, mastery: 0 } };
  return { ...s, tour: { ...tour, active: { format, rounds: [], ...(elite ? { elite: true } : {}) } } };
}
export function cancelDeltaTour(s: DeltaState): DeltaState {
  if (!s.tour?.active || s.draft) return s;
  const { active: _active, ...record } = s.tour;
  return { ...s, tour: record };
}
/** What an Arena set proves for medals, mastery and tours, whichever way it was played. `achieved` receives the rule version
 * an unversioned draft falls back to; a set verified on court already carries its answer. */
interface ArenaSet { readonly tactic?: MatchPlan; readonly won: boolean; readonly achieved: (fallback?: DeltaArenaObjectiveVersion) => boolean }
const arenaSetOf = (e: DeltaEncounter, match: PracticeMatch): ArenaSet => ({ tactic: match.tacticalShift ?? match.plan, won: match.winner === 'player_pair',
  achieved: fallback => Boolean(e.arenaEvent && deltaCupObjective(e.arenaEvent, match, e.arenaObjectiveVersion ?? fallback).achieved) });
/** The win-only law: a lost, or forfeited, cup set that the open run still needed ends that run. */
export const tourRunRidesOn = (s: DeltaState, e: Pick<DeltaEncounter, 'arenaEvent' | 'arenaElite'>): boolean =>
  s.archive?.arenaWinTourTestV1===1 && Boolean(e.arenaEvent && s.tour?.active &&
    Boolean(s.tour.active.elite)===Boolean(e.arenaElite) && !s.tour.active.rounds.some(r=>r.event===e.arenaEvent));
/** The tour without its open run: completed tours and their journal stay. */
export function endedTourRun(tour: DeltaTourState): DeltaTourState { const { active: _, ...history } = tour; return history; }
function recordDeltaTour(s: DeltaState, e: DeltaEncounter, match: ArenaSet, capture: boolean): DeltaTourState | undefined {
  const tour = s.tour;
  const active = tour?.active;
  const event = e.arenaEvent;
  const tactic = match.tactic;
  if (!tour || !active || !event || !tactic || !DELTA_PLANS.includes(tactic) ||
      Boolean(active.elite) !== Boolean(e.arenaElite) ||
      active.rounds.some(round => round.event === event)) return tour;
  const winOnly = s.archive?.arenaWinTourTestV1===1;
  if (!match.won) {
    if (!winOnly) return tour;
    return endedTourRun(tour);
  }
  if (!winOnly && active.format === 'mastery' && !match.achieved(DELTA_ARENA_OBJECTIVE_VERSION)) return tour;
  if (!winOnly && active.format === 'styles') {
    if (!deltaTourAllowedPlans(tour, event).includes(tactic)) return tour;
  }
  const rounds = [...active.rounds, { event, tactic, seq: e.seq }];
  if (rounds.length === DELTA_ARENA_EVENTS.length) {
    const { active: _active, ...record } = tour;
    const tier = active.elite ? 'elite' : 'regular';
    const counts = active.elite ? tour.eliteCompleted ?? { styles: 0, mastery: 0 } : tour.completed;
    const ordinal = counts[active.format] + 1;
    const journal = capture ? {latest:{...record.latest, [tier]: {...record.latest?.[tier], [active.format]: {ordinal,rounds}}}} : {};
    const updated = {...counts,[active.format]:ordinal};
    return active.elite ? {...record,eliteCompleted:updated,...journal} : {...record,completed:updated,...journal};
  }
  return { ...tour, active: { ...active, rounds } };
}
export const deltaEditionName = (edition: DeltaEdition) => EDITIONS[edition].name;
export const DELTA_TIER_ENTRY_CENTS = 9_000;
export const DELTA_TIER_MAX = 12;
export type DeltaTierCostCurve = 'steady' | 'low-entry';
export function deltaTierCost(level: number, curve: DeltaTierCostCurve = 'steady'): number {
  return curve === 'low-entry' ? 700 + 550 * level + 155 * level * level : 1200 + 600 * level + 120 * level * level;
}

import {capacity,usedCapacity,rpgMatchInput,type RpgProgress} from '../v10i/rpg';
import { titleReady } from '../livingHome/demands';
import type { LivingState } from '../livingHome/rules';
export const DELTA_PERKS = { power: 'perk_net_poach', agility: 'perk_glass_retriever', control: 'perk_precision_lob' } as const;
/** Old learned entries were stored separately from the canonical mastery map. */
export function deltaTechniqueRank(s: DeltaState, axis: PrimaryAxisId) {
  if (!s.learned.includes(axis)) return { level: 0, xp: 0 };
  if (s.development) return { level: 1, xp: 0 };
  return s.athlete.perkMastery[DELTA_PERKS[axis]] ?? { level: 1, xp: 0 };
}
function creditDeltaDrill(s: DeltaState, axis: PrimaryAxisId): DeltaState {
  if (s.development) return s;
  const old = deltaTechniqueRank(s, axis);
  if (!old.level || old.level >= MASTERY_MAX) return s;
  const xp = old.xp + 1;
  const level = Math.min(MASTERY_MAX, old.level + Math.floor(xp / MASTERY_THRESHOLD));
  return { ...s, athlete: { ...s.athlete, perkMastery: { ...s.athlete.perkMastery,
    [DELTA_PERKS[axis]]: { level, xp: level === MASTERY_MAX ? 0 : xp % MASTERY_THRESHOLD } } } };
}
export const PERK_NAMES = { power: 'Net Poach Timing', agility: 'Double-Glass Rescue', control: 'Precision Lob' } as const;
export interface DeltaReceipt {
  /** Frozen versioned classic Prime strength adjustment (ordinary final-club Quick only). */
  primeQuickV1?:PrimaryAxes;
  match: PracticeMatch;
  rivalAxes: PrimaryAxes;
  athleteAxes: PrimaryAxes;
  champion: boolean;
  cashCents: number;
  xp: number;
  equipmentFrame?: FrameId;
  kitLoadout?: AthleteKit['active'];
  archiveLoadout?: ArchiveLoadout;
  archiveReward?: 'career' | 'practice' | 'shutout';
  advanced: boolean;
  arenaEvent?: DeltaArenaEvent;
  arenaMastered?: boolean;
  arenaElite?: true;
  arenaObjectiveVersion?: DeltaArenaObjectiveVersion;
}
interface DeltaEncounter {
  readonly thirdPairV1?:1;
  readonly worldCourtV1?:WorldCourtProfileV1;
  readonly worldLadderV1?:1;
  readonly comparableRatingV1?:1;
  readonly comparableEconomyV1?:1|2|3;
  readonly comparableRankedV1?:1;
  readonly worldLadderSportV1?:1;
  readonly primeQuickV1?:PrimaryAxes;
  readonly clubRevisitV1?:ClubRevisitV1; /** Career World TEST: a pair of the world that came for the Crown. */ readonly callV1?:CallPairV1; /** Road to the Crown TEST: the bracket round this set plays. */ readonly roadGameV1?:RoadMark;
  readonly rankedEventV1?:import("../longTerm/rankedEventMark").RankedEventMark;
  readonly premiumJourneyV1?:1|2|3;
  readonly manualServiceCareerV1?:1|2|3|4|5|6;
  readonly courtLawV1?:1|2; readonly partnerMannerV1?:1; readonly shotSkillV1?:1; readonly chargeLawV1?:1; readonly placeLawV1?:1; readonly stepLawV1?:1; readonly titleEaseV1?:1; readonly rallyLawV1?:1; readonly groundV1?:Ground; readonly wholeCourtV1?:1; readonly kitLawV1?:1; readonly depthLawV1?:1;
  /** Career World TEST: an Arena set, or an ordinary set during a tour, prepared for the court. */ readonly lateLiveV1?:1;
  readonly primeSportV1?:1|2|3;
  seq: number;
  frontierIndex: number;
  equipmentFrame?: FrameId;
  kitLoadout?: AthleteKit['active'];
  archiveLoadout?: ArchiveLoadout;
  arenaEvent?: DeltaArenaEvent;
  arenaElite?: true;
  arenaObjectiveVersion?: DeltaArenaObjectiveVersion;
  champion: boolean;
  partnerId: string;
  rivalName: string;
  rivalAxes: PrimaryAxes;
  athleteAxes: PrimaryAxes;
}
export interface DeltaMatchDraft extends DeltaEncounter {
  readonly partnerGrowthV1?:import("../longTerm/partnerVeteranGrowth").PartnerGrowthV1;
  readonly rankedCupEventV1?:import("../longTerm/rankedCupMark").RankedCupMark;
  /** Live-only formation, never the canonical side-fit input. Omitted from legacy drafts. */
  readonly courtSideV1?: 'left' | 'right';
  /** Optional D23 Live-only hero execution. Never part of Quick. */
  readonly staminaCareerV1?: 1;
  readonly a633CareerV1?: 1 | 2;
  readonly heroMasteryV1?: HeroMasteryV1;
  readonly opponentPolicyV1?: import('../livePractice/opponentPolicyV1').OpponentPolicyV1;
  plan: MatchPlan;
  selected?: MatchPlan;
  opening?: DeltaOpening;
  choices: Record<MatchPlan, PracticeMatch>;
}
export interface DeltaState {
  version: 1;
  athlete: AthleteState;
  clockMs: number;
  txSeq: number;
  matchSeq: number;
  wins: number;
  localWins: number;
  /** New careers only: a win moves toward the title match, a loss takes a little back, an open title match stays open. */
  clubRatingV1?: { points: number; open: boolean; /** Three ordinary pairs in a club instead of two, from the first day of a career. */ pairs?: 3 };
  /** Road to the Crown TEST: bracket events before the Crown. */
  roadV1?: RoadV1;
  cleared: number;
  titles: number;
  arenaMedals?: DeltaArenaEvent[];
  arenaMastery?: DeltaArenaEvent[];
  tour?: DeltaTourState;
  bankCents: number;
  incomeRemainder: number;
  managerAutoCollect: boolean;
  xp: number;
  gearLevel: number;
  equipment?: EquipmentProgress;
  athleteKit?: AthleteKit;
  archive?: ArchiveProgress;
  rpg?: RpgProgress;
  sportingEngine?: import('../../core/match/causalRally').SportingEngine;
  sportResearch?: 'durable-arena';
  /** Home rules, created with a new career: a new ordinary one, or the separate trial. See livingHome/rules.ts. */
  livingV1?: LivingState;
  /** A new ordinary career with the home rules; the trial has the block without this mark. */ readonly livingEnrolledV1?: 1;
  /** Stable rival identity law, written with a new career. See careerWorld/rivalIdentity.ts. */ readonly rivalIdentityV1?: 1;
  /** Fresh ordinary enrollment only; distinguishes adopted careers from the isolated TEST. */ readonly rivalIdentityEnrolledV1?: 1;
  eliteCalibration?: EliteCalibration;
  development?: Development;
  world?: CareerWorld;
  /** Generated National/World opponents never enter the authored club history. */
  worldCourtHistoryV1?:WorldCourtHistoryV1;
  clubFrame?: ClubFrameId;
  workshop?: { active: DeltaEdition | 'original'; placement?: number; overhead?: number };
  pending: { level: number; costCents: number; remainingMs: number } | null;
  housing: number;
  study: { remainingMs: number; xp: number; paused: boolean } | null;
  queuedReviews?: number;
  training?: { axis: PrimaryAxisId; remainingMs: number };
  preparedAxis?: PrimaryAxisId;
  trialPartner?: string;
  learned: PrimaryAxisId[];
  equipped: PrimaryAxisId | null;
  seenChapters: number;
  last: DeltaReceipt | null;
  draft: DeltaMatchDraft | null;
}
export function createDelta(now: number, background: BackgroundId = 'cafe_runner'): DeltaState {
  const athlete = createInitialAthleteState(background, now, 'Alex');
  return {
    version: 1, athlete: { ...athlete, careerStarted: true }, clockMs: now,
    txSeq: 0, matchSeq: 0, wins: 0, localWins: 0, cleared: 0, titles: 0,
    bankCents: 0, incomeRemainder: 0, managerAutoCollect: false, xp: 20, gearLevel: 0, pending: null,
    housing: 0, study: null, learned: [], equipped: null, seenChapters: 0, last: null, draft: null,
  };
}
export function deltaFrontier(s: DeltaState) {
  const f = FRONTIERS[Math.min(s.cleared, FRONTIERS.length - 1)]!;
  return s.cleared < FRONTIERS.length && hasThirdPairs(s) ? { ...f, ordinaryRivals: ordinaryRoster(f.index, true) } : f;
}
// D06: the existing ordinary final-club roster, never an Arena/Cup/title route.
export function postCrownOrdinaryLivePair(s: DeltaState, rivalName: string | undefined): boolean {
  return Boolean(s.cleared === FRONTIERS.length && s.development && s.archive?.mode === 'sport-stable' &&
    s.world?.functional && s.athlete.economy.ledgerVersion === 2 && !s.tour?.active &&
    !s.trialPartner && s.sportResearch === undefined &&
    deltaFrontier(s).ordinaryRivals.some(rival => rival.name === rivalName));
}

export const hasLateLiveMark = (v: unknown): boolean => Boolean(v && typeof v === 'object' && Object.hasOwn(v, 'lateLiveV1'));
/** The same career with its tour set aside: only for asking whether an ordinary set would be admitted without the tour. */
export const besideTour = (s: DeltaState): DeltaState => s.tour?.active ? { ...s, tour: { ...s.tour, active: undefined } } : s;
/** An Arena cup that can be played on court: the same rivals, rewards and entry as its Quick set. */
export function arenaLiveReady(s: DeltaState): boolean {
  return Boolean(s.cleared === FRONTIERS.length && s.development && s.archive?.mode === 'sport-stable' && s.world?.functional &&
    s.athlete.economy.ledgerVersion === 2 && !s.trialPartner && s.sportResearch === undefined && canPlayChampion(s));
}
export function isArenaLiveDraft(s: DeltaState): boolean {
  const d = s.draft;
  return Boolean(d && d.lateLiveV1 === 1 && d.champion && d.arenaEvent && d.selected && arenaLiveReady(s) &&
    d.partnerId === s.athlete.selectedPartnerId && d.frontierIndex === deltaFrontier(s).index && Boolean(d.arenaElite) === Boolean(s.tour?.active?.elite));
}
/** Which prepared sets may be played on court while a tour is open. */
export const tourBlocksLive = (s: DeltaState): boolean => Boolean(s.tour?.active && s.draft?.lateLiveV1 !== 1);

/** Only the versioned v4 ordinary execution and its local v5 successor are admitted. An
 * unmarked archived Quick draft remains Quick, including after a reopen. */
export function isPostCrownOrdinaryLiveDraft(career: DeltaState): boolean {
  const d = career.draft, s = d?.lateLiveV1 === 1 ? besideTour(career) : career;
  return Boolean(d && d.champion === false && !d.arenaEvent && !d.arenaElite && d.selected && (!hasLateLiveMark(d) || Boolean(career.tour?.active) && !hasWorldCourtMark(d) && !hasClubRevisitMark(d)) &&
    d.frontierIndex === deltaFrontier(s).index && d.partnerId === s.athlete.selectedPartnerId &&
    (d.heroMasteryV1 === INTEGRATED_RPG_V4 || d.heroMasteryV1 === INTEGRATED_RPG_V5) && readOpponentPolicyV1(d.opponentPolicyV1) &&
    (hasWorldCourtMark(d)?admittedWorldCourtPair(d,String(s.athlete.createdAtMs)):hasCallMark(d)?postCrownOrdinaryLivePair(s,deltaFrontier(s).ordinaryRivals[0].name)&&admittedCallPair(d,String(s.athlete.createdAtMs)):hasClubRevisitMark(d)?Boolean(d.clubRevisitV1&&canPrepareClubRevisit({...s,draft:null},d.clubRevisitV1.club,d.rivalName)&&validClubRevisitAxes(d,d.rivalAxes)):postCrownOrdinaryLivePair(s, d.rivalName)));
}

export function deltaRival(s: DeltaState, champion: boolean, opening: DeltaOpening = 'club', arenaEvent?: DeltaArenaEvent, elite = false, ordinaryName?: string, revisitClub?:number,worldCourtV1?:WorldCourtProfileV1,call?:CallPairV1,foe?:RoadFoe) {
  const f = deltaFrontier(s);
  if(foe&&!champion)return {name:foe.name,style:foe.style,axes:foe.axes};
  if(call&&!champion)return {name:call.name,style:call.style,axes:callAxes(call.style)};
  if(worldCourtV1&&!champion)return {name:worldCourtV1.name,style:worldCourtV1.style,axes:worldCourtV1.axes};
  const choice = !champion&&s.world?.functional&&ordinaryName ? f.ordinaryRivals.findIndex(r=>r.name===ordinaryName) : -1;
  const slot = choice>=0?choice:s.matchSeq % f.ordinaryRivals.length;
  const rival = champion ? f.champion : f.ordinaryRivals[slot]!;
  if(revisitClub!==undefined&&ordinaryName && !champion && canPrepareClubRevisit({...s,draft:null},revisitClub,ordinaryName))return veteranRevisitRival(revisitClub,ordinaryName)!;
  // Road to the Crown TEST: before the Crown a title set is a Championship final, where a champion can carry more.
  if (champion && s.roadV1 && s.cleared < FRONTIERS.length) return { ...f.champion, axes: roadChampionAxes('title', s.cleared) };
  if (opening === 'w19') return rival;
  if (champion && s.cleared === FRONTIERS.length) {
    return deltaArenaRival(arenaEvent ?? (s.titles % 2 === 0 ? 'glass' : 'overhead'), Boolean(arenaEvent && elite), s.eliteCalibration);
  }
  if (champion || f.index !== 0) return rival;
  // Club regulars are a starter fixture. The retrievers retain their defining speed.
  const axes = slot === 2 ? { power: 6, agility: 4, control: 4 } : slot === 0
    ? { power: 4, agility: 4, control: opening === 'gentle' ? 3 : 4 }
    : { power: 4, agility: opening === 'gentle' ? 6 : 7, control: 5 };
  return { ...rival, axes };
}
export function incomeRate(s: DeltaState, scale: DeltaIncomeScale = 1): number {
  return Math.round(RATES[s.wins === 0 ? 0 : Math.min(5, s.cleared + 1)]! * scale);
}
export function nextIncomeRate(s: DeltaState): number | null {
  return !s.wins ? RATES[1] : RATES[s.cleared + 2] ?? null;
}
export function incomeCapacity(s: DeltaState, scale: DeltaIncomeScale = 1): number { return incomeRate(s, scale) * 8; }
export function gearLimit(s: DeltaState): number { return 15 + 10 * s.cleared; }
export function gearCost(level: number): number {
  return 500 + 180 * level + 35 * level * level;
}
export function gearClass(level: number): string {
  if (level < 5) return 'Borrowed frame';
  if (level < 15) return 'Club custom';
  if (level < 25) return 'Circuit carbon';
  if (level < 35) return 'Tour edition';
  if (level < 45) return 'Signature workshop';
  if (level < 55) return 'Tour masterwork';
  return 'Heritage final';

}
export function gearBonus(level: number): PrimaryAxes {
  return { power: level * 0.06, agility: level * 0.04, control: level * 0.08 };
}
export function effectiveAxes(s: DeltaState, mode: DeltaModifierMode = 'additive', projectedArchiveBudget?:ReturnType<typeof archiveBaseBudget>): PrimaryAxes {
  const original = gearBonus(s.gearLevel);
  const edition = s.workshop?.active;
  const base = s.athlete.axes;
  const prepared = s.preparedAxis;
  const bonus = { ...original };
  let roleTransfer=0;
  if (s.archive) {
    if(s.archive.racketRolesV1===1){
      const budget=projectedArchiveBudget??archiveBaseBudget(s.archive.equipped);
      Object.assign(bonus,budget.bonus);roleTransfer=budget.transfer;
    }else Object.assign(bonus, archiveBonus(s.archive.equipped));
  } else if (s.equipment) {
    const profile = frameProfile(s, s.equipment.equipped);
    const researchBonus=architectureBonus(s,s.equipment.equipped);
    for (const axis of DELTA_AXES) bonus[axis] = (researchBonus?.[axis] ?? profile.tuning * original[axis]) + profile.axes[axis];
  } else if (edition && edition !== 'original') {
    const level = s.workshop?.[edition] ?? 0;
    for (const axis of DELTA_AXES) {
      const coefficient = EDITIONS[edition].axes[axis];
      bonus[axis] = 0.8 * original[axis] + coefficient * (1 + level / DELTA_TIER_MAX);
    }
  }
  if (s.clubFrame && (!edition || edition === 'original')) {
    for (const axis of DELTA_AXES) bonus[axis] += CLUB_FRAMES[s.clubFrame].axes[axis];
  }
  if(s.athleteKit&&!s.archive){const kit=kitBonus(s);for(const axis of DELTA_AXES)bonus[axis]+=kit[axis];}
  if (prepared) bonus[prepared] += 0.8;
  if (mode === 'percentage') {
    // Same investments, alternative bounded 25% projection for experiments only.
    const multiplier = (coefficient: number) => 1 + Math.min(0.25, s.gearLevel * coefficient);
    return { power: Math.round(base.power * multiplier(0.004) * 100) / 100,
      agility: Math.round(base.agility * multiplier(0.003) * 100) / 100,
      control: Math.round(base.control * multiplier(0.005) * 100) / 100 };
  }
  if (s.equipment) for (const axis of DELTA_AXES) bonus[axis] = Math.max(1 - base[axis], bonus[axis]);
  if(roleTransfer!==0)return projectArchiveBudget(base,bonus,roleTransfer);
  return { power: Math.round((base.power + bonus.power) * 100) / 100,
    agility: Math.round((base.agility + bonus.agility) * 100) / 100,
    control: Math.round((base.control + bonus.control) * 100) / 100 };
}
function legacyRacket(level: number): AthleteState['equippedItems']['racket'] {
  return level >= 5 ? 'racket_balanced_hybrid' : 'racket_starter';
}
export function equipDeltaEdition(s: DeltaState, edition: DeltaEdition | 'original'): DeltaState {
  if (s.draft) return s;
  const { clubFrame, ...base } = s;
  if (edition === 'original' && clubFrame) return base;
  if (!s.workshop || s.workshop.active === edition ||
      (edition !== 'original' && s.workshop[edition] === undefined)) return s;
  const racket = edition === 'original'
    ? (s.gearLevel < 5 ? createInitialAthleteState(s.athlete.backgroundId, s.athlete.createdAtMs).equippedItems.racket : legacyRacket(s.gearLevel))
    : EDITIONS[edition].racket;
  return { ...base, workshop: { ...s.workshop, active: edition },
    athlete: { ...s.athlete, equippedItems: { ...s.athlete.equippedItems, racket } } };
}
/** Quote only affordable, bounded carbon upgrades, with no invented discounts.
 * An unowned frame is step one. The original one-step API remains the default. */
export function quoteDeltaEdition(s: DeltaState, edition: DeltaEdition, count: number,
  curve: DeltaTierCostCurve = 'steady') {
  let level = s.workshop?.[edition];
  let total = 0, steps = 0;
  if (s.cleared < 2 || s.draft || !DELTA_EDITIONS.includes(edition) || !Number.isSafeInteger(count) || count <= 0) {
    return { level, total, steps };
  }
  while ((level === undefined || level < DELTA_TIER_MAX) && steps < count) {
    const cost = level === undefined ? DELTA_TIER_ENTRY_CENTS : deltaTierCost(level, curve);
    if (total + cost > s.athlete.economy.cashCents) break;
    total += cost;
    level = level === undefined ? 0 : level + 1;
    steps++;
  }
  return { level, total, steps };
}
export function improveDeltaEdition(s: DeltaState, edition: DeltaEdition, curve: DeltaTierCostCurve = 'steady', count = 1): DeltaState {
  const quote = quoteDeltaEdition(s, edition, count, curve);
  if (!quote.steps || quote.level === undefined) return s;
  const paid = changeCash(s, quote.total, 'carbon-workshop', true);
  if (paid === s) return s;
  return installDeltaEdition(paid,edition,quote.level);
}
export function grantDeltaEdition(s: DeltaState, edition: DeltaEdition): DeltaState {
  return s.cleared >= 2 && !s.draft && s.workshop?.[edition] === undefined ? installDeltaEdition(s,edition,0) : s;
}
function installDeltaEdition(s: DeltaState, edition: DeltaEdition, level: number): DeltaState {
  const workshop = s.workshop ?? { active: 'original' as const };
  const racket = EDITIONS[edition].racket;
  return { ...s, workshop: { ...workshop, [edition]: level },
    athlete: { ...s.athlete, ownedItemIds: [...new Set([...s.athlete.ownedItemIds, racket])] } };
}
function installGear(s: DeltaState, level: number): DeltaState {
  if (level < 5) return { ...s, gearLevel: level };
  const racket = s.workshop?.active && s.workshop.active !== 'original' ? EDITIONS[s.workshop.active].racket : legacyRacket(level);
  return { ...s, gearLevel: level, athlete: { ...s.athlete,
    ownedItemIds: [...new Set([...s.athlete.ownedItemIds, racket])],
    equippedItems: { ...s.athlete.equippedItems, racket },
  } };
}
function changeCash(s: DeltaState, amount: number, reason: string, debit: boolean): DeltaState {
  const seq = s.txSeq + 1;
  const id = 'delta:' + seq + ':' + reason;
  const result = debit ? debitCash(s.athlete.economy, amount, id) : creditCash(s.athlete.economy, amount, id);
  if (!result.applied) return s;
  return { ...s, txSeq: seq, athlete: { ...s.athlete, economy: result.ledger } };
}
/** Clock high-water mark; excess elapsed time is discarded, not banked for reloads.
 * Local-first time is not trusted against deliberate forward clock edits.
 */
/** Optional V0.2 progression policy: an effort curve and whether the legacy manager may auto-collect sponsor money.
 * Omitted (every existing caller) means the legacy rules exactly. */
export interface DeltaAdvanceOptions { curve?: EffortCurve; autoCollect?: boolean }
export function advanceDelta(s: DeltaState, now: number, scale: DeltaIncomeScale = 1, duringMatch = Boolean(s.draft), options?: DeltaAdvanceOptions): DeltaState {
  if (!Number.isSafeInteger(now) || now <= s.clockMs) return s;
  const elapsed = Math.min(DELTA_CAP_MS, now - s.clockMs);
  const room = Math.max(0, incomeCapacity(s, scale) - s.bankCents);
  const { gained, remainder: incomeRemainder } = accrueExactCents(
    incomeRate(s, scale),
    elapsed,
    s.incomeRemainder,
    room,
  );
  let next: DeltaState = { ...s, clockMs: now, bankCents: s.bankCents + gained,
    incomeRemainder: gained >= room ? 0 : incomeRemainder };
  if (s.pending) {
    const remainingMs = Math.max(0, s.pending.remainingMs - elapsed);
    next = remainingMs === 0 ? { ...installGear(next, s.pending.level), pending: null }
      : { ...next, pending: { ...s.pending, remainingMs } };
  }
  next = advanceReviews(next, elapsed);
  next = advanceDevelopment(next, elapsed, duringMatch, options?.curve);
  if (s.training && !duringMatch) {
    const remainingMs = s.training.remainingMs - elapsed;
    next = remainingMs > 0
      ? { ...next, training: { ...s.training, remainingMs } }
      : creditDeltaDrill({ ...next, training: undefined, preparedAxis: s.training.axis, xp: Math.min(XP_CAP, next.xp + 24) }, s.training.axis);
  }
  if (options?.autoCollect !== false && next.managerAutoCollect && next.cleared > 0 &&
      (elapsed >= 60000 || next.bankCents >= incomeRate(next, scale))) {
    next = collectDelta(next);
  }
  return next;
}
export function toggleDeltaManager(s: DeltaState): DeltaState {
  if (s.cleared < 1) return s;
  const next = { ...s, managerAutoCollect: !s.managerAutoCollect };
  return next.managerAutoCollect ? collectDelta(next) : next;
}
export function collectDelta(s: DeltaState): DeltaState {
  const amount = Math.min(s.bankCents, ledgerCreditHeadroom(s.athlete.economy));
  if (amount <= 0) return s;
  const paid = changeCash(s, amount, 'contract', false);
  return paid === s ? s : { ...paid, bankCents: s.bankCents - amount };
}
/** Buys as many steps as requested and affordable, stopping at the next delivery. */
export function quoteDeltaGear(s: DeltaState, count: number) {
  if (s.equipment?.architecture || s.pending || !Number.isSafeInteger(count) || count <= 0) {
    return { level: s.gearLevel, total: 0, pending: null };
  }
  let level = s.gearLevel;
  let total = 0;
  let pending: DeltaState['pending'] = null;
  while (level < gearLimit(s) && level - s.gearLevel < count) {
    const cost = gearCost(level);
    if (total + cost > s.athlete.economy.cashCents) break;
    total += cost;
    level += 1;
    if (level % 10 === 5) {
      pending = { level, costCents: cost, remainingMs: level === 5 ? 10000 : 30000 };
      break;
    }
  }
  return { level, total, pending };
}
export function buyDeltaGear(s: DeltaState, count: number): DeltaState {
  const { level, total, pending } = quoteDeltaGear(s, count);
  if (total === 0) return s;
  const paid = changeCash(s, total, 'workshop', true);
  if (paid === s) return s;
  return { ...installGear(paid, pending ? level - 1 : level), pending };
}
export function cancelDeltaGear(s: DeltaState): DeltaState {
  if (!s.pending) return s;
  const cap = ledgerCapFor(s.athlete.economy);
  if (s.pending.costCents > cap - s.athlete.economy.cashCents) return s;
  const seq = s.txSeq + 1;
  const refunded = refundCash(s.athlete.economy, s.pending.costCents, 'delta:' + seq + ':cancel-workshop');
  if (!refunded.applied) return s;
  return { ...s, txSeq: seq, pending: null, athlete: { ...s.athlete, economy: refunded.ledger } };
}
export function housingCost(s: DeltaState): number { return [2500, 7000, 18000][s.housing] ?? 0; }
export function improveDeltaHome(s: DeltaState): DeltaState {
  const cost = housingCost(s);
  if (!cost) return s;
  const paid = changeCash(s, cost, 'home', true);
  return paid === s ? s : { ...paid, housing: s.housing + 1 };
}
export function buyHomeTrainingEquipment(s: DeltaState, axis: PrimaryAxisId): DeltaState {
  const d = s.development;
  if (!d || s.draft || !DELTA_AXES.includes(axis) || d.equipment.includes(axis)) return s;
  const paid = changeCash(s, HOME_EQUIPMENT_COST, 'home-training-' + axis, true);
  return paid === s ? s : { ...paid, development: { ...d, equipment: [...d.equipment, axis] } };
}
export function startDeltaStudy(s: DeltaState): DeltaState {
  if (s.study) return s;
  return { ...s, study: { remainingMs: 30000 + 30000 * s.cleared, xp: 12 + 4 * s.housing + 4 * s.cleared, paused: false } };
}
export function queueDeltaReviews(s: DeltaState): DeltaState {
  return s.study ? s : { ...startDeltaStudy(s), queuedReviews: DELTA_REVIEW_BATCH - 1 };
}
function advanceReviews(s: DeltaState, elapsed: number): DeltaState {
  while (s.study && !s.study.paused) {
    const { remainingMs, xp } = s.study;
    if (elapsed < remainingMs) return { ...s, study: { ...s.study, remainingMs: remainingMs - elapsed } };
    elapsed -= remainingMs;
    const { queuedReviews, ...base } = s;
    s = { ...base, xp: Math.min(XP_CAP, s.xp + xp), study: null };
    if (queuedReviews) {
      s = startDeltaStudy(s);
      if (queuedReviews > 1) s = { ...s, queuedReviews: queuedReviews - 1 };
    }
  }
  return s;
}
export function startDeltaTraining(s: DeltaState, axis: PrimaryAxisId): DeltaState {
  if (s.development || !s.cleared || s.training || s.preparedAxis || s.draft || !DELTA_AXES.includes(axis)) return s;
  return { ...s, training: { axis, remainingMs: 60_000 } };
}
/** Earned-cash alternative to the free 60-second drill. Same temporary bonus,
 * no stacking or XP grant; never required to enter a match. */
export function buyDeltaCoaching(s: DeltaState, axis: PrimaryAxisId): DeltaState {
  if (s.development || !deltaTourUnlocked(s) || s.draft || s.training || s.preparedAxis || !DELTA_AXES.includes(axis)) return s;
  const paid = changeCash(s, DELTA_COACH_COST_CENTS, 'coach-preparation', true);
  return paid === s ? s : { ...paid, preparedAxis: axis };
}
export function pauseDeltaStudy(s: DeltaState): DeltaState {
  return s.study ? { ...s, study: { ...s.study, paused: !s.study.paused } } : s;
}
export function cancelDeltaStudy(s: DeltaState): DeltaState {
  const { queuedReviews, ...base } = s;
  return { ...base, study: null };
}
export function axisCost(s: DeltaState, axis: PrimaryAxisId): number { return 10 + 5 * s.athlete.axes[axis]; }
export function improveDeltaAxis(s: DeltaState, axis: PrimaryAxisId): DeltaState {
  const cost = axisCost(s, axis);
  if (s.livingV1 || s.draft || s.xp < cost || s.athlete.axes[axis] >= 30) return s;
  return { ...s, xp: s.xp - cost, athlete: { ...s.athlete, axes: { ...s.athlete.axes, [axis]: s.athlete.axes[axis] + 1 } },
    ...(s.development && s.athlete.axes[axis] === 29 ? { development: { ...s.development, effort: { ...s.development.effort, [axis]: 0 } } } : {}) };
}
export function respecDeltaAxes(s: DeltaState): DeltaState {
  if (s.development || s.draft) return s;
  const base = createInitialAthleteState(s.athlete.backgroundId, s.athlete.createdAtMs).axes;
  let refund = 0;
  for (const axis of DELTA_AXES) {
    for (let level = base[axis]; level < s.athlete.axes[axis]; level++) refund += 10 + 5 * level;
  }
  if (!refund || s.xp + refund > XP_CAP) return s;
  return { ...s, xp: s.xp + refund, equipped: null, athlete: { ...s.athlete, axes: base } };
}
export function inviteDeltaTrial(s: DeltaState, id: string): DeltaState {
  if (!s.cleared || s.draft || !Object.hasOwn(PARTNERS_CATALOG, id) || !careerPartnerEligible(s, id) || id === s.athlete.selectedPartnerId) return s;
  return { ...s, trialPartner: s.trialPartner === id ? undefined : id };
}
export function chooseDeltaPerk(s: DeltaState, axis: PrimaryAxisId): DeltaState {
  if (!s.cleared || s.draft || !DELTA_AXES.includes(axis)) return s;
  if(s.rpg&&usedCapacity(s)-(s.equipped?2:0)+2>capacity)return s;
  if (s.learned.includes(axis)) return s.equipped === axis ? s : { ...s, equipped: axis };
  if (s.athlete.axes[axis] < (axis === 'control' ? 6 : 5)) return s;
  if (s.xp < 30) return s;
  return { ...s, xp: s.xp - 30, learned: [...s.learned, axis], equipped: axis,
    athlete: { ...s.athlete, perkMastery: { ...s.athlete.perkMastery, [DELTA_PERKS[axis]]: { level: 1, xp: 0 } } } };
}
/** Court side is a free, existing athlete preference, frozen at match opening.
 * Complementing a partner affects the canonical simulation's natural side fit. */
export function selectDeltaSide(s: DeltaState, side: CourtSide): DeltaState {
  if (!s.cleared || s.draft || (side !== 'left' && side !== 'right') || s.athlete.preferredSide === side) return s;
  return { ...s, athlete: { ...s.athlete, preferredSide: side } };
}
export function switchDeltaPartner(s: DeltaState, id: string): DeltaState {
  if (!s.cleared || s.draft || !Object.hasOwn(PARTNERS_CATALOG, id) ||
      !s.athlete.story.pairHistory?.[id]?.played) return s;
  return { ...s, trialPartner: undefined, athlete: { ...s.athlete, selectedPartnerId: id } };
}
export function deltaChapterCount(s: DeltaState): number {
  return 1 + Number(s.wins > 0) + Number(s.cleared > 0) + Number(s.cleared > 1) + Number(s.cleared > 2) + Number(s.cleared > 3) + Number(deltaTourUnlocked(s));
}
export const DELTA_CHAPTERS = [
  { title: 'The borrowed racket', ruTitle: 'Одолженная ракетка',
    text: 'You leave your borrowed room with a scratched racket and no club contract. At the club, Elena pauses when she sees the racket. Then she points to the court. “One set, Alex. Give them a reason to remember your name.”',
    ruText: 'Ты выходишь из скромной комнаты с потёртой ракеткой и без контракта. В клубе Елена на миг замирает, увидев ракетку, затем указывает на корт: «Один сет, Алекс. Дай им повод запомнить твоё имя».',
    next: 'Win your first doubles set.', ruNext: 'Выиграй первый парный сет.' },
  { title: 'Someone noticed', ruTitle: 'Тебя заметили',
    text: 'The board offers you a small continuing contract after your first win. Elena puts an old doubles photograph on the bench. “One win opens a door. A title earns you a place.”',
    ruText: 'После первой победы клуб предлагает небольшой постоянный контракт. Елена кладёт на скамью старую фотографию пары: «Победа открывает дверь. Титул даёт тебе место».',
    next: 'Earn your club title.', ruNext: 'Завоюй клубный титул.' },
  { title: 'The missing partner', ruTitle: 'Исчезнувший напарник',
    text: 'Elena was once a finalist with the player who owned your racket. They stopped playing together before the final. She asks you to learn what makes a doubles partnership last.',
    ruText: 'Елена когда-то вышла в финал с владельцем твоей ракетки. Перед финалом их пара распалась. Она просит тебя понять, что делает спортивный союз прочным.',
    next: 'Try a partner and win the regional title.', ruNext: 'Испытай нового напарника и возьми региональный титул.' },
  { title: 'Elena’s second racket', ruTitle: 'Вторая ракетка Елены',
    text: 'At the academy, Elena shows you how she defended the glass while her partner attacked overhead. Their rackets suited different roles. Now the carbon workshop is yours to explore.',
    ruText: 'В академии Елена объясняет, как защищалась у стекла, пока напарник атаковал сверху. Их ракетки подходили разным ролям. Теперь тебе открыта карбоновая мастерская.',
    next: 'Find your style and earn the next title.', ruNext: 'Найди свой стиль и завоюй следующий титул.' },
  { title: 'The unfinished final', ruTitle: 'Несыгранный финал',
    text: 'The next title earns an Arena invitation. Elena admits that chasing separate glory cost her the old partnership. She leaves the photograph with you: “Finish your own story, not mine.”',
    ruText: 'Следующий титул приносит приглашение на Арену. Елена признаётся: погоня за личной славой разрушила её пару. Она оставляет фотографию тебе: «Заверши свою историю, не мою».',
    next: 'Challenge the Arena champions.', ruNext: 'Брось вызов чемпионам Арены.' },
  { title: 'Your own name', ruTitle: 'Твоё собственное имя',
    text: 'Your name is on the club wall now. Elena smiles at the old racket: it brought you here, but the career is yours. The Glass, Overhead and Precision Cups invite you to keep testing your partnership and style. Earn each trophy in your own way.',
    ruText: 'Теперь твоё имя на стене клуба. Елена улыбается, глядя на старую ракетку: она привела тебя сюда, но карьера принадлежит тебе. Кубки стекла, атак сверху и точности ждут новых испытаний. Завоюй каждый трофей по-своему.',
    next: 'Choose your next Arena challenge.', ruNext: 'Выбери следующее испытание Арены.' },
  { title: 'An open calendar', ruTitle: 'Открытый календарь',
    text: 'With all three cups on your shelf, Elena offers you an open invitation. "Try a new tactical route, or master every cup in one tour. You keep every trophy you have earned. The next season is your choice."',
    ruText: 'Когда все три кубка стоят на полке, Елена предлагает открытое приглашение: «Испытай новый тактический путь или стань мастером всех кубков за один тур. Все твои награды остаются с тобой. Следующий сезон — твой выбор».',
    next: 'Choose an optional Arena tour.', ruNext: 'Выбери необязательный тур Арены.' },
] as const;
export function dismissDeltaChapter(s: DeltaState): DeltaState {
  return { ...s, seenChapters: Math.min(deltaChapterCount(s), s.seenChapters + 1) };
}
/** Research switch only; no runtime route enables it. Existing titles stay unchanged. */
export function enablePostTitleResearch(s: DeltaState): DeltaState {
  return !s.world?.functional || s.draft || s.sportResearch ? s : {...s,sportResearch:'durable-arena'};
}
/** Points that open the title match, and what one set moves. */
export const CLUB_RATING = { open: 8, win: 6, loss: 2 } as const;
/** Fresh careers only, together with the daily cases. */
export function startClubSeason(s: DeltaState): DeltaState {
  const p = s.archive;
  return !p || p.incremental3V1 !== 1 || s.matchSeq || s.txSeq || s.draft || s.last || p.cases.length || p.owned.length || p.dailyWinsV1 || s.clubRatingV1 ? s
    : initManualMerge({ ...s, clubRatingV1: { points: 0, open: false, pairs: 3 }, archive: { ...p, dailyWinsV1: { day: 0, used: 0 } } });
}
function movedRating(s: DeltaState, e: Pick<DeltaEncounter, 'champion' | 'clubRevisitV1' | 'worldCourtV1'>, won: boolean, advanced: boolean) {
  const r = s.clubRatingV1!;
  if (advanced) return { ...r, points: 0, open: false };
  if (s.cleared >= FRONTIERS.length || e.clubRevisitV1 || e.worldCourtV1&&s.roadV1?.comparableV1!==1 || (e.champion && won)) return r;
  const points = Math.max(0, Math.min(CLUB_RATING.open, r.points + (won ? CLUB_RATING.win : -CLUB_RATING.loss)));
  return { ...r, points, open: r.open || points === CLUB_RATING.open };
}
/** The title meter after a set that was lost, by the same rule as at settlement. A forfeited set costs it exactly this. */
export const lostSetMeter = (s: DeltaState, e: Pick<DeltaEncounter, 'champion' | 'clubRevisitV1' | 'worldCourtV1'>): DeltaState['clubRatingV1'] =>
  s.clubRatingV1 ? movedRating(s, e, false, false) : undefined;
export function canPlayChampion(s: DeltaState): boolean {
  // Road to the Crown TEST: before the Crown the only title set is a Championship final reached through its bracket.
  if (s.roadV1 && s.cleared < FRONTIERS.length) return roadFinalDue(s);
  return (s.localWins >= 2 && (!s.clubRatingV1 || s.clubRatingV1.open || s.cleared >= FRONTIERS.length) && titleReady(s)) || (s.sportResearch === 'durable-arena' && s.cleared === FRONTIERS.length);
}
/** Build a frozen, disposable match projection. No XP or cash is granted here. */
function encounterSnapshot(s: DeltaState, champion: boolean, mode: DeltaModifierMode, opening: DeltaOpening, arenaEvent?: DeltaArenaEvent, elite = false, ordinaryName?: string, revisitClub?:number,primeQuickV1?:PrimaryAxes,worldCourtV1?:WorldCourtProfileV1,call?:CallPairV1,road?:RoadMark) {
  const f = deltaFrontier(s);
  const rival = deltaRival(s, champion, opening, arenaEvent, elite, ordinaryName,revisitClub,worldCourtV1,call,road?.foe);
  const axes = withPrimeQuick(effectiveAxes(s, mode),primeQuickV1);
  const perk = s.equipped ? DELTA_PERKS[s.equipped] : undefined;
  const baselineMastery = { ...s.athlete.perkMastery };
  // The background technique remains available at its original rank when no
  // learned technique is selected. Permanent mastery stays stored, not active.
  if (!perk) for (const axis of s.learned) {
    const id = DELTA_PERKS[axis];
    if (s.athlete.loadout.equippedPerkIds.includes(id)) baselineMastery[id] = { level: 1, xp: 0 };
  }
  const athlete: AthleteState = { ...s.athlete, axes,
    selectedPartnerId: !champion && s.trialPartner ? s.trialPartner : s.athlete.selectedPartnerId,
    readiness: { energy: 80, nutrition: 80, morale: 80, fatigue: 0 },
    loadout: perk ? { ...s.athlete.loadout, equippedPerkIds: [perk] } : s.rpg?{...s.athlete.loadout,equippedPerkIds:[]}:s.athlete.loadout,
    perkMastery: perk ? { ...s.athlete.perkMastery, [perk]: deltaTechniqueRank(s, s.equipped!) } : baselineMastery };
  const encounter: DeltaEncounter = {
    seq: s.matchSeq + 1, frontierIndex: f.index, champion,...(s.roadV1?.comparableV1===1?{comparableRatingV1:1 as const,...(s.archive?.comparableEconomyV1?{comparableEconomyV1:s.archive.comparableEconomyV1.v}:{})}:{}),...(worldCourtV1?{worldCourtV1}:{}),...(call?{callV1:call}:{}),...(road?{roadGameV1:road}:{}),...(primeQuickV1?{primeQuickV1}:{}),
    ...(revisitClub===undefined?{}:{clubRevisitV1:{version:1 as const,club:revisitClub}}),
    ...(s.equipment ? { equipmentFrame: s.equipment.equipped } : {}),
    ...(s.athleteKit?{kitLoadout:{...s.athleteKit.active}}:{}),
    ...(s.archive ? { archiveLoadout: { ...s.archive.equipped } } : {}),
    ...(arenaEvent ? { arenaEvent, arenaObjectiveVersion: s.sportingEngine ? 3 as const : DELTA_ARENA_OBJECTIVE_VERSION, ...(elite ? { arenaElite: true as const } : {}) } : {}),
    partnerId: athlete.selectedPartnerId, rivalName: rival.name,
    ...(!champion&&s.cleared<FRONTIERS.length&&!road?.foe&&hasThirdPairs(s)&&threePairCard(f.index,rival.name)?{thirdPairV1:1 as const}:{}),
    rivalAxes: { ...rival.axes }, athleteAxes: axes,
  };
  return { athlete, rival, encounter, seed: s.athlete.createdAtMs + ':delta:' + encounter.seq };
}
/** Stable Sport only. Eligibility follows a real career objective, not playback speed.
 * A played but irrelevant repeat remains useful practice; a scoreless loss retains
 * consolation. Never changes opponent strength, match outcome, or earned entitlements. */
type SportingScore = Pick<PracticeMatch, 'winner' | 'finalScore'>;
/** Cash of one set in each division of the World League, won and lost. The last title set of the Arena pays 240 and 60. */
export const LEAGUE_PURSE: Readonly<Record<1 | 2 | 3, readonly [won: number, lost: number]>> = { 3: [15000, 4500], 2: [20000, 6000], 1: [30000, 9000] };
type RewardedSet = Pick<DeltaEncounter, 'champion' | 'rivalName' | 'arenaEvent' | 'arenaElite' | 'clubRevisitV1' | 'worldCourtV1' | 'callV1' | 'rankedEventV1' | 'comparableRatingV1' | 'comparableRankedV1' | 'comparableEconomyV1'> & Pick<DeltaMatchDraft,'rankedCupEventV1'> & Parameters<typeof matchFormat>[0];

function archiveSportReward(s: DeltaState, e: RewardedSet, score: SportingScore, match?: PracticeMatch, arena?: ArenaSet, length?: MatchFormat) {
  const f = deltaFrontier(s);
  const won = score.winner === 'player_pair';
  const event = e.arenaEvent;
  const active = s.tour?.active;
  const tactic = arena?.tactic ?? 'balanced';
  const tourAttempt = Boolean(event && active && Boolean(active.elite) === Boolean(e.arenaElite) &&
    deltaTourAllowedPlans(s.tour!, event,s.archive?.arenaWinTourTestV1===1).includes(tactic));
  const newMastery = Boolean(event && arena && !s.arenaMastery?.includes(event) && arena.achieved());
  const league = e.rankedEventV1?.div;
  const comparableOrdinary=e.comparableRatingV1===1&&!e.champion&&!e.rankedCupEventV1&&!e.rankedEventV1&&(!e.comparableEconomyV1||!event);
  const relevant = comparableOrdinary&&e.comparableRankedV1!==1?false:league ? true : e.champion
    ? s.cleared < FRONTIERS.length || Boolean(event && !s.arenaMedals?.includes(event)) || tourAttempt || newMastery
    : e.callV1?false // Pays what any repeated Arena set pays: the Crown is the stake, not the purse.
    : e.worldCourtV1?!s.worldCourtHistoryV1?.[e.worldCourtV1.pairId]?.won:(!e.clubRevisitV1 && !canPlayChampion(s)) || !s.world?.rivals[e.rivalName]?.won;
  const gp = score.finalScore.gamesPlayer, go = score.finalScore.gamesOpponent;
  const lossCash = league ? LEAGUE_PURSE[league][1] : e.champion ? f.championLossCents : f.ordinaryLossCents;
  const lossXP = e.champion || league ? 20 : 12;
  // Court law 1: only a set verified on court has the short format; Cash follows its length, experience stays per match.
  // An Arena cup pays the same on court as in Quick, whatever its length.
  const format = length ?? (match || event ? 'set' as const : matchFormat(e));
  // A short match can be lost without a game and still be a real one.
  const honest=won||gp>0||format!=='set';
  const eligible = relevant && honest;
  // Comparable TEST: ordinary ranked purse/base XP is uniform by result and venue.
  // Historic archive/PP eligibility is deliberately independent until economy calibration.
  const uniformRated=comparableOrdinary&&e.comparableRankedV1===1&&honest;
  const smooth=uniformRated&&s.archive?.comparableEconomyV1&&e.comparableEconomyV1===s.archive.comparableEconomyV1.v?SMOOTH_RATED_PURSE[f.index]:undefined;
  if (eligible||uniformRated) return { kind: eligible?'career' as const:'practice' as const,uniformRated,purse: formatPurse(smooth ? smooth[won?0:1] : won ? league ? LEAGUE_PURSE[league][0] : (e.champion ? f.championWinCents : f.ordinaryWinCents) : lossCash, format),
    xp: won ? (e.champion || league ? 45 : 24) : lossXP };
  // Scale consolation by the number of games actually contested, with a positive floor.
  // No real-time delay, daily cap, or reward penalty for using See result.
  const fraction = (Math.min(gp, go) + 1) / (Math.max(gp, go) + 1);
  return { kind: (!won && gp === 0 ? 'shutout' : 'practice') as 'shutout' | 'practice',
    purse: formatPurse(Math.ceil(lossCash * fraction), format), xp: Math.ceil(lossXP * fraction) };
}
/** The wins that carry an item: the two that open a title, the title itself, the first medal of a cup and the last cup of an elite styles tour. */
function bringsItem(s: DeltaState, set: Pick<DeltaEncounter, 'champion' | 'arenaEvent' | 'arenaElite' | 'clubRevisitV1'>, plan: MatchPlan): boolean {
  const event = set.arenaEvent, active = s.tour?.active;
  if (event && set.arenaElite) return Boolean(active?.elite && (s.archive?.arenaWinTourTestV1===1 || active.format === 'styles') && active.rounds.length === DELTA_ARENA_EVENTS.length - 1 && deltaTourAllowedPlans(s.tour!, event,s.archive?.arenaWinTourTestV1===1).includes(plan) &&
    s.archive!.cases.filter(c => c.kind === 'earned' && c.milestone.startsWith('milestone:elite:')).length < ELITE_CASE_CAP);
  if (event) return !s.arenaMedals?.includes(event);
  if (s.cleared >= FRONTIERS.length || set.clubRevisitV1) return false;
  return set.champion ? !usesTitleSeries(s) || s.world?.series.won === 1 : s.localWins < 2;
}
/** What a win in this set would pay, by the same rule that settles it. `gear` says that it also brings an item.
 * A repeat against a beaten pair pays by how close the score was, so its sum is only `about`: it is counted for one game lost in three. */
export function winPrize(s: DeltaState, set: Pick<DeltaEncounter, 'champion' | 'rivalName' | 'arenaEvent' | 'arenaElite' | 'clubRevisitV1' | 'callV1'>, plan: MatchPlan, length: MatchFormat, at = Date.now()): { cents: number; about: boolean; gear: boolean; /** Club rating of a win, while it still has to open the title set. */ rating?: number } | undefined {
  if (s.archive?.mode !== 'sport-stable' || (set.champion && !canPlayChampion(s))) return;
  const score = { winner: 'player_pair' as const, finalScore: { gamesPlayer: 3, gamesOpponent: 1 } } as SportingScore;
  const exact=s.roadV1?.comparableV1===1?s.draft?.rivalName===set.rivalName&&s.draft.champion===set.champion?s.draft:undefined:undefined;
  if(s.roadV1?.comparableV1===1&&!exact)return;
  const reward = archiveSportReward(s, { ...set,...(exact??{}), seq: s.matchSeq + 1, frontierIndex: deltaFrontier(s).index }, score, undefined,
    set.arenaEvent ? { tactic: plan, won: true, achieved: () => false } : undefined, length);
  return { cents: reward.purse, about: reward.kind !== 'career'&&!('uniformRated' in reward&&reward.uniformRated),
    gear: bringsItem(s, set, plan) || (dailyWinsLeft(s, at) ?? 0) > 0,
    ...(s.clubRatingV1 && !s.clubRatingV1.open && s.cleared < FRONTIERS.length && !set.champion && !set.clubRevisitV1 ? { rating: CLUB_RATING.win } : {}) };
}
function settleEncounter(s: DeltaState, e: DeltaEncounter, score: SportingScore, match?: PracticeMatch, captureTour = false, live?: ArenaSet, verifiedMatchId?:string): DeltaState {
  if(s.archive?.comparableEconomyV1&&(!verifiedMatchId||e.comparableEconomyV1!==s.archive.comparableEconomyV1.v))return s;
  if (e.seq !== s.matchSeq + 1 || e.frontierIndex !== deltaFrontier(s).index ||
      (e.champion && !canPlayChampion(s))) return s;
  // A bracket set moves its event; one whose round is not the open one settles nothing.
  const road = e.roadGameV1 ? s.roadV1 && roadSettle(s.roadV1, e.roadGameV1, e.seq, score.winner === 'player_pair') : s.roadV1;
  if (e.roadGameV1 && !road) return s;
  const f = deltaFrontier(s);
  const won = score.winner === 'player_pair';
  const arena = match ? arenaSetOf(e, match) : live;
  const sportReward = s.archive?.mode === 'sport-stable' ? archiveSportReward(s, e, score, match, arena) : undefined;
  const purse = sportReward?.purse ?? (e.champion ? (won ? f.championWinCents : f.championLossCents) : (won ? f.ordinaryWinCents : f.ordinaryLossCents));
  const headroom = ledgerCreditHeadroom(s.athlete.economy);
  // Expanded v2 ledgers reject atomically if full purse cannot be credited (never silently discarding reward);
  // legacy v1 ledgers preserve historical cap-clamping settlement semantics.
  if (isExpandedLedger(s.athlete.economy) && purse > headroom) return s;
  const cashCents = isExpandedLedger(s.athlete.economy) ? purse : Math.min(purse, headroom);
  const xp = Math.min(XP_CAP - s.xp, sportReward?.xp ?? (e.champion ? (won ? 45 : 20) : (won ? 24 : 12)));
  const paid = changeCash(s, cashCents, 'match', false);
  if (paid === s) return s;
  const partnerId = e.partnerId;
  const chemistry = s.athlete.partnerChemistry[partnerId] ?? PARTNERS_CATALOG[partnerId]!.baseChemistry;
  // Apply only to deliberately equipped, learned techniques at guarded settlement.
  const selected = s.equipped && s.learned.includes(s.equipped) ? s.equipped : null;
  const perkId = selected ? DELTA_PERKS[selected] : undefined;
  const perkMastery = match && !s.development && perkId && selected ? settleTechniqueMastery({
    ...paid.athlete, loadout: { ...paid.athlete.loadout, equippedPerkIds: [perkId] },
    perkMastery: { ...paid.athlete.perkMastery, [perkId]: deltaTechniqueRank(s, selected) },
  }, match.events) : paid.athlete.perkMastery;
  const world = e.worldCourtV1?s.world:recordCareerWorld(s, rivalKey(s, e.rivalName, e.callV1?.id), e.champion, won);
  const generated=e.worldCourtV1?.pairId,priorGenerated=generated?s.worldCourtHistoryV1?.[generated]:undefined;
  const worldCourtHistory=generated?{...s.worldCourtHistoryV1,[generated]:{played:(priorGenerated?.played??0)+1,won:(priorGenerated?.won??0)+Number(won)}}:undefined;
  const advanced = e.champion && won && s.cleared < FRONTIERS.length && (!usesTitleSeries(s) || s.world?.legacyTitleSeq === e.seq || world?.lastSeries?.won === 2);
  const titleWon = e.champion && won && (!world || s.cleared === FRONTIERS.length || advanced);
  const mastered = Boolean(arena && e.arenaEvent && s.arenaMedals?.includes(e.arenaEvent) && !s.arenaMastery?.includes(e.arenaEvent) && arena.achieved(1));
  const equipmentFrame = e.equipmentFrame ?? s.equipment?.equipped;
  const receipt: Omit<DeltaReceipt, 'match'> = { ...(e.primeQuickV1?{primeQuickV1:e.primeQuickV1}:{}),rivalAxes: e.rivalAxes, athleteAxes: e.athleteAxes, champion: e.champion, cashCents, xp, advanced,
    ...(equipmentFrame ? { equipmentFrame } : {}), ...(e.kitLoadout ? { kitLoadout: e.kitLoadout } : {}),
    ...(e.arenaEvent ? { arenaEvent: e.arenaEvent, ...(e.arenaObjectiveVersion !== undefined ? { arenaObjectiveVersion: e.arenaObjectiveVersion } : {}) } : {}),
    ...(mastered ? { arenaMastered: true } : {}), ...(e.arenaElite ? { arenaElite: true } : {}) };
  const eliminated = Boolean(arena && !won) && tourRunRidesOn(s, e);
  const settled: DeltaState = { ...paid, matchSeq: e.seq, wins: s.wins + Number(won),
    localWins: titleWon || eliminated ? 0 : s.localWins + Number(!e.champion && won && !e.clubRevisitV1&&(!e.worldCourtV1||s.roadV1?.comparableV1===1&&s.cleared<FRONTIERS.length)),
    ...(s.clubRatingV1 ? { clubRatingV1: movedRating(s, e, won, advanced) } : {}),
    cleared: s.cleared + Number(advanced), titles: s.titles + Number(titleWon),
    ...(road ? { roadV1: road } : {}),
    ...(e.arenaEvent && won ? { arenaMedals: [...new Set([...(s.arenaMedals ?? []), e.arenaEvent])] } : {}),
    ...(e.arenaEvent && mastered ? { arenaMastery: [...(s.arenaMastery ?? []), e.arenaEvent] } : {}),
    ...(s.tour && arena ? { tour: recordDeltaTour(s, e, arena, captureTour) } : {}),
    ...(world ? { world } : {}),...(worldCourtHistory?{worldCourtHistoryV1:worldCourtHistory}:{}),
    xp: s.xp + xp, draft: null,
    ...(!e.champion && s.trialPartner ? { trialPartner: undefined } : {}),
    ...(s.preparedAxis ? { preparedAxis: undefined } : {}),
    athlete: { ...paid.athlete, perkMastery, partnerChemistry: { ...paid.athlete.partnerChemistry, [partnerId]: Math.min(100, chemistry + (e.champion ? 4 : 2)) },
      story: recordPairProgress(paid.athlete.story, partnerId, 'match', won) },
    last: match ? { match, ...receipt } : null,
  };
  if (s.archive) {
    const archiveReward = sportReward?.kind;
    if (settled.last) {
      settled.last.archiveLoadout = e.archiveLoadout;
      if (archiveReward) settled.last.archiveReward = archiveReward;
    }
    const eligibleOutcome = { ...receipt, match: { winner: score.winner, seed: match?.seed ?? s.athlete.createdAtMs + ':delta:' + e.seq } };
    const smoothReceipt:SmoothReceipt|undefined=s.archive.comparableEconomyV1&&verifiedMatchId?{matchId:verifiedMatchId,mark:smoothReceiptMark(!e.champion&&!e.arenaEvent&&!e.rankedEventV1&&!('rankedCupEventV1' in e&&e.rankedCupEventV1),e.comparableRankedV1===1,won,score.finalScore.gamesPlayer,match||e.arenaEvent?'set':matchFormat(e),archiveReward==='career'),gamesFor:score.finalScore.gamesPlayer,format:match||e.arenaEvent?'set':matchFormat(e)}:undefined;
    return settleArchiveMatch(s, settled, equipmentEntitlement(s, settled, eligibleOutcome), archiveReward,smoothReceipt);
  }
  return attachEquipmentReward(s, settled);
}
/** The owner opens a deliberate set; the three canonical continuations share a frozen opening. */
export function prepareDeltaMatch(s: DeltaState, champion: boolean, plan: MatchPlan, arenaEvent?: DeltaArenaEvent, elite = false, ordinaryName?: string,revisitClub?:number,primeQuickV1?:PrimaryAxes,worldCourtV1?:WorldCourtProfileV1,call?:CallPairV1,onRoad?:boolean): DeltaState {
  // Road to the Crown TEST: a bracket set takes its pair from the draw, never from the caller; a title set is always one.
  const round = onRoad || s.roadV1 && champion && s.cleared < FRONTIERS.length ? roadNext(s) : undefined;
  if ((onRoad || s.roadV1 && champion && s.cleared < FRONTIERS.length) && (!round || champion !== round.champion ||
      (ordinaryName !== undefined && ordinaryName !== round.name) || arenaEvent || elite || revisitClub !== undefined || primeQuickV1 || worldCourtV1 || call)) return s;
  if (onRoad && !champion) ordinaryName = round!.name;
  if(call&&(ordinaryName!==call.name||revisitClub!==undefined||primeQuickV1||worldCourtV1||arenaEvent||elite||!postCrownOrdinaryLivePair(besideTour(s),deltaFrontier(s).ordinaryRivals[0].name)||
    !admittedCallPair({callV1:call,rivalName:call.name,frontierIndex:deltaFrontier(s).index,champion},String(s.athlete.createdAtMs))))return s;
  if(worldCourtV1&&(!validWorldCourtProfile(worldCourtV1,String(s.athlete.createdAtMs))||ordinaryName!==worldCourtV1.name||(s.roadV1?.comparableV1!==1&&(s.cleared!==FRONTIERS.length||s.titles<FRONTIERS.length))||!s.world?.functional||!s.development||s.archive?.mode!=='sport-stable'||s.athlete.economy.ledgerVersion!==2||champion||arenaEvent||elite||revisitClub!==undefined||primeQuickV1||s.tour?.active||s.trialPartner||s.sportResearch))return s;
  if(primeQuickV1&&(!validPrimeQuickForm(primeQuickV1)||champion||arenaEvent||elite||revisitClub!==undefined||!postCrownOrdinaryLivePair(s,ordinaryName)))return s;
  if(revisitClub!==undefined&&(champion||arenaEvent||elite||!canPrepareClubRevisit(s,revisitClub,ordinaryName)))return s;
  if (!worldCourtV1&&!call&&!round?.mark.foe&&revisitClub===undefined&&ordinaryName!==undefined&&(champion||!s.world?.functional||!deltaFrontier(s).ordinaryRivals.some(r=>r.name===ordinaryName)))return s;
  if (s.draft || (champion && !canPlayChampion(s)) ||
      (arenaEvent !== undefined && (!champion || s.cleared !== FRONTIERS.length || !DELTA_ARENA_EVENTS.includes(arenaEvent))) ||
      (elite && (!arenaEvent || !s.tour?.active?.elite || !deltaEliteUnlocked(s)))) return s;
  const { athlete, rival, encounter, seed } = encounterSnapshot(s, champion, 'additive', 'club', arenaEvent, elite, ordinaryName,revisitClub,primeQuickV1,worldCourtV1,call,round?.mark);
  const choices = {
    balanced: simulatePracticeMatch(athlete, seed, rival, plan, 'balanced', true, s.development && s.equipped ? {perkId:DELTA_PERKS[s.equipped],baseAxis:s.athlete.axes[s.equipped]} : undefined, Boolean(s.world && (!s.world.integrated || s.world.finishImportedSeries)), s.sportingEngine,undefined,rpgMatchInput(s)),
    net_pressure: simulatePracticeMatch(athlete, seed, rival, plan, 'net_pressure', true, s.development && s.equipped ? {perkId:DELTA_PERKS[s.equipped],baseAxis:s.athlete.axes[s.equipped]} : undefined, Boolean(s.world && (!s.world.integrated || s.world.finishImportedSeries)), s.sportingEngine,undefined,rpgMatchInput(s)),
    patient_defense: simulatePracticeMatch(athlete, seed, rival, plan, 'patient_defense', true, s.development && s.equipped ? {perkId:DELTA_PERKS[s.equipped],baseAxis:s.athlete.axes[s.equipped]} : undefined, Boolean(s.world && (!s.world.integrated || s.world.finishImportedSeries)), s.sportingEngine,undefined,rpgMatchInput(s)),
  };
  return { ...s, draft: { ...encounter, plan, choices, opening: 'club' } };
}
export function lockDeltaTactic(s: DeltaState, tactic: MatchPlan): DeltaState {
  if (!s.draft || s.draft.selected || !DELTA_PLANS.includes(tactic)) return s;
  return { ...s, draft: { ...s.draft, selected: tactic } };
}
/** Exactly one selected continuation is settled. Reloading or replaying cannot award it again. */
export function settleDeltaMatch(s: DeltaState, tactic: MatchPlan, captureTour = false): DeltaState {
  if(s.draft&&Object.hasOwn(s.draft,'partnerGrowthV1'))return s;
  const d = s.draft;
  if (!d || d.roadGameV1 || hasWorldCourtMark(d)||hasClubRevisitMark(d) || Object.hasOwn(d,'opponentPolicyV1') || hasLateLiveMark(d) || !DELTA_PLANS.includes(tactic) ||
      (d.selected && d.selected !== tactic) || (s.archive && !d.selected)) return s;
  return settleEncounter(s, d, d.choices[tactic], d.choices[tactic], captureTour);
}
/** Scoring boundary for verified live records. An Arena set also needs to know whether its replay met the cup objective;
 * an unmarked Arena or tour draft stays on the canonical path. */
export function settleDeltaSportingScore(s: DeltaState, score: SportingScore, arenaObjective?: boolean, verifiedMatchId?:string): DeltaState {
  const d = s.draft;
  if (!d?.selected || !s.development || s.archive?.mode !== 'sport-stable' ||
      (s.cleared >= FRONTIERS.length && !isPostCrownOrdinaryLiveDraft(s) && !isArenaLiveDraft(s)) ||
      (d.arenaEvent ? !isArenaLiveDraft(s) || arenaObjective === undefined : false) || tourBlocksLive(s)) return s;
  return settleEncounter(s, d, score, undefined, true,
    d.arenaEvent ? { tactic: d.selected, won: score.winner === 'player_pair', achieved: () => arenaObjective === true } : undefined,verifiedMatchId);
}

/** Explicit auto-result path for benchmarks and accessibility. Never invoked by the clock. */
export function playDeltaMatch(s: DeltaState, champion: boolean, plan: MatchPlan, tactic?: MatchPlan,
  mode: DeltaModifierMode = 'additive', timing?: {
    durationMs: (match: PracticeMatch) => number;
    deadlineMs: number;
    scale: DeltaIncomeScale;
    opening: DeltaOpening;
  }): DeltaState {
  if (s.archive || s.draft || (champion && !canPlayChampion(s))) return s;
  const { athlete, rival, encounter, seed } = encounterSnapshot(s, champion, mode, timing?.opening ?? 'club');
  const match = simulatePracticeMatch(athlete, seed, rival, plan, tactic, true, s.development && s.equipped ? {perkId:DELTA_PERKS[s.equipped],baseAxis:s.athlete.axes[s.equipped]} : undefined, Boolean(s.world && (!s.world.integrated || s.world.finishImportedSeries)), s.sportingEngine,undefined,rpgMatchInput(s));
  const end = timing ? s.clockMs + timing.durationMs(match) : s.clockMs;
  if (timing && end > timing.deadlineMs) return s;
  return settleEncounter(advanceDelta(s, end, timing?.scale, true), encounter, match, match);
}
