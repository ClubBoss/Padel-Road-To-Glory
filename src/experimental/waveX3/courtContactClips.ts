import { appliedNetRush, appliedSoftAngle } from '../livePractice/clubhouseLiveCue';
import type { PartnerWarmupRole } from '../livePractice/partnerWarmup';
import type { LivePoint } from '../livePractice/liveObjectives';
import type { ReviewPairPose } from '../liveSettlement/record';
import type { PracticeEvent } from '../livePractice/simulation';

type CourtContact = Extract<PracticeEvent, { kind: 'stroke' | 'serve' | 'surface' }>;
export type CourtContactClip = { kind:'glass'|'net'|'rush'|'angle'; point:number; steps:readonly CourtContact[]; focus:number; pairAt?: ReadonlyMap<number,ReviewPairPose> };

/** Complement the actor on an actual near-side return, not a serve or a rival shot. */
export function complementaryPracticeRole(step: CourtContact): PartnerWarmupRole | undefined {
  if (step.kind!=='stroke' || step.incoming<=0) return;
  return step.actor==='alex' ? 'cover' : step.actor==='mateo' ? 'return' : undefined;
}

function courtEvents(events:readonly PracticeEvent[]): CourtContact[] {
  return events.filter((event):event is CourtContact =>
    (event.kind==='stroke' || event.kind==='serve' || event.kind==='surface') &&
    Number.isFinite(event.x) && Number.isFinite(event.z));
}

/** An executed technique is not itself a playable sequence. Show the exact
 * contact only when its next sporting event is a far bounce or a rival return. */
function earnedTechniqueClips(points:readonly Pick<LivePoint,'events'>[]):CourtContactClip[] {
  const found:Partial<Record<'rush'|'angle',CourtContactClip>>={};
  for (let i=0;i<points.length && (!found.rush || !found.angle);i++) {
    const events=points[i]!.events;
    let pending:{kind:'rush'|'angle';hit:CourtContact}|undefined;
    for (const e of events) {
      if (e.kind!=='stroke' && e.kind!=='serve' && e.kind!=='surface' && e.kind!=='point') continue;
      if (pending && (e.kind==='surface' && e.surface==='floor' && e.team==='far' ||
          e.kind==='stroke' && (e.actor==='mia'||e.actor==='leo'))) {
        const steps=courtEvents(events), contact=steps.indexOf(pending.hit), outcome=steps.indexOf(e);
        if (contact>=0 && outcome===contact+1) {
          const start=Math.max(0,contact-2);
          found[pending.kind]={kind:pending.kind,point:i+1,steps:steps.slice(start,outcome+2),focus:contact-start};
        }
      }
      pending=undefined;
      if (e.kind==='stroke' && e.incoming>0) {
        const kind=appliedNetRush(e)?'rush':appliedSoftAngle(e)?'angle':undefined;
        if (kind && !found[kind]) pending={kind,hit:e};
      }
      if(found.rush && found.angle) break;
    }
  }
  return [found.rush,found.angle].filter((clip):clip is CourtContactClip=>clip!==undefined);
}

// Select the clips before asking for position samples, never a trajectory.
export function courtContactClips(points: readonly Pick<LivePoint,'events'>[],
  samplePair?: (point:number,ticks:readonly number[]) => ReadonlyMap<number,ReviewPairPose>, includeTechniques=false): CourtContactClip[] {
  let glass: CourtContactClip | undefined;
  let net: CourtContactClip | undefined;
  let rivalNet: CourtContactClip | undefined;
  for (let i=points.length-1; i>=0 && (!glass || !net); i--) {
    const hits = courtEvents(points[i]!.events);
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
  if (includeTechniques) clips.push(...earnedTechniqueClips(points));
  if (!samplePair) return clips;
  const samples = new Map<number,ReadonlyMap<number,ReviewPairPose>>();
  // Both situations can come from the same point. Sample that point only once.
  for (const {point} of clips) if (!samples.has(point)) {
    const ticks = [...new Set(clips.filter(clip=>clip.point===point).flatMap(clip=>clip.steps.map(step=>step.tick)))];
    samples.set(point, samplePair(point-1,ticks));
  }
  return clips.map(clip=>({...clip,pairAt:samples.get(clip.point)}));
}
