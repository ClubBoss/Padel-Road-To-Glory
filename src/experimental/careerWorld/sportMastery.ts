import type { DeltaState } from '../w19/deltaEngine';
import type { LivePoint } from '../livePractice/liveObjectives';

export const MASTERY_KINDS = ['glass','lob','winner'] as const;
export type MasteryKind = typeof MASTERY_KINDS[number];
export type SportMastery = Readonly<Record<MasteryKind,number> & {
  /** Latest qualifying set, for a factual result receipt, not a reward claim. */
  last: readonly [seq:number, kinds:readonly MasteryKind[]];
}>;
const int=(value:unknown,min:number,max:number)=>typeof value==='number'&&Number.isSafeInteger(value)&&value>=min&&value<=max;
export const sportMasteryEnrolled=(d:DeltaState):boolean=>d.archive?.sportMasteryEnrolledV1===1;
export const masteryTotal=(m:SportMastery):number=>MASTERY_KINDS.reduce((n,k)=>n+m[k],0);

/** Each mark is personal and useful: a legal glass recovery, lob, or own
 * outright winner on a point actually won by our pair. One of each per set.
 * Deliberate defeat or simply playing points confers nothing. The verified
 * event stream, not a visible shot label/guess, is the only input. */
export function markKinds(points:readonly LivePoint[]):readonly MasteryKind[] {
  const marks=new Set<MasteryKind>();
  for(const point of points) {
    if(point.result.winner!=='near')continue;
    for(const event of point.events) {
      if(event.kind==='stroke'&&event.actor==='alex'){
        if(event.offGlass)marks.add('glass');
        if(event.action==='lob')marks.add('lob');
      } else if(event.kind==='point'&&event.terminal?.kind==='winner'&&event.terminal.actor==='alex'&&event.terminal.team==='near')marks.add('winner');
    }
  }
  return MASTERY_KINDS.filter(k=>marks.has(k));
}

/** Pure bounded per-set update; called only inside the verified world
 * settlement path. A replay, empty proof or stale sequence cannot increment. */
export function advanceSportMastery(old:SportMastery|undefined,seq:number,kinds:readonly MasteryKind[]):SportMastery|undefined {
  const fresh=MASTERY_KINDS.filter(k=>kinds.includes(k));
  if(!fresh.length||!int(seq,1,Number.MAX_SAFE_INTEGER/3)||old&&old.last[0]>=seq)return old;
  return {
    glass:(old?.glass??0)+Number(fresh.includes('glass')),
    lob:(old?.lob??0)+Number(fresh.includes('lob')),
    winner:(old?.winner??0)+Number(fresh.includes('winner')),
    last:[seq,fresh],
  };
}
/** A lifetime total persists; only one bounded receipt is kept. Never consume
 * this record as a balance, an admission or any sporting advantage. */
export function validSportMastery(raw:unknown,maxSeq:number):raw is SportMastery {
  if(!raw||typeof raw!=='object'||Array.isArray(raw))return false;
  const m=raw as SportMastery;
  if(Object.keys(m).length!==4||!Array.isArray(m.last)||m.last.length!==2||!int(m.last[0],1,maxSeq))return false;
  const [seq,kinds]=m.last;
  return Array.isArray(kinds)&&kinds.length>0&&kinds.length<=3&&
    MASTERY_KINDS.every(k=>int(m[k],0,seq))&&
    kinds.every((k:MasteryKind)=>MASTERY_KINDS.includes(k)&&m[k]>0)&&
    kinds.join(',')===MASTERY_KINDS.filter(k=>kinds.includes(k)).join(',');
}
