import type { AthleteState } from '../types';
import { PARTNERS_CATALOG } from '../../content/catalogs/gameCatalog';
import { needsSeasonPreparation } from '../match/localLeague';
export function coachAdvice(state: AthleteState): { text: string; action: string; label: string } {
  if (state.readiness.energy < 40 || state.readiness.fatigue > 55) return { text: 'Your timing suffers when tired. Recover before chasing the next win.', action: 'rest_bed_recovery', label: 'Rest' };
  if (state.readiness.nutrition < 40) return { text: 'Fuel comes before another hard session.', action: 'eat_pantry_bowl', label: 'Eat at home' };
  if (needsSeasonPreparation(state)) return { text: 'A new season is ahead. Use a drill to prepare, then return to the court.', action: 'train_wall_drills', label: 'Train technique' };
  const last = state.league.results.at(-1);
  if (last) {
    const errors = last.match.events.filter(e => e.winningPair === 'opponent_pair' && e.shotType === 'unforced_error').length;
    if (errors >= 4) return { text: 'Your last set included ' + errors + ' unforced errors. Try a control drill or arrive fresher.', action: 'train_wall_drills', label: 'Train technique' };
    if (last.match.events.some(e => e.coordination?.kind === 'side_gap')) return { text: 'Your pair left gaps in the last set. Practice coverage together.', action: 'train_partner_session', label: 'Partner drills' };
  }
  return { text: 'Build a reliable shot, then experiment with a different game plan. No single style wins every matchup.', action: 'train_wall_drills', label: 'Train technique' };
}
export function relationshipLabel(state: AthleteState, partnerId: string): string {
  const chemistry = state.partnerChemistry[partnerId] ?? PARTNERS_CATALOG[partnerId]?.baseChemistry ?? 0;
  return chemistry >= 80 ? 'Trusted teammate' : chemistry >= 60 ? 'Growing partnership' : 'Getting acquainted';
}
