import { EQUIPMENT_CATALOG, PARTNERS_CATALOG } from '../../content/catalogs/gameCatalog';
import { syncDiscoveryState } from '../discovery/discovery';
import { creditCash } from '../economy/ledger';
import { addCareerXp } from '../engine';
import { applyReadinessDelta } from '../needs/needs';
import type { AthleteState, PrimaryAxes } from '../types';
import { oppositePair, type MatchPlan } from './rallyTrace';
import { competitionProgress, tierOpponent, type CompetitionTier } from './competitionLadder';
import { settleSeasonContract, validContractResult, type ContractResult } from '../progression/seasonContracts';
import { validShortSet } from './scoreValidation';
import { simulatePracticeMatch, type PracticeMatch } from './practiceMatch';

export const LOCAL_FIXTURES = [
  { id: 'court_opening', name: 'Neighborhood Open', rival: 'Mia & Leo', axes: { power: 5, agility: 5, control: 5 }, prizeCents: 1800 },
  { id: 'glass_challenge', name: 'Glass Challenge', rival: 'Nora & Sam', axes: { power: 4, agility: 8, control: 6 }, prizeCents: 2400 },
  { id: 'club_final', name: 'Club Showcase', rival: 'Inez & Dani', axes: { power: 8, agility: 5, control: 7 }, prizeCents: 3200 },
] as const;
export type FixtureId = typeof LOCAL_FIXTURES[number]['id'];
export interface CareerMatchReceipt {
  readonly fixtureId: FixtureId;
  readonly ordinal: number;
  readonly competitionTier?: CompetitionTier;
  readonly competitionName?: string;
  readonly settledAtMs: number;
  readonly match: PracticeMatch;
  readonly cashCents: number;
  readonly contractReward?: ContractResult;
  readonly xp: number;
  readonly ratingDelta: number;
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
  // Cap each circuit independently: losses must not create runaway difficulty.
  const boost = Math.min(tier.id === 'local' ? 2 : tier.id === 'regional' ? 4 : 6, season - 1);
  return { ...base, name: special?.name ?? base.name, rival: special?.rival ?? base.rival, tier: tier.id,
    axes: { power: base.axes.power + boost + (special?.delta.power ?? 0), agility: base.axes.agility + boost + (special?.delta.agility ?? 0), control: base.axes.control + boost + (special?.delta.control ?? 0) },
    prizeCents: base.prizeCents + Math.min(6, season - 1) * 400, ordinal: state.league.totalPlayed };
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

/** Simulate once and atomically return the entire settled state; callers must persist before revealing. */
export function playLocalFixture(state: AthleteState, fixtureId: FixtureId, nowMs: number, ordinal: number, plan: MatchPlan = 'balanced'): {
  state: AthleteState; receipt?: CareerMatchReceipt; error?: string;
} {
  if (ordinal !== state.league.totalPlayed) return { state, error: 'This match attempt is no longer current.' };
  const error = canPlayLocalFixture(state, fixtureId);
  if (error) return { state, error };
  const fixture = nextLocalFixture(state)!;
  const match = simulatePracticeMatch(state, state.createdAtMs + ':local-league:' + ordinal + ':' + fixture.id, {
    name: fixture.rival, axes: fixture.axes as PrimaryAxes,
  }, plan);
  const won = match.winner === 'player_pair';
  const cashCents = won ? fixture.prizeCents : 0;
  const xp = won ? 36 : 20;
  const ratingDelta = won ? 18 : -Math.min(8, state.league.rating);
  let receipt: CareerMatchReceipt = { fixtureId, ordinal, competitionTier: fixture.tier, competitionName: fixture.name, settledAtMs: nowMs, match, cashCents, xp, ratingDelta };
  const economy = creditCash(state.economy, cashCents, 'local_fixture:' + ordinal + ':' + fixture.id).ledger;
  const partner = PARTNERS_CATALOG[state.selectedPartnerId];
  const chemistry = partner ? { ...state.partnerChemistry, [partner.id]: Math.min(100, (state.partnerChemistry[partner.id] ?? partner.baseChemistry) + 3) } : state.partnerChemistry;
  const racket = EQUIPMENT_CATALOG[state.equippedItems.racket]?.racketSpecs;
  const all = [...state.league.results, receipt];
  const evicted = all.length > LEAGUE_HISTORY_LIMIT ? all.shift() : undefined;
  const totalPlayed = ordinal + 1;
  const next: AthleteState = {
    ...state, ...addCareerXp(state.careerLevel, state.careerXp, state.unspentAxisPoints, xp),
    economy, partnerChemistry: chemistry,
    readiness: applyReadinessDelta(state.readiness, { energy: -18, nutrition: -12, fatigue: Math.max(8, 14 + (racket?.fatiguePerMatchMod ?? 0)), morale: won ? 6 : -2 }),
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
    if (typeof m.seed !== 'string' || typeof m.playerName !== 'string' || typeof m.partnerName !== 'string'
        || typeof m.opponentName !== 'string' || !['left', 'right'].includes(m.playerSide)
        || !['player_pair', 'opponent_pair'].includes(m.winner)
        || !Array.isArray(m.events) || m.events.length === 0 || m.events.length >= 2000 || !m.finalScore) return false;
    if (!m.events.every((e: PracticeMatch['events'][number], j: number) => e && e.eventIndex === j && e.pointNumber === j + 1 && e.scoreAfter
        && typeof e.commentary === 'string' && typeof e.shotType === 'string'
        && ['player_pair', 'opponent_pair'].includes(e.winningPair))) return false;
    if (m.plan !== undefined && !['balanced', 'net_pressure', 'patient_defense'].includes(m.plan)) return false;
    for (const event of m.events) {
      if (!event.rally) continue; // Legacy V2 results remain replayable.
      const trace = event.rally;
      if (!Array.isArray(trace.strokes) || trace.strokes.length !== event.rallyLength || trace.strokes.length < 1 || trace.strokes.length > 12 || !['winner', 'error'].includes(trace.finish)) return false;
      for (let j = 0; j < trace.strokes.length; j++) {
        const stroke = trace.strokes[j]!;
        const zones = ['left_back', 'right_back', 'left_net', 'right_net'];
        if (!stroke || !zones.includes(stroke.from) || !zones.includes(stroke.to) || !['player_pair', 'opponent_pair'].includes(stroke.pair) || !['serve', 'return', 'lob', 'bandeja', 'vibora', 'volley', 'chiquita', 'smash', 'glass_return'].includes(stroke.shot)) return false;
        if (j === 0 ? stroke.shot !== 'serve' : (stroke.pair === trace.strokes[j - 1]!.pair || stroke.from !== trace.strokes[j - 1]!.to)) return false;
      }
      const final = trace.strokes[trace.strokes.length - 1]!;
      if (trace.finish === 'error' ? (event.shotType !== 'unforced_error' || final.pair !== oppositePair(event.winningPair)) : (final.pair !== event.winningPair || final.shot !== event.shotType)) return false;
    }
    if (!validShortSet(m.events)) return false;
    const last = m.events[m.events.length - 1]!;
    if (last.winningPair !== m.winner || JSON.stringify(last.scoreAfter) !== JSON.stringify(m.finalScore)) return false;
    const won = m.winner === 'player_pair';
    recentWins += Number(won);
    const prize = f.prizeCents + Math.min(6, Math.floor(ordinal / LOCAL_FIXTURES.length)) * 400;
    if (r.cashCents !== (won ? prize : 0) || r.xp !== (won ? 36 : 20)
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
