import type { CourtVenueSpec } from '../integratedMatch/venueAtmosphere';
import { admittedClubOrdinaryPair } from '../road8/clubRevisit';
import type { SportingSetup } from './sportingSetup';
import { isWholeCourt } from './wholeCourt';

/** The authentic ordinary Clubhouse court enables the per-frame presentation; so does every match on the
 * whole court (title finals, Arena cups, National and World sets), which is played with the same hands and must show the same cues. */
export function ordinaryCourtVenue(enabled: boolean, setup: SportingSetup | undefined): CourtVenueSpec | undefined {
  if (!enabled || !setup || setup.bo3Leg) return;
  if (!isWholeCourt(setup) && (setup.champion || !admittedClubOrdinaryPair(setup))) return;
  return {frontierIndex:setup.groundV1??setup.clubRevisitV1?.club??setup.frontierIndex};
}
