import type { PracticeEvent, Gesture } from '../livePractice/simulation';
import { criticalPointStake, criticalPointLabel, type CriticalStake } from '../livePractice/criticalPointStakes';
import type { liveSetStatus } from '../livePractice/goldenPoint';
import { ordinaryTechniqueName } from '../talentV03/ordinaryTechniqueCopy';
import { firstClipTick } from './clipWindow';

type Opening = ReturnType<typeof liveSetStatus>;
type Contact = Extract<PracticeEvent,{kind:'stroke'}>;
export type CriticalRally = {
  stake: CriticalStake; games:[number,number]; points:[string,string];
  tick:number; serve:boolean; requested:Gesture; resolved:Gesture; technique?:Contact['technique'];
};

/** Read a successful directed contact, not a touch, movement, whiff, predicted hit or Auto technique.
 * Only offer contacts actually visible in the bounded replay. Outcome is deliberately not a selection input. */
export function criticalRally(opening:Opening|undefined, events:readonly PracticeEvent[], end:number):CriticalRally|undefined {
  const stake=criticalPointStake(opening);
  if (!opening || !stake) return;
  const start=firstClipTick(end);
  let best:CriticalRally|undefined;
  for (const e of events) {
    if (e.kind!=='stroke' || e.actor!=='alex' || !e.requested || !e.resolved || e.resolved==='auto' ||
        e.tick<start || e.tick>end) continue;
    const c:CriticalRally={stake, games:opening.games, points:opening.points, tick:e.tick, serve:e.incoming===0,
      requested:e.requested, resolved:e.resolved, ...(e.technique?{technique:e.technique}:{})};
    if (!best || criticalPriority(c)>criticalPriority(best)) best=c;
  }
  return best;
}

export function criticalPriority(c:CriticalRally):number {
  return ({set:30,golden:20,break:10})[c.stake.kind] + (c.technique?2:0) + (c.serve?0:1);
}

function criticalRallyTitle(c:CriticalRally,ru:boolean):string {
  return criticalPointLabel(c.stake,(en,rus)=>ru?rus:en);
}
export function criticalRallyCaption(c:CriticalRally,ru:boolean):string {
  const action=c.technique ? ordinaryTechniqueName(c.technique,ru) : c.serve ? (ru?'Ваша подача':'Your serve') : (ru?'Ваш удар':'Your shot');
  return `${criticalRallyTitle(c,ru)} · ${c.games.join(':')} (${c.points.join(':')}) · ${action}`;
}
