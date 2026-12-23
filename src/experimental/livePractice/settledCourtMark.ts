import type { Surface } from './ball';
import { CLOSURE_TICKS, type PracticeEvent, type PracticePoint } from './simulation';

export interface SettledCourtMark {
  readonly x:number;
  readonly y:number;
  readonly z:number;
  readonly surface:Surface;
  readonly outcome:'fault'|'winner';
  readonly age:number;
}

/** Authoritative surface where a point ended, not the subsequently animated dead ball.
 * A first invalid serve is shown as a fault, never as a won point. Live rebounds,
 * unscored observations, ambiguous terminal receipts and earlier surfaces cannot qualify.
 */
export function settledCourtMark(point:Pick<PracticePoint,'tick'|'events'>):SettledCourtMark|undefined {
  const end=point.events.at(-1);
  if(end?.kind!=='point'||!end.terminal)return;
  const age=point.tick-end.tick;
  if(age<0||age>CLOSURE_TICKS)return;
  let impact:Extract<PracticeEvent,{kind:'surface'}>|undefined;
  for(let i=point.events.length-2;i>=0;i--){
    const event=point.events[i]!;
    if(event.tick!==end.tick)break;
    if(event.kind!=='surface')continue;
    impact=event;
    if(end.reason!=='service_fault')break;
  }
  if(!impact||![impact.x,impact.y,impact.z].every(Number.isFinite))return;
  const {reason,terminal,winner}=end;
  const same=impact.team===terminal.team;
  const winning=winner===terminal.team;
  // Map each terminal reason to the actual physical surface. A direct wall is
  // the receiving enclosure before a bounce; the hitter's glass may be legal.
  const valid=reason==='direct_wall' ? !winning&&!same&&(impact.surface==='glass'||impact.surface==='mesh')
    : reason==='own_mesh' ? !winning&&same&&impact.surface==='mesh'
    : reason==='own_floor' ? !winning&&same&&impact.surface==='floor'
    : reason==='second_bounce' ? winning&&impact.surface==='floor'
    : reason==='net' ? impact.surface==='net'
    : reason==='out' ? impact.surface==='out'
    : reason==='service_fault' ? !winning&&terminal.kind==='service_fault'
    : false;
  if(!valid)return;
  return {x:impact.x,y:impact.y,z:impact.z,surface:impact.surface,outcome:winning?'winner':'fault',age};
}
