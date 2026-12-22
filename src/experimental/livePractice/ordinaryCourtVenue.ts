import type { CourtVenueSpec } from '../integratedMatch/venueAtmosphere';
import { admittedClubOrdinaryPair } from '../road8/clubRevisit';
import type { SportingSetup } from './sportingSetup';

/** Only the authentic ordinary Clubhouse court enables the new per-frame presentation. */
export function ordinaryCourtVenue(enabled: boolean, setup: SportingSetup | undefined): CourtVenueSpec | undefined {
  if (!enabled || !setup || setup.champion || setup.bo3Leg ||
      !admittedClubOrdinaryPair(setup)) return;
  return {frontierIndex:setup.clubRevisitV1?.club??setup.frontierIndex};
}
