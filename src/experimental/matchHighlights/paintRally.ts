import { thirdPairCast } from '../liveSettlement/threePairRoster';
import { roadFoeCast } from '../longTerm/preCrownRoad';
import { archiveModel, type ArchiveLoadout } from '../bplus/archive';
import { mapNativeArchiveToEquipmentLoadout } from '../integratedMatch/contract';
import type { MatchRenderFrame } from '../integratedMatch/PadelMatchRenderer';
import type { PadelSpritePack } from '../integratedMatch/spriteAtlas';
import { LocomotionTracker, resolveAll } from '../livePractice/locomotion';
import { practiceFrame, type ContactEvent } from '../livePractice/practiceFrame';
import { observeRecordedRally, type LiveMatchRecord } from '../liveSettlement/record';
import type { RallyClip } from './recordedHighlights';

import { firstClipTick } from './clipWindow';
export { MAX_CLIP_TICKS } from './clipWindow';
export const SAMPLE_TICKS=2;
export function recordedKit(record: LiveMatchRecord) {
  const slots:ArchiveLoadout={};
  for(const piece of record.setup.unifiedKitV1??[]) slots[archiveModel(piece.id).slot]=piece.id;
  return mapNativeArchiveToEquipmentLoadout(slots,record.setup.unifiedKitV1);
}

/** Bounded render snapshots from the verifier's exact scored input; never query the current athlete/inventory. */
export function paintRally(record:LiveMatchRecord, clip:RallyClip, pack:PadelSpritePack, locale:'en'|'ru', reduced:boolean) {
  const start=firstClipTick(clip.end),frames:{tick:number;frame:MatchRenderFrame}[]=[];
  const tracker=new LocomotionTracker(true,true,true),setup=record.setup;
  const [mia,leo]=setup.rivalName.split(' & ');
  const exhibition={equipment:recordedKit(record),names:{alex:setup.athletes[0].name,mateo:setup.athletes[1].name,
    mia:mia??setup.rivalName,leo:leo??setup.rivalName},...(setup.worldCourtV1?{generatedCast:{style:setup.worldCourtV1.style}}:{...thirdPairCast(setup),...roadFoeCast(setup)})};
  const point=observeRecordedRally(record.kernelVersion,clip.input,p=>{
    if(p.tick<start-30) return;
    tracker.recordBall(p,11);
    const loco=resolveAll(tracker,p);
    if(p.tick<start||((p.tick-start)%SAMPLE_TICKS!==0 && !p.result)) return;
    const contacts=p.events.filter((ev):ev is ContactEvent=>ev.kind==='surface' && ev.tick>=p.tick-25);
    const raw=practiceFrame(p,clip.index,pack,contacts,locale,loco,tracker.ballTrail(p,11),'off',
      exhibition,'premium-v1',true,reduced,true,true,true,true,undefined,true);
    frames.push({tick:p.tick,frame:{...raw,ballDepth:true}});
  });
  return point?.tick===clip.end && point.result?.winner===clip.winner ? frames : [];
}
