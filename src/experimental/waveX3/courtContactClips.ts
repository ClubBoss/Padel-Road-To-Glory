import type { PartnerWarmupRole } from '../livePractice/partnerWarmup';
import type { LivePoint } from '../livePractice/liveObjectives';
import type { ReviewPairPose } from '../liveSettlement/record';
import type { PracticeEvent } from '../livePractice/simulation';

type CourtContact = Extract<PracticeEvent, { kind: 'stroke' | 'serve' | 'surface' }>;
export type CourtContactClip = { kind:'glass'|'net'; point:number; steps:readonly CourtContact[]; focus:number; pairAt?: ReadonlyMap<number,ReviewPairPose> };

/** Complement the actor on an actual near-side return, not a serve or a rival shot. */
export function complementaryPracticeRole(step: CourtContact): PartnerWarmupRole | undefined {
  if (step.kind!=='stroke' || step.incoming<=0) return;
  return step.actor==='alex' ? 'cover' : step.actor==='mateo' ? 'return' : undefined;
}

// Select the clips before asking for position samples, never a trajectory.
export function courtContactClips(points: readonly Pick<LivePoint,'events'>[],
  samplePair?: (point:number,ticks:readonly number[]) => ReadonlyMap<number,ReviewPairPose>): CourtContactClip[] {
  let glass: CourtContactClip | undefined;
  let net: CourtContactClip | undefined;
  let rivalNet: CourtContactClip | undefined;
  for (let i=points.length-1; i>=0 && (!glass || !net); i--) {
    const hits = points[i].events.filter((event):event is CourtContact =>
      (event.kind==='stroke' || event.kind==='serve' || event.kind==='surface') &&
      Number.isFinite(event.x) && Number.isFinite(event.z));
    function clip(kind:CourtContactClip['kind'], index:number, start:number) {
      return {kind,point:i+1,steps:hits.slice(start,index+3),focus:index-start};
    }
    for (let j=hits.length-1; j>=0 && (!glass || !net); j--) {
      const event=hits[j];
      if (event.kind!=='stroke') continue;
      if (!net && Math.abs(event.z)<=3.9 && (event.action==='volley_fh' || event.action==='volley_bh')) {
        // Show the player's doubles decision when there is one; otherwise keep the latest rival example.
        if (event.actor==='alex' || event.actor==='mateo') net=clip('net',j,Math.max(0,j-3));
        else if (!rivalNet) rivalNet=clip('net',j,Math.max(0,j-3));
      }
      if (!glass && event.offGlass) {
        // Require the recorded glass contact on this actual incoming shot.
        // A nearby wall hit from an unrelated previous shot is not evidence.
        for (let k=j-1; k>=0; k--) {
          const prior=hits[k];
          if (prior.kind!=='surface') break;
          if (prior.surface==='glass') {
            glass=clip('glass',j,Math.max(0,k-1));
            break;
          }
        }
      }
    }
  }
  const clips = [glass,net ?? rivalNet].filter((clip):clip is CourtContactClip=>clip!==undefined);
  if (!samplePair) return clips;
  const samples = new Map<number,ReadonlyMap<number,ReviewPairPose>>();
  // Both situations can come from the same point. Sample that point only once.
  for (const {point} of clips) if (!samples.has(point)) {
    const ticks = [...new Set(clips.filter(clip=>clip.point===point).flatMap(clip=>clip.steps.map(step=>step.tick)))];
    samples.set(point, samplePair(point-1,ticks));
  }
  return clips.map(clip=>({...clip,pairAt:samples.get(clip.point)}));
}
