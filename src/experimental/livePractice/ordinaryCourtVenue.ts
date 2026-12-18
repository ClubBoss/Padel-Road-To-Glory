import type { CourtVenueSpec } from '../integratedMatch/venueAtmosphere';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import type { SportingSetup } from './sportingSetup';

/** Only the authentic ordinary Clubhouse court enables the new per-frame presentation. */
export function ordinaryCourtVenue(enabled: boolean, setup: SportingSetup | undefined): CourtVenueSpec | undefined {
  if (!enabled || !setup || setup.champion || setup.bo3Leg ||
      !FRONTIERS[setup.frontierIndex]?.ordinaryRivals.some(pair=>pair.name===setup.rivalName)) return;
  return {frontierIndex:setup.frontierIndex};
}
