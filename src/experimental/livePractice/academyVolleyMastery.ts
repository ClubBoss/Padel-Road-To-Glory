import { DEFAULT_SEED, RACKET_COORDINATION_V1, type PracticePoint } from './simulation';

export type VolleyMasteryStar=0|1;
/** A fixed, disposable pressure-volley feed. Award only after the actual first
 * return is played explicitly before its bounce and a legal far landing/reply. */
export function advanceVolleyMastery(previous:VolleyMasteryStar,point:Pick<PracticePoint,'scenario'|'seed'|'receiver'|'serve'|'racketVersion'|'events'|'result'>):VolleyMasteryStar {
  if(previous||point.scenario!=='prep_volley'||point.seed!==DEFAULT_SEED||point.receiver!=='near'||point.serve||
      point.racketVersion!==RACKET_COORDINATION_V1||!point.result||point.events.at(-1)?.kind!=='point')return previous;
  const i=point.events.findIndex(e=>e.kind==='stroke');
  const strike=point.events[i];
  if(i<0||strike?.kind!=='stroke'||strike.actor!=='alex'||strike.offGlass||
      (strike.action!=='volley_fh'&&strike.action!=='volley_bh')||
      strike.requested!=='pressure'||strike.resolved!==strike.requested||
      point.events.slice(0,i).some(e=>e.kind==='surface'&&e.team==='near'&&e.surface==='floor'))return 0;
  for(const e of point.events.slice(i+1)){
    if(e.kind==='point')return 0;
    if(e.kind==='stroke')return (e.actor==='mia'||e.actor==='leo')&&e.z<0?1:0;
    if(e.kind==='surface'&&e.surface==='floor')return e.team==='far'?1:0;
  }
  return 0;
}
