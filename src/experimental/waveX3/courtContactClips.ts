import { ordinaryAppliedTechnique } from '../talentV03/ordinaryTechniqueContact';
import { isEvidencedTechniqueId, type EvidencedTechniqueId } from '../athleteMastery9/techniqueCourtFeedback';
import type { SportingSetup } from '../livePractice/sportingSetup';
import { appliedNetRush, appliedSoftAngle } from '../livePractice/clubhouseLiveCue';
import type { PartnerWarmupRole } from '../livePractice/partnerWarmup';
import type { LivePoint } from '../livePractice/liveObjectives';
import type { ReviewPairPose } from '../liveSettlement/record';
import type { PracticeEvent } from '../livePractice/simulation';

type CourtContact = Extract<PracticeEvent, { kind: 'stroke' | 'serve' | 'surface' }>;
type TechniqueKind = 'rush'|'angle'|'drive'|'finish'|'counter'|'reset'|'patient';
const techniqueKind: Readonly<Record<EvidencedTechniqueId,TechniqueKind>> = {net_rush:'rush',soft_angle:'angle',flat_drive:'drive',overhead_finish:'finish',glass_counter:'counter',reset_lob:'reset',patient_bandeja:'patient'};
export type CourtContactClip = { kind:'glass'|'net'|TechniqueKind; point:number; steps:readonly CourtContact[]; focus:number; technique?:EvidencedTechniqueId; terminal?:Pick<Extract<PracticeEvent,{kind:'point'}>,'winner'|'reason'>; pairAt?: ReadonlyMap<number,ReviewPairPose> };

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

/** From verified replay only. Versioned techniques must appear on Alex's
 * actual stroke and in the frozen loadout; the legacy cue path is retained
 * for historical records without a versioned loadout. */
export function contactTechnique(event:PracticeEvent,setup?:SportingSetup):{kind:TechniqueKind;id:EvidencedTechniqueId;versioned:boolean}|undefined {
  if(event.kind!=='stroke'||event.actor!=='alex'||!Number.isFinite(event.incoming)||event.incoming<=0)return;
  if(setup?.techniqueLoadoutV1 || event.technique!==undefined) {
    const id=ordinaryAppliedTechnique(event,setup);
    if(isEvidencedTechniqueId(id))return {kind:techniqueKind[id],id,versioned:true};
    return;
  }
  // Legacy cues must not reinterpret a committed manual stroke.
  if(event.requested)return;
  if(appliedNetRush(event))return {kind:'rush',id:'net_rush',versioned:false};
  if(appliedSoftAngle(event))return {kind:'angle',id:'soft_angle',versioned:false};
}

/** Keep actual outgoing contacts up to the rival's reply or immediate terminal
 * event. No interpolated path, and no result attribution from later exchanged shots. */
function earnedTechniqueClips(points:readonly Pick<LivePoint,'events'>[],setup?:SportingSetup):CourtContactClip[] {
  const found:Partial<Record<TechniqueKind,CourtContactClip>>={};
  for (let i=0;i<points.length;i++) {
    const events=points[i]!.events;
    const steps=courtEvents(events);
    for(let j=0;j<events.length;j++) {
      const hit=events[j]!, applied=contactTechnique(hit,setup);
      if(!applied)continue;
      const prior=found[applied.kind];
      const priorShot=prior?.steps[prior.focus];
      // For opted-in Manual profiles, prefer the player's first genuinely
      // requested technique over a preceding automatic example of the same
      // technique. No additional tile and no reinterpretation of old records.
      const manualContact=(applied.id==='glass_counter' || setup?.manualServiceCareerV1===5 || setup?.manualServiceCareerV1===6) && hit.kind==='stroke' && hit.requested==='pressure';
      if(prior && !(manualContact && priorShot?.kind==='stroke' && priorShot.requested===undefined))continue;
      const contact=steps.indexOf(hit as CourtContact);
      if(contact<0)continue;
      const start=Math.max(0,contact-2);
      let final=contact,terminal:CourtContactClip['terminal'];
      for(let k=j+1;k<events.length;k++) {
        const e=events[k]!;
        if(e.kind==='point'){terminal={winner:e.winner,reason:e.reason};break;}
        if(e.kind==='serve')break;
        if(e.kind==='stroke' || e.kind==='surface') {
          const next=steps.indexOf(e);
          if(next<0)break;
          final=next;
          if(e.kind==='stroke')break;
        }
      }
      const first=steps[contact+1];
      // Historical cues used only evidenced receiving/landing outcomes. The
      // versioned event is stronger proof and can also show its actual miss.
      const positive=first?.kind==='surface'&&first.surface==='floor'&&first.team==='far' ||
        first?.kind==='stroke'&&(first.actor==='mia'||first.actor==='leo');
      if(!applied.versioned&&!positive)continue;
      if(final===contact&&!terminal)continue;
      found[applied.kind]={kind:applied.kind,technique:applied.id,point:i+1,steps:steps.slice(start,final+1),focus:contact-start,terminal};
    }
  }
  return (['rush','angle','drive','finish','counter','reset','patient'] as const).map(kind=>found[kind]).filter((clip):clip is CourtContactClip=>clip!==undefined);
}

// Select the clips before asking for position samples, never a trajectory.
export function courtContactClips(points: readonly Pick<LivePoint,'events'>[],
  samplePair?: (point:number,ticks:readonly number[]) => ReadonlyMap<number,ReviewPairPose>, includeTechniques=false,setup?:SportingSetup,includeSituations=true): CourtContactClip[] {
  let glass: CourtContactClip | undefined;
  let net: CourtContactClip | undefined;
  let rivalNet: CourtContactClip | undefined;
  for (let i=points.length-1; includeSituations && i>=0 && (!glass || !net); i--) {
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
  if (includeTechniques) clips.push(...earnedTechniqueClips(points,setup));
  if (!samplePair) return clips;
  const samples = new Map<number,ReadonlyMap<number,ReviewPairPose>>();
  // Both situations can come from the same point. Sample that point only once.
  for (const {point} of clips) if (!samples.has(point)) {
    const selected=clips.filter(clip=>clip.point===point);
    const all=[...new Set(selected.flatMap(clip=>clip.steps.map(step=>step.tick)))];
    // reviewLiveRecord admits a maximum of twelve exact ticks per scored point.
    // Preserve focus and outgoing response when several techniques share a point.
    const ticks=all.length<=12?all:[...new Set([...selected.map(c=>c.steps[c.focus]!.tick),...selected.flatMap(c=>c.steps[c.focus+1]?[c.steps[c.focus+1]!.tick]:[]),...all])].slice(0,12);
    samples.set(point, samplePair(point-1,ticks));
  }
  return clips.map(clip=>({...clip,pairAt:samples.get(clip.point)}));
}
