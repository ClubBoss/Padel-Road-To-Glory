import {
  CURRENT_PAYOUT_VERSION,
  ECONOMY,
  leagueMatchPayoutCents,
  leagueMatchXp,
  payoutSchedule,
} from '../../content/catalogs/economyConfig';
import { EQUIPMENT_CATALOG, PARTNERS_CATALOG } from '../../content/catalogs/gameCatalog';
import { settleTechniqueMastery } from '../builds/mastery';
import { getRacketTuningLevel, racketTuningMatchModifiers } from '../progression/racketTuning';
import { recordPairProgress } from '../world/pairHistory';
import { syncDiscoveryState } from '../discovery/discovery';
import { creditCash, isExpandedLedger } from '../economy/ledger';
import { addCareerXp, addSkillXp } from '../engine';
import { matchSkillExperience, validMatchSkillXp, type MatchSkillXp } from './matchExperience';
import { applyReadinessDelta } from '../needs/needs';
import type { AthleteState, PrimaryAxes } from '../types';
import { type MatchPlan } from './rallyTrace';
import { competitionProgress, tierOpponent, type CompetitionTier } from './competitionLadder';
import { settleSeasonContract, validContractResult, type ContractResult } from '../progression/seasonContracts';
import { validRecordedMatch } from './recordedMatchValidation';
import { simulatePracticeMatch, type PracticeMatch } from './practiceMatch';

export const LOCAL_FIXTURES = [
  { id: 'court_opening', name: 'Neighborhood Open', rival: 'Mia & Leo', axes: { power: 5, agility: 5, control: 5 }, prizeCents: ECONOMY.leaguePrize.court_opening },
  { id: 'glass_challenge', name: 'Glass Challenge', rival: 'Nora & Sam', axes: { power: 4, agility: 8, control: 6 }, prizeCents: ECONOMY.leaguePrize.glass_challenge },
  { id: 'club_final', name: 'Club Showcase', rival: 'Inez & Dani', axes: { power: 8, agility: 5, control: 7 }, prizeCents: ECONOMY.leaguePrize.club_final },
] as const;
export type FixtureId = typeof LOCAL_FIXTURES[number]['id'];
export interface CareerMatchReceipt {
  readonly fixtureId: FixtureId;
  readonly ordinal: number;
  readonly competitionTier?: CompetitionTier;
  readonly competitionName?: string;
  readonly settledAtMs: number;
  readonly match: PracticeMatch;
  readonly payoutVersion?: number;
  readonly cashCents: number;
  readonly contractReward?: ContractResult;
  readonly xp: number;
  readonly ratingDelta: number;
  readonly skillXp?: MatchSkillXp;
}
export interface LeagueProgress {
  readonly rating: number;
  readonly totalPlayed: number;
  readonly totalWins: number;
  readonly historyStartRating: number;
  readonly seasonTrainingBaseline: number;
  readonly results: readonly CareerMatchReceipt[];
}

export const LEAGUE_HISTORY_LIMIT = 6;
export function createLeagueProgress(): LeagueProgress {
  return { rating: 100, totalPlayed: 0, totalWins: 0, historyStartRating: 100, seasonTrainingBaseline: 0, results: [] };
}
export function leagueSeason(state: AthleteState): number {
  return Math.floor(state.league.totalPlayed / LOCAL_FIXTURES.length) + 1;
}
export function nextLocalFixture(state: AthleteState) {
  const base = LOCAL_FIXTURES[state.league.totalPlayed % LOCAL_FIXTURES.length]!;
  const season = leagueSeason(state);
  const tier = competitionProgress(state).tier;
  const special = tierOpponent(tier.id, state.league.totalPlayed % LOCAL_FIXTURES.length);
  // Smooth calibrated tier scaling: eliminates the W17 S4-S9 step-wall while keeping finals exciting.
  const boost =
    tier.id === 'local'
      ? Math.min(1, Math.max(0, season - 1))
      : tier.id === 'regional'
        ? Math.min(2, Math.max(0, season - 2))
        : Math.min(3, Math.max(1, season - 3));
  const prizeCents = leagueMatchPayoutCents(ECONOMY, base.id, state.league.totalPlayed, tier.id, true);
  const appearanceCents = leagueMatchPayoutCents(ECONOMY, base.id, state.league.totalPlayed, tier.id, false);
  return { ...base, name: special?.name ?? base.name, rival: special?.rival ?? base.rival, tier: tier.id,
    axes: { power: base.axes.power + boost + (special?.delta.power ?? 0), agility: base.axes.agility + boost + (special?.delta.agility ?? 0), control: base.axes.control + boost + (special?.delta.control ?? 0) },
    prizeCents, appearanceCents, ordinal: state.league.totalPlayed };
}
export function needsSeasonPreparation(state: AthleteState): boolean {
  return state.league.totalPlayed > 0 && state.league.totalPlayed % LOCAL_FIXTURES.length === 0
    && state.story.completedTrainingSessions <= state.league.seasonTrainingBaseline;
}
export function canPlayLocalFixture(state: AthleteState, fixtureId: FixtureId): string | undefined {
  if (!state.careerStarted) return 'Start your career first.';
  if (nextLocalFixture(state).id !== fixtureId) return 'This fixture is already played or not available yet.';
  if (needsSeasonPreparation(state)) return 'Complete a training session before the next season.';
  if (state.activeActivity) return 'Finish your current activity before competing.';
  if (state.readiness.energy < 25 || state.readiness.nutrition < 20 || state.readiness.fatigue > 70) {
    return 'Recover or eat before competing.';
  }
  return undefined;
}

export function previewLocalFixture(state: AthleteState, plan: MatchPlan, tactic?: MatchPlan): PracticeMatch {
  const fixture = nextLocalFixture(state);
  return simulatePracticeMatch(state, state.createdAtMs + ':local-league:' + fixture.ordinal + ':' + fixture.id,
    { name: fixture.rival, axes: fixture.axes as PrimaryAxes }, plan, tactic);
}

const CHANGEOVER_PLANS = ['balanced', 'net_pressure', 'patient_defense'] as const;

export interface TacticalFixtureDraft {
  ordinal: number;
  partnerId: string;
  racketId: string;
  plan: MatchPlan;
  choices: Record<MatchPlan, PracticeMatch>;
}

export function beginTacticalFixture(state: AthleteState, plan: MatchPlan) {
  if (state.tacticalFixture) return { state, draft: state.tacticalFixture };
  const fixture = nextLocalFixture(state);
  const error = canPlayLocalFixture(state, fixture.id);
  if (error || !CHANGEOVER_PLANS.includes(plan)) return { state, error: error ?? 'Invalid match plan.' };
  const draft: TacticalFixtureDraft = {
    ordinal: fixture.ordinal, partnerId: state.selectedPartnerId, racketId: state.equippedItems.racket, plan,
    choices: {
      balanced: previewLocalFixture(state, plan, 'balanced'),
      net_pressure: previewLocalFixture(state, plan, 'net_pressure'),
      patient_defense: previewLocalFixture(state, plan, 'patient_defense'),
    },
  };
  return { state: { ...state, tacticalFixture: draft }, draft };
}

export function validTacticalFixture(value: unknown, state: AthleteState): boolean {
  if (value === undefined) return true;
  if (!value || typeof value !== 'object') return false;
  const draft = value as TacticalFixtureDraft;
  if (!state.careerStarted || draft.ordinal !== state.league.totalPlayed ||
    !Object.hasOwn(PARTNERS_CATALOG, draft.partnerId) || !Object.hasOwn(EQUIPMENT_CATALOG, draft.racketId) ||
    EQUIPMENT_CATALOG[draft.racketId]?.slot !== 'racket' || !CHANGEOVER_PLANS.includes(draft.plan) ||
    !draft.choices || typeof draft.choices !== 'object') return false;
  const fixture = nextLocalFixture(state);
  const expectedSeed = state.createdAtMs + ':local-league:' + fixture.ordinal + ':' + fixture.id;
  const baseline = draft.choices[draft.plan];
  if (!validRecordedMatch(baseline)) return false;
  const endOpening = baseline.events.findIndex(e => e.scoreAfter.gamesPlayer + e.scoreAfter.gamesOpponent === 2) + 1;
  if (!endOpening) return false;
  const opening = JSON.stringify(baseline.events.slice(0, endOpening));
  return CHANGEOVER_PLANS.every(tactic => {
    const match = draft.choices[tactic];
    return validRecordedMatch(match) && match.seed === expectedSeed && match.plan === draft.plan &&
      match.tacticalShift === tactic && match.partnerName === PARTNERS_CATALOG[draft.partnerId]?.name &&
      match.opponentName === fixture.rival && JSON.stringify(match.events.slice(0, endOpening)) === opening;
  });
}

/** Simulate once and atomically return the entire settled state; callers must persist before revealing. */
export function playLocalFixture(state: AthleteState, fixtureId: FixtureId, nowMs: number, ordinal: number, plan: MatchPlan = 'balanced',
  change?: { tactic: MatchPlan; preview: PracticeMatch }): {
  state: AthleteState; receipt?: CareerMatchReceipt; error?: string;
} {
  if (ordinal !== state.league.totalPlayed) return { state, error: 'This match attempt is no longer current.' };
  const error = canPlayLocalFixture(state, fixtureId);
  if (error) return { state, error };
  const fixture = nextLocalFixture(state)!;
  const draft = state.tacticalFixture;
  const baseline = draft?.choices[draft.plan] ?? previewLocalFixture(state, plan);
  if (change && (!CHANGEOVER_PLANS.includes(change.tactic) || JSON.stringify(change.preview) !== JSON.stringify(baseline))) {
    return { state, error: 'Your match setup changed. Open the fixture again.' };
  }
  const match = draft ? draft.choices[change?.tactic ?? draft.plan]
    : change ? previewLocalFixture(state, plan, change.tactic) : baseline;
  const partnerId = draft?.partnerId ?? state.selectedPartnerId;
  const won = match.winner === 'player_pair';
  const cashCents = leagueMatchPayoutCents(ECONOMY, fixture.id, ordinal, fixture.tier, won);
  const xp = leagueMatchXp(ECONOMY, fixture.tier, won);
  const ratingDelta = won ? 18 : -Math.min(8, state.league.rating);
  const skillXp = matchSkillExperience(match.events);
  let receipt: CareerMatchReceipt = { skillXp, fixtureId, ordinal, payoutVersion: CURRENT_PAYOUT_VERSION, competitionTier: fixture.tier, competitionName: fixture.name, settledAtMs: nowMs, match, cashCents, xp, ratingDelta };
  const credit = creditCash(state.economy, cashCents, 'local_fixture:' + ordinal + ':' + fixture.id);
  if (isExpandedLedger(state.economy) && cashCents > 0 && !credit.applied) {
    return { state, error: 'Reward exceeds technical ledger headroom.' };
  }
  const economy = credit.ledger;
  const partner = PARTNERS_CATALOG[partnerId];
  const chemistry = partner ? { ...state.partnerChemistry, [partner.id]: Math.min(100, (state.partnerChemistry[partner.id] ?? partner.baseChemistry) + 3) } : state.partnerChemistry;
  const activeRacketId = draft?.racketId ?? state.equippedItems.racket;
  const racket = EQUIPMENT_CATALOG[activeRacketId]?.racketSpecs;
  const tuneMods = racketTuningMatchModifiers(activeRacketId, getRacketTuningLevel(state, activeRacketId));
  const all = [...state.league.results, receipt];
  const evicted = all.length > LEAGUE_HISTORY_LIMIT ? all.shift() : undefined;
  const totalPlayed = ordinal + 1;
  const next: AthleteState = {
    ...state, ...addCareerXp(state.careerLevel, state.careerXp, state.unspentAxisPoints, xp),
    economy, tacticalFixture: undefined, partnerChemistry: chemistry,
    perkMastery: settleTechniqueMastery(state, match.events),
    skills: addSkillXp(state.skills, skillXp),
    story:recordPairProgress(state.story,partnerId,'match',won),
    readiness: applyReadinessDelta(state.readiness, { energy: -18, nutrition: -12, fatigue: Math.max(8, 14 + (racket?.fatiguePerMatchMod ?? 0) + tuneMods.fatigueMod), morale: won ? 6 : -2 }),
    reputation: state.reputation + (won ? 2 : 1),
    league: { rating: state.league.rating + ratingDelta, totalPlayed, totalWins: state.league.totalWins + Number(won),
      historyStartRating: state.league.historyStartRating + (evicted?.ratingDelta ?? 0),
      seasonTrainingBaseline: totalPlayed % LOCAL_FIXTURES.length === 0 ? state.story.completedTrainingSessions : state.league.seasonTrainingBaseline,
      results: all },
  };
  const settled=settleSeasonContract(next);
  let final=settled.state;
  if(settled.reward){
    receipt={...receipt,contractReward:settled.reward};
    final={...final,league:{...final.league,results:[...final.league.results.slice(0,-1),receipt]}};
  }
  return { state: { ...final, discovery: syncDiscoveryState(final) }, receipt };
}

/** Persisted results are bounded, sequential, and must have coherent point logs. */
export function isLeagueProgress(value: unknown): value is LeagueProgress {
  if (!value || typeof value !== 'object') return false;
  const league = value as LeagueProgress;
  if (!Number.isSafeInteger(league.rating) || league.rating < 0 || !Number.isSafeInteger(league.totalPlayed) || league.totalPlayed < 0
      || !Number.isSafeInteger(league.totalWins) || league.totalWins < 0 || league.totalWins > league.totalPlayed
      || !Number.isSafeInteger(league.historyStartRating) || league.historyStartRating < 0
      || !Number.isSafeInteger(league.seasonTrainingBaseline) || league.seasonTrainingBaseline < 0
      || !Array.isArray(league.results) || league.results.length !== Math.min(league.totalPlayed, LEAGUE_HISTORY_LIMIT)) return false;
  if (league.totalPlayed <= LEAGUE_HISTORY_LIMIT && league.historyStartRating !== 100) return false;
  let rating = league.historyStartRating;
  let recentWins = 0;
  for (let i = 0; i < league.results.length; i++) {
    const r: CareerMatchReceipt | undefined = league.results[i];
    const ordinal = league.totalPlayed - league.results.length + i;
    const f = LOCAL_FIXTURES[ordinal % LOCAL_FIXTURES.length]!;
    if (!r || r.ordinal !== ordinal || r.fixtureId !== f.id || !Number.isFinite(r.settledAtMs) || !r.match) return false;
    if (r.competitionTier !== undefined) {
      if (!['local', 'regional', 'champion'].includes(r.competitionTier)) return false;
      const special = tierOpponent(r.competitionTier, ordinal % 3);
      if (r.competitionName !== (special?.name ?? f.name) || r.match.opponentName !== (special?.rival ?? f.rival)) return false;
    }
    if(r.contractReward!==undefined){
      if(!validContractResult(r.contractReward,ordinal))return false;
      if(r.contractReward.id==='performance'&&i>=2){
        const wins=league.results.slice(i-2,i+1).filter(x=>x.match?.winner==='player_pair').length;
        if((wins>=2)!==(r.contractReward.cashCents>0))return false;
      }
    }
    const m = r.match;
    if(!validRecordedMatch(m)||!validMatchSkillXp(r.skillXp,m.events))return false;
    const won = m.winner === 'player_pair';
    recentWins += Number(won);
    const schedule = payoutSchedule(r.payoutVersion);
    if (!schedule) return false;
    const tier = r.competitionTier ?? 'local';
    const expectedCash = leagueMatchPayoutCents(schedule, f.id, ordinal, tier, won);
    const expectedXp = leagueMatchXp(schedule, tier, won);
    if (r.cashCents !== expectedCash || r.xp !== expectedXp
        || r.ratingDelta !== (won ? 18 : -Math.min(8, rating))) return false;
    rating += r.ratingDelta;
  }
  return rating === league.rating && recentWins <= league.totalWins && league.totalWins - recentWins <= league.totalPlayed - league.results.length;
}

/** Convert genuine V2 receipts without resimulating, rewarding, or changing their point logs. */
export function migrateV2League(raw: unknown, completedTrainingSessions: number): LeagueProgress | null {
  if (!raw || typeof raw !== 'object') return null;
  const old = raw as { rating: number; results: Omit<CareerMatchReceipt, 'ordinal'>[] };
  if (!Array.isArray(old.results) || old.results.length > LOCAL_FIXTURES.length || !old.results.every(r => r && r.match)) return null;
  const next: LeagueProgress = { ...createLeagueProgress(), rating: old.rating, totalPlayed: old.results.length,
    totalWins: old.results.filter(r => r.match.winner === 'player_pair').length,
    seasonTrainingBaseline: old.results.length === LOCAL_FIXTURES.length ? completedTrainingSessions : 0,
    results: old.results.map((r, ordinal) => ({ ...r, ordinal })) };
  return isLeagueProgress(next) ? next : null;
}
