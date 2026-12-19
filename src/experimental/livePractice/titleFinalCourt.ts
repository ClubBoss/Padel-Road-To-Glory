import type { CourtVenueSpec } from '../integratedMatch/venueAtmosphere';
import type { LiveMatchRecord } from '../liveSettlement/record';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { CONVERGENCE_SCALE, type SportingSetup } from './sportingSetup';

/** True only for a lawfully admitted Club Title Final (Frontiers 1–4 champions, never Arena Cups or BO3 legs). */
export function isLawfulClubTitleFinal(setup: SportingSetup | undefined): boolean {
  if (!setup || setup.champion !== true || setup.bo3Leg !== undefined) return false;
  return FRONTIERS[setup.frontierIndex]?.champion.name === setup.rivalName;
}

/** Clubhouse championship court presentation strictly for lawfully admitted Club Title Finals. */
export function titleFinalCourtVenue(enabled: boolean, setup: SportingSetup | undefined): CourtVenueSpec | undefined {
  if (!enabled || !setup || !isLawfulClubTitleFinal(setup)) return;
  return { frontierIndex: setup.frontierIndex };
}

/** True only when a verified Live record matches an actual Club Title Final on the Convergence scale. */
export function canReviewTitleFinalLivePoint(live: LiveMatchRecord | undefined, pointReview: boolean): boolean {
  return Boolean(pointReview && live?.scale === CONVERGENCE_SCALE && isLawfulClubTitleFinal(live.setup));
}
