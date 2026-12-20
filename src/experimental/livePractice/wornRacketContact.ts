import type { PracticeEvent } from './simulation';

export type WornRacketContact = {kind:'no-contact'} | {kind:'smash';pace:number} | {kind:'glass';landingError?:number};

/** Report this practice ball, not a predicted gain or a result against the named pair. */
export function wornRacketContact(model:'power'|'control'|undefined,events:readonly PracticeEvent[]):WornRacketContact|undefined {
  if (!model) return;
  const at=events.findIndex(e=>e.kind==='stroke' && e.actor==='alex' && e.incoming>0);
  const hit=events[at];
  if (hit?.kind!=='stroke') return {kind:'no-contact'};
  if (model==='power') {
    return hit.action==='smash' && Number.isFinite(hit.speed)
      ? {kind:'smash',pace:hit.speed} : {kind:'no-contact'};
  }
  if (!hit.offGlass) return {kind:'no-contact'};
  for(let i=at+1;i<events.length;i++) {
    const event=events[i]!;
    if (event.kind==='stroke' || event.kind==='point') break;
    if (event.kind!=='surface') continue;
    if (event.surface==='floor' && event.team==='far' && hit.target) {
      const landingError=Math.hypot(event.x-hit.target.x,event.z-hit.target.z);
      if(Number.isFinite(landingError)) return {kind:'glass',landingError};
    }
    break; // Any other surface means no clean first landing to compare.
  }
  return {kind:'glass'};
}
