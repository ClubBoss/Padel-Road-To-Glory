import type { AthleteState } from '../types';
import { competitionProgress } from '../match/competitionLadder';
import { needsSeasonPreparation } from '../match/localLeague';

export function careerMilestones(state: AthleteState) {
  const progress = competitionProgress(state);
  const season = Math.floor(state.league.totalPlayed / 3) + 1;
  const played = state.league.totalPlayed % 3;
  const next = progress.next;
  const promotion = next ? {
    name: next.name, seasons: Math.min(progress.seasons, next.minSeasons),
    seasonsTarget: next.minSeasons, wins: Math.min(progress.priorWins, next.minWins), winsTarget: next.minWins,
  } : null;
  return { season, played, tier: progress.tier.name, wins: state.league.totalWins, rating: state.league.rating,
    preparation: needsSeasonPreparation(state), promotion };
}
