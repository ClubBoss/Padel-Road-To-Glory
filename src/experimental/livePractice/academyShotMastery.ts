import type {RehearsalContact} from './practiceRehearsal';
import {DEFAULT_SEED,RACKET_COORDINATION_V1,type PracticeEvent,type PracticePoint} from './simulation';

export type AcademyShotDrill='lob'|'smash';
export function academyShotFeed(drill:AcademyShotDrill){return drill==='lob'?'reach' as const:'prep_attack' as const;}
const gesture=(drill:AcademyShotDrill)=>drill==='lob'?'finesse':'pressure';

/** First actual contact only, not the input preview or a later rally stroke. */
export function academyShotContact(drill:AcademyShotDrill,events:readonly PracticeEvent[]):RehearsalContact {
  const s=events.find(e=>e.kind==='stroke');
  if(s?.kind!=='stroke'||s.actor!=='alex')return 'no-contact';
  if(s.action!==drill||s.offGlass)return 'missed';
  return s.requested===gesture(drill)&&s.resolved===s.requested?'aimed':'contact';
}
/** Standard disposable feed, exact intended shot and legal far-side landing or
 * opponent reply, not the eventual point winner. Never awards career progress. */
export function advanceAcademyShot(drill:AcademyShotDrill,previous:0|1,point:Pick<PracticePoint,'scenario'|'seed'|'receiver'|'serve'|'racketVersion'|'events'|'result'>):0|1 {
  if(previous||point.scenario!==academyShotFeed(drill)||point.seed!==DEFAULT_SEED||point.receiver!=='near'||point.serve||
    point.racketVersion!==RACKET_COORDINATION_V1||!point.result||point.events.at(-1)?.kind!=='point'||
    academyShotContact(drill,point.events)!=='aimed')return previous;
  const first=point.events.findIndex(e=>e.kind==='stroke'),s=point.events[first];
  if(s?.kind!=='stroke')return 0;
  const bounced=point.events.slice(0,first).some(e=>e.kind==='surface'&&e.team==='near'&&e.surface==='floor');
  if(drill==='lob'?(!bounced||s.y>1.65):(bounced||s.y<2))return 0;
  for(const e of point.events.slice(first+1)){
    if(e.kind==='point')return 0;
    if(e.kind==='stroke')return (e.actor==='mia'||e.actor==='leo')&&e.z<0?1:0;
    if(e.kind==='surface'&&e.surface==='floor')return e.team==='far'?1:0;
  }
  return 0;
}
