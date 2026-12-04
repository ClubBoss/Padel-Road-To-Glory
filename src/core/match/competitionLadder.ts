import type { AthleteState } from '../types';
export const COMPETITION_TIERS = [
  { id: 'local', name: 'Local league', minSeasons: 0, minWins: 0 },
  { id: 'regional', name: 'Regional circuit', minSeasons: 2, minWins: 3 },
  { id: 'champion', name: 'Champions circuit', minSeasons: 4, minWins: 7 },
] as const;
export type CompetitionTier = typeof COMPETITION_TIERS[number]['id'];
export function competitionProgress(state: AthleteState) {
  const inSeason = state.league.totalPlayed % 3;
  const seasons = Math.floor(state.league.totalPlayed / 3);
  const currentWins = inSeason ? state.league.results.slice(-inSeason).filter(r => r.match.winner === 'player_pair').length : 0;
  const priorWins = state.league.totalWins - currentWins;
  const tierIndex = COMPETITION_TIERS.reduce((best, tier, i) => seasons >= tier.minSeasons && priorWins >= tier.minWins ? i : best, 0);
  return { tier: COMPETITION_TIERS[tierIndex]!, next: COMPETITION_TIERS[tierIndex + 1], seasons, priorWins, currentWins };
}
const REGIONAL = [
  { name: 'Coastal Open', rival: 'Lina & Hugo', delta: { power: 1, agility: 0, control: 1 } },
  { name: 'Regional Glass Cup', rival: 'Mara & Elias', delta: { power: 0, agility: 2, control: 1 } },
  { name: 'Regional Masters', rival: 'Alba & Nico', delta: { power: 2, agility: 0, control: 0 } },
] as const;
const CHAMPION = [
  { name: 'Champions Qualifier', rival: 'Vera & Axel', delta: { power: 1, agility: 1, control: 2 } },
  { name: 'Champions Semifinal', rival: 'Clara & Felix', delta: { power: 1, agility: 2, control: 1 } },
  { name: 'Champions Showcase', rival: 'Iris & Rafael', delta: { power: 2, agility: 1, control: 1 } },
] as const;
export function tierOpponent(tier: CompetitionTier, slot: number) {
  return tier === 'regional' ? REGIONAL[slot] : tier === 'champion' ? CHAMPION[slot] : undefined;
}
