import { careerPartnerEligible } from '../v10d/career';
import { dealsOpen } from '../careerWorld/life';
import type { IncState } from '../incrementalV02/state';
import type { DeltaState } from '../w19/deltaEngine';

/** A first-club champion has these existing optional opportunities. No new
 * entitlement, history or award is stored; the saved trial/deal remains authoritative. */
export function firstChampionDoors(state: DeltaState, inc: IncState | undefined) {
  if (!inc?.world || state.cleared !== 1 || state.draft || state.tour?.active) return { sofia: false, sponsor: false };
  const deals = inc.world.deals;
  return {
    sofia: !state.trialPartner && state.athlete.selectedPartnerId !== 'partner_sofia' &&
      !(state.athlete.story.pairHistory?.partner_sofia?.played) && careerPartnerEligible(state, 'partner_sofia'),
    sponsor: dealsOpen(state) && !deals?.now && (deals?.round ?? 0) === 0,
  };
}
