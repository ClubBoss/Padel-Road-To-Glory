import {expect,it} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {newGame,type TestMarks} from '../../../scripts/economy-pilot/playable';
import {MemoryAuthority} from './authority';
import {type CandidateCareer,type CandidateSnapshot,type CandidateAction} from './candidateCareer';
import {CANDIDATE_SLOT,encodeCandidate} from './candidateSave';
import {CONVERGENCE_SCALE} from '../livePractice/sportingSetup';
import {preparedLiveSetup} from './deltaAdapter';
import {LiveMatchRecorder} from './record';
import type {IncSave} from '../incrementalV02/extension';
import {IncHomePanel} from '../incrementalV02/IncHomePanel';
import {TrainingSheet} from '../livingHome/LivingHome';
import {contentBlocked} from '../incrementalV02/state';

const born=1798444800000;
const marks:TestMarks={sportMasteryFreshV1:1,arenaWinTourTestV1:1,ratingTestV1:1,preCrownTestV1:1,rarityPoolV1:7,equipmentBalanceV1:1,skillWeb:2,unifiedAlphaTestV1:1,ratingLaw:'world-comparable-elo',roadField:'ladder'};
const game=(a:MemoryAuthority,version:2|3)=>newGame(a,'rpg3',false,false,2,true,true,true,true,false,true,false,false,false,true,{...marks,comparableEconomy:version});
const saved=(s:CandidateSnapshot)=>s.save as IncSave;
async function apply(c:CandidateCareer,s:CandidateSnapshot,action:CandidateAction,now=born){
 const result=await c.writeSnapshot(s,action,now);if(result.status!=='applied')throw Error(action.type+': '+result.status);return result.snapshot;
}
async function signedSet(c:CandidateCareer){
 const before=await c.open(born),ready=await apply(c,before,{type:'prepare-rated-world',pairId:'n80',plan:'balanced'});
 const reservation=ready.save.reservation!,started=await apply(c,ready,{type:'rated-start',reservation});
 const recorder=new LiveMatchRecorder(preparedLiveSetup(started.save.delta,started.save.rpg)!,CONVERGENCE_SCALE);
 while(!recorder.finished){const point=recorder.newPoint();while(!point.result&&recorder.withinBudget(point))point.step(null,null);recorder.complete(point);}
 const record=recorder.build();
 expect(await c.write(started,{type:'checkpoint',checkpoint:recorder.checkpoint(),finished:record})).toBe('applied');
 expect((await c.settle(record,reservation,born)).status).toBe('applied');
 return c.open(born);
}
const training=(host:IncSave)=>renderToStaticMarkup(<TrainingSheet state={host.delta} inc={host.inc!} act={()=>{}} disabled={false} courtNoir/>);
const clips=(host:IncSave)=>renderToStaticMarkup(<IncHomePanel prop={{inc:host.inc!,cashCents:host.delta.athlete.economy.cashCents,act:()=>{}}} state={host.delta} clubhouse lifestyleB ru={false} disabled={false} t={en=>en}/>);
const button=(html:string,id:string)=>html.match(new RegExp('<button[^>]*data-testid="'+id+'"[^>]*>'))?.[0];
const homeTrain={type:'ext',op:{op:'home-train',drill:'pushups'}} as const;
const homeStop={type:'ext',op:{op:'home-stop'}} as const;
const recordClip={type:'ext',op:{op:'content'}} as const;
const cancelClip={type:'ext',op:{op:'cancel-content'}} as const;
const instant=(now:number)=>({type:'advance',now} as const);

it('fair v4: signed career, exclusive authorities in both directions, UI and passive bank stable',async()=>{
 const a=new MemoryAuthority(),c=game(a,3);await c.open(born);
 let start=await signedSet(c);start=await signedSet(c);
 const first=saved(start);
 expect(first.delta.archive!.comparableEconomyV1!.v).toBe(3);
 expect(first.delta.matchSeq).toBe(2);
 const trained=await apply(c,start,homeTrain),on=saved(trained);
 expect(on.delta.livingV1?.now?.drill).toBe('pushups');expect(contentBlocked(on)).toBe(true);
 const clipHtml=clips(on);
 expect(clipHtml).toContain('Finish or stop training to record a clip.');
 expect(button(clipHtml,'inc2-clip')).toContain('disabled=""');
 const reject=async(s:CandidateSnapshot,action:CandidateAction,now:number)=>{
   const row=await a.read(CANDIDATE_SLOT);
   expect((await c.writeSnapshot(s,action,now)).status).not.toBe('applied');
   expect(await a.read(CANDIDATE_SLOT)).toEqual(row);
 };
 await reject(trained,recordClip,born);
 const t1=born+61_000,trained61=await apply(c,trained,instant(t1),t1),afterTrain=saved(trained61);
 expect(afterTrain.delta.livingV1!.now!.ms).toBe(61_000);
 expect(afterTrain.inc!.content).toBeNull();
 expect(afterTrain.inc!.fans).toBe(on.inc!.fans);
 expect(afterTrain.inc!.contentDone).toBe(on.inc!.contentDone);
 expect(afterTrain.inc!.bankCents).toBeGreaterThan(on.inc!.bankCents);
 expect(afterTrain.inc!.world!.drills.power).toBe(on.inc!.world!.drills.power+1);
 const stopped=await apply(c,trained61,homeStop,t1),recording=await apply(c,stopped,recordClip,t1),clip=saved(recording);
 expect(clip.inc!.content?.remainingMs).toBe(60_000);expect(clip.delta.livingV1!.now).toBeUndefined();
 const trainHtml=training(clip);
 expect(trainHtml).toContain('Finish or cancel your clip to start training.');
 expect(button(trainHtml,'cn-lh-action')).toContain('disabled=""');
 await reject(recording,homeTrain,t1);
 await reject(recording,{type:'ext',op:{op:'world-drill',drill:['power',0]}},t1);
 // The fresh profile refuses a forged impossible overlap, without migrating or modifying a save.
 expect(c.readForeign(encodeCandidate({...clip,delta:{...clip.delta,livingV1:on.delta.livingV1}}))).toBeNull();
 const t2=t1+61_000,recorded=await apply(c,recording,instant(t2),t2),afterClip=saved(recorded);
 expect(afterClip.inc!.content).toBeNull();
 expect(afterClip.inc!.fans).toBeGreaterThan(clip.inc!.fans);
 expect(afterClip.inc!.contentDone).toBe(clip.inc!.contentDone+1);
 expect(afterClip.delta.livingV1!.now).toBeUndefined();
 expect(afterClip.delta.livingV1!.last).toEqual(clip.delta.livingV1!.last);
 expect(afterClip.delta.athlete.axes).toEqual(clip.delta.athlete.axes);
 expect(afterClip.inc!.world!.drills).toEqual(clip.inc!.world!.drills);
 expect(afterClip.inc!.bankCents).toBeGreaterThan(clip.inc!.bankCents);
 expect(button(training(afterClip),'cn-lh-action')).not.toContain('disabled=""');
 const again=await apply(c,recorded,homeTrain,t2);
 expect(saved(again).delta.livingV1!.now?.drill).toBe('pushups');
 const stopAgain=await apply(c,again,homeStop,t2),clipAgain=await apply(c,stopAgain,recordClip,t2);
 const cancelled=await apply(c,clipAgain,cancelClip,t2);
 expect(saved(await apply(c,cancelled,homeTrain,t2)).delta.livingV1!.now?.drill).toBe('pushups');
 expect((await c.open(t2)).save.delta.matchSeq).toBe(2);
 if(process.env.ACTIVITY_NATIVE_EXPORT) {
   const fs=await import('node:fs');
   fs.writeFileSync(process.env.ACTIVITY_NATIVE_EXPORT+'-training.json',JSON.stringify(trained61.row));
   fs.writeFileSync(process.env.ACTIVITY_NATIVE_EXPORT+'-clip.json',JSON.stringify(recording.row));
 }
},90000);

it('explicit v3 keeps prior allowed overlapping clocks unchanged, with no new UI gate',async()=>{
 const a=new MemoryAuthority(),c=game(a,2);
 const fresh=await c.open(born),trained=await apply(c,fresh,homeTrain);
 expect(contentBlocked(saved(trained))).toBe(false);
 expect(clips(saved(trained))).not.toContain('inc2-clip-training-block');
 const both=await apply(c,trained,recordClip),before=saved(both);
 expect(before.delta.livingV1!.now?.drill).toBe('pushups');expect(before.inc!.content).not.toBeNull();
 expect(training(before)).not.toContain('lh-recording-block');
 const t=born+61_000,after=saved(await apply(c,both,instant(t),t));
 expect(after.delta.livingV1!.now!.ms).toBe(61_000);
 expect(after.inc!.contentDone).toBe(before.inc!.contentDone+1);
 expect(after.inc!.fans).toBeGreaterThan(before.inc!.fans);
});
