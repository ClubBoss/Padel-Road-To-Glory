/**
 * W18.1 ISOLATED EXPERIMENTAL PROTOTYPE — VARIANT GAMMA
 * Minimal Hybrid: Canonical Sporting Contracts + Optional Bounded Exhibition Pack.
 *
 * Keeps the complete W18 Hybrid B+D league/cup/contract/sponsorship structure intact,
 * and adds a strictly bounded optional Exhibition Pack (max 3 quick sporting sets per
 * season at current tier, paying 65% of tier ordinary purse) for players who want a
 * short, relaxing burst of sporting reinvestment without automatic league progression.
 *
 * STRICT ISOLATION: Never reads or writes canonical localStorage/IndexedDB or gameStore.
 */

import { ECONOMY, leagueMatchPayoutCents, leagueMatchXp } from '../../content/catalogs/economyConfig';
import { PARTNERS_CATALOG } from '../../content/catalogs/gameCatalog';
import { creditCash } from '../../core/economy/ledger';
import { addCareerXp, addSkillXp } from '../../core/engine';
import { competitionProgress } from '../../core/match/competitionLadder';
import { leagueSeason, nextLocalFixture } from '../../core/match/localLeague';
import { matchSkillExperience } from '../../core/match/matchExperience';
import { simulatePracticeMatch, type PracticeMatch } from '../../core/match/practiceMatch';
import type { MatchPlan } from '../../core/match/rallyTrace';
import type { AthleteState, PrimaryAxes } from '../../core/types';
import { recordPairProgress } from '../../core/world/pairHistory';

export const MAX_EXHIBITIONS_PER_SEASON = 3;
export const EXHIBITION_PURSE_SHARE = 0.65;

export interface ExhibitionReceipt {
  readonly id: number;
  readonly season: number;
  readonly rivalName: string;
  readonly won: boolean;
  readonly scoreLine: string;
  readonly cashCents: number;
  readonly xp: number;
  readonly match: PracticeMatch;
}

export interface MinimalHybridState {
  readonly athlete: AthleteState;
  readonly exhibitionsPlayedSeason: number;
  readonly exhibitionSeasonNumber: number;
  readonly exhibitionSeq: number;
  readonly lastExhibitions: readonly ExhibitionReceipt[];
}

export function createMinimalHybridState(athlete: AthleteState): MinimalHybridState {
  return {
    athlete: { ...athlete, careerStarted: true },
    exhibitionsPlayedSeason: 0,
    exhibitionSeasonNumber: leagueSeason(athlete),
    exhibitionSeq: 0,
    lastExhibitions: [],
  };
}

export function remainingExhibitions(state: MinimalHybridState): number {
  const curSeason = leagueSeason(state.athlete);
  const used = state.exhibitionSeasonNumber === curSeason ? state.exhibitionsPlayedSeason : 0;
  return Math.max(0, MAX_EXHIBITIONS_PER_SEASON - used);
}

/**
 * Plays ONE bounded optional exhibition encounter at the athlete's current competition tier.
 * Strictly capped at 3 per season; never advances league standings, cup draws, or season boundaries.
 */
export function playBoundedExhibition(
  h: MinimalHybridState,
  plan: MatchPlan = 'balanced',
): { state: MinimalHybridState; receipt?: ExhibitionReceipt; error?: string } {
  const left = remainingExhibitions(h);
  if (left <= 0) {
    return { state: h, error: 'All 3 bounded exhibitions used this season. Play your league fixture to advance!' };
  }
  const curSeason = leagueSeason(h.athlete);
  const tier = competitionProgress(h.athlete).tier.id;
  const fixture = nextLocalFixture(h.athlete);
  // Exhibition uses an accessible peer pair at current tier (-1 axis below headline rival)
  const peerAxes: PrimaryAxes = {
    power: Math.max(4, fixture.axes.power - 1),
    agility: Math.max(4, fixture.axes.agility - 1),
    control: Math.max(4, fixture.axes.control - 1),
  };
  const seq = h.exhibitionSeq + 1;
  const rivalName = tier === 'champion' ? 'Arena Sparring Pair' : tier === 'regional' ? 'Regional Club Pair' : 'Neighborhood Sparring Pair';
  const seed = `${h.athlete.createdAtMs}:w181-gamma:exh:${curSeason}:${seq}`;
  const match = simulatePracticeMatch(h.athlete, seed, { name: rivalName, axes: peerAxes }, plan);
  const won = match.winner === 'player_pair';
  const basePurse = leagueMatchPayoutCents(ECONOMY, 'court_opening', h.athlete.league.totalPlayed, tier, won);
  const cashCents = Math.max(300, Math.round((basePurse * EXHIBITION_PURSE_SHARE) / 100) * 100);
  const xp = Math.round(leagueMatchXp(ECONOMY, tier, won) * EXHIBITION_PURSE_SHARE);

  const ledgerRes = creditCash(h.athlete.economy, cashCents, `w181_gamma_exh:${curSeason}:${seq}`);
  const partnerId = h.athlete.selectedPartnerId;
  const partner = PARTNERS_CATALOG[partnerId];
  const nextChem = partner
    ? {
        ...h.athlete.partnerChemistry,
        [partner.id]: Math.min(100, (h.athlete.partnerChemistry[partner.id] ?? partner.baseChemistry) + 2),
      }
    : h.athlete.partnerChemistry;

  const updatedAthlete: AthleteState = {
    ...h.athlete,
    ...addCareerXp(h.athlete.careerLevel, h.athlete.careerXp, h.athlete.unspentAxisPoints, xp),
    economy: ledgerRes.ledger,
    partnerChemistry: nextChem,
    skills: addSkillXp(h.athlete.skills, matchSkillExperience(match.events)),
    story: recordPairProgress(h.athlete.story, partnerId, 'match', won),
  };

  const receipt: ExhibitionReceipt = {
    id: seq,
    season: curSeason,
    rivalName,
    won,
    scoreLine: `${match.finalScore.gamesPlayer}-${match.finalScore.gamesOpponent}`,
    cashCents,
    xp,
    match,
  };

  const usedThisSeason = h.exhibitionSeasonNumber === curSeason ? h.exhibitionsPlayedSeason + 1 : 1;

  return {
    state: {
      athlete: updatedAthlete,
      exhibitionSeasonNumber: curSeason,
      exhibitionsPlayedSeason: usedThisSeason,
      exhibitionSeq: seq,
      lastExhibitions: [receipt, ...h.lastExhibitions].slice(0, 8),
    },
    receipt,
  };
}
