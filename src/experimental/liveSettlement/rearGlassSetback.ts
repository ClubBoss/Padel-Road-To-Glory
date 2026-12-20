import type { LivePoint } from '../livePractice/liveObjectives';

/** One conservative observation from real replay events; never a reason for losing a set. */
export function sawLostRearGlassReturn(points: readonly LivePoint[]) {
  return points.some(({result,events})=>{
    if (result.winner !== 'far' || result.reason !== 'second_bounce') return false;
    let nearFloor = false, ownRear = false;
    for (const event of events) {
      if (event.kind === 'stroke' || event.kind === 'serve') {
        nearFloor = false;
        ownRear = false;
      } else if (event.kind === 'surface') {
        if (event.surface === 'floor' && event.team === 'near') nearFloor = true;
        if (nearFloor && event.surface === 'glass' && event.team === 'near' && event.wall === 'rear_near') ownRear = true;
      } else if (event.kind === 'point') {
        return ownRear && event.reason === 'second_bounce' && event.winner === 'far';
      }
    }
    return false;
  });
}

/** Actual incoming-ball recovery by the player's athlete, not a score inference. */
export function sawAthleteGlassReturn(points: readonly Pick<LivePoint,'events'>[]) {
  return points.some(({events})=>events.some(event=>event.kind==='stroke' &&
    event.actor==='alex' && event.incoming>0 && event.offGlass &&
    (event.action==='glass_recover_fh' || event.action==='glass_recover_bh')));
}
