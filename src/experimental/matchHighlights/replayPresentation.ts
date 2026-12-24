import type { CourtVenueSpec } from '../integratedMatch/venueAtmosphere';
import type { SportingSetup } from '../livePractice/sportingSetup';
import { ordinaryCourtVenue } from '../livePractice/ordinaryCourtVenue';
import { titleFinalCourtVenue } from '../livePractice/titleFinalCourt';
import { rankedCourtPresentation } from '../livePractice/rankedCourtPresentation';
import { careerReputationFlag } from '../careerReputation/flag';

/** Match the established local Court Hall pilot; do not enable it in ordinary or historical profiles. */
export function replayHallEnabled(path:string,host:string,q:URLSearchParams):boolean {
  const choice=q.getAll('courtHall1');
  return path==='/playtest' && ['127.0.0.1','localhost','[::1]'].includes(host) &&
    careerReputationFlag(q)==='on' && (choice.length===0 || (choice.length===1 && choice[0]==='1'));
}

/** Only the verified preparation determines the club. A historical unknown
 * or malformed ranked mark must not fall through to a plausible current club. */
export function recordedCourtVenue(enabled:boolean,setup:SportingSetup|undefined):CourtVenueSpec|undefined {
  if(!enabled || !setup || setup.unifiedAlphaV1!==1 ||
    !Number.isInteger(setup.frontierIndex) || setup.frontierIndex<0 || setup.frontierIndex>3 || setup.bo3Leg)return;
  if(['rankedEventV1','rankedCupEventV1','worldCourtV1'].some(k=>Object.hasOwn(setup,k))) {
    const ranked=rankedCourtPresentation(true,setup,true);
    return ranked?.venue;
  }
  return ordinaryCourtVenue(true,setup)??titleFinalCourtVenue(true,setup);
}

/** Reuse the player's local preference only on a recorded ordinary court.
 * It is not a property of the recording and cannot change verified input. */
export function replayCourtContrast(pref:boolean, setup:SportingSetup):boolean {
  return pref && setup.unifiedAlphaV1===1 && !['rankedEventV1','rankedCupEventV1','worldCourtV1']
    .some(k=>Object.hasOwn(setup,k)) && Boolean(ordinaryCourtVenue(true,setup));
}
