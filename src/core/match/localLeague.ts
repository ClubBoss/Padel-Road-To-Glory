import { EQUIPMENT_CATALOG, PARTNERS_CATALOG } from '../../content/catalogs/gameCatalog';
import { syncDiscoveryState } from '../discovery/discovery';
import { creditCash } from '../economy/ledger';
import { addCareerXp } from '../engine';
import { applyReadinessDelta } from '../needs/needs';
import type { AthleteState, PrimaryAxes } from '../types';
import type { MatchPlan } from './rallyTrace';
import { simulatePracticeMatch, type PracticeMatch } from './practiceMatch';

export const LOCAL_FIXTURES = [
  { id: 'court_opening', name: 'Neighborhood Open', rival: 'Mia & Leo', axes: { power: 5, agility: 5, control: 5 }, prizeCents: 1800 },
  { id: 'glass_challenge', name: 'Glass Challenge', rival: 'Nora & Sam', axes: { power: 4, agility: 8, control: 6 }, prizeCents: 2400 },
  { id: 'club_final', name: 'Club Showcase', rival: 'Inez & Dani', axes: { power: 8, agility: 5, control: 7 }, prizeCents: 3200 },
] as const;
export type FixtureId = typeof LOCAL_FIXTURES[number]['id'];
export interface CareerMatchReceipt {
  readonly fixtureId: FixtureId;
  readonly settledAtMs: number;
  readonly match: PracticeMatch;
  readonly cashCents: number;
  readonly xp: number;
  readonly ratingDelta: number;
}
export interface LeagueProgress {
  readonly rating: number;
  readonly results: readonly CareerMatchReceipt[];
}

export function createLeagueProgress(): LeagueProgress {
  return { rating: 100, results: [] };
}
export function nextLocalFixture(state: AthleteState) {
  return LOCAL_FIXTURES[state.league.results.length];
}
export function canPlayLocalFixture(state: AthleteState, fixtureId: FixtureId): string | undefined {
  if (!state.careerStarted) return 'Start your career first.';
  if (nextLocalFixture(state)?.id !== fixtureId) return 'This fixture is already played or not available yet.';
  if (state.activeActivity) return 'Finish your current activity before competing.';
  if (state.readiness.energy < 25 || state.readiness.nutrition < 20 || state.readiness.fatigue > 70) {
    return 'Recover or eat before competing.';
  }
  return undefined;
}

/** Simulate once and atomically return the entire settled state; callers must persist before revealing. */
export function playLocalFixture(state: AthleteState, fixtureId: FixtureId, nowMs: number, plan: MatchPlan = 'balanced'): {
  state: AthleteState; receipt?: CareerMatchReceipt; error?: string;
} {
  const error = canPlayLocalFixture(state, fixtureId);
  if (error) return { state, error };
  const fixture = nextLocalFixture(state)!;
  const match = simulatePracticeMatch(state, state.createdAtMs + ':local-league:' + fixture.id, {
    name: fixture.rival, axes: fixture.axes as PrimaryAxes,
  }, plan);
  const won = match.winner === 'player_pair';
  const cashCents = won ? fixture.prizeCents : 0;
  const xp = won ? 36 : 20;
  const ratingDelta = won ? 18 : -Math.min(8, state.league.rating);
  const receipt: CareerMatchReceipt = { fixtureId, settledAtMs: nowMs, match, cashCents, xp, ratingDelta };
  const economy = creditCash(state.economy, cashCents, 'local_fixture:' + fixture.id).ledger;
  const partner = PARTNERS_CATALOG[state.selectedPartnerId];
  const chemistry = partner ? { ...state.partnerChemistry, [partner.id]: Math.min(100, (state.partnerChemistry[partner.id] ?? partner.baseChemistry) + 3) } : state.partnerChemistry;
  const racket = EQUIPMENT_CATALOG[state.equippedItems.racket]?.racketSpecs;
  const next: AthleteState = {
    ...state, ...addCareerXp(state.careerLevel, state.careerXp, state.unspentAxisPoints, xp),
    economy, partnerChemistry: chemistry,
    readiness: applyReadinessDelta(state.readiness, { energy: -18, nutrition: -12, fatigue: Math.max(8, 14 + (racket?.fatiguePerMatchMod ?? 0)), morale: won ? 6 : -2 }),
    reputation: state.reputation + (won ? 2 : 1),
    league: { rating: state.league.rating + ratingDelta, results: [...state.league.results, receipt] },
  };
  return { state: { ...next, discovery: syncDiscoveryState(next) }, receipt };
}

/** Persisted results are bounded, sequential, and must have coherent point logs. */
export function isLeagueProgress(value: unknown): value is LeagueProgress {
  if (!value || typeof value !== 'object') return false;
  const league = value as LeagueProgress;
  if (!Number.isInteger(league.rating) || league.rating < 0 || !Array.isArray(league.results) || league.results.length > LOCAL_FIXTURES.length) return false;
  let rating = 100;
  for (let i = 0; i < league.results.length; i++) {
    const r: CareerMatchReceipt | undefined = league.results[i];
    const f = LOCAL_FIXTURES[i]!;
    if (!r || r.fixtureId !== f.id || !Number.isFinite(r.settledAtMs) || !r.match) return false;
    const m = r.match;
    if (typeof m.seed !== 'string' || typeof m.playerName !== 'string' || typeof m.partnerName !== 'string'
        || typeof m.opponentName !== 'string' || !['left', 'right'].includes(m.playerSide)
        || !['player_pair', 'opponent_pair'].includes(m.winner)
        || !Array.isArray(m.events) || m.events.length === 0 || m.events.length >= 2000 || !m.finalScore) return false;
    if (!m.events.every((e: PracticeMatch['events'][number], j: number) => e && e.eventIndex === j && e.pointNumber === j + 1 && e.scoreAfter
        && typeof e.commentary === 'string' && typeof e.shotType === 'string'
        && ['player_pair', 'opponent_pair'].includes(e.winningPair))) return false;
    const last = m.events[m.events.length - 1]!;
    if (last.winningPair !== m.winner || JSON.stringify(last.scoreAfter) !== JSON.stringify(m.finalScore)) return false;
    const won = m.winner === 'player_pair';
    if (r.cashCents !== (won ? f.prizeCents : 0) || r.xp !== (won ? 36 : 20)
        || r.ratingDelta !== (won ? 18 : -Math.min(8, rating))) return false;
    rating += r.ratingDelta;
  }
  return rating === league.rating;
}
