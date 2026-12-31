import { writeFileSync } from 'node:fs';
import { expect,it } from 'vitest';
import { careerOptions } from '../../../scripts/economy-pilot/playable';
import { incExtension, type IncSave } from '../incrementalV02/extension';
import { CONVERGENCE_SCALE,setupBuilds } from '../livePractice/sportingSetup';
import { availableSp } from '../../lib/legacies/progression';
import { canPlayChampion } from '../w19/deltaEngine';
import { MemoryAuthority } from './authority';
import { CandidateCareer } from './candidateCareer';
import { fileText } from './careerFile';
import { preparedLiveSetup } from './deltaAdapter';
import { LiveMatchRecorder } from './record';
import { validArchive } from '../bplus/archive';
import { rarityPoolModel } from '../bplus/rarityPool';
import { integerPoolEndurancePoints } from '../bplus/integerRarityPoolV5';
import { kitPoints,kitItems } from '../bplus/kitPoints';
const make=(a:MemoryAuthority,pool:false|7|8,trial=false,streak=false,rival=false,rewards=false)=>new CandidateCareer(a,true,true,
 incExtension('phase2-200',2,'rpg3',true,true,true,trial,!trial,streak,!trial&&!streak,rival,!trial&&!streak&&!rival,!trial&&!streak&&!rival),true,false,{
 ...careerOptions,economyPilot:true,incremental3:true,upgradeTarget:2,a633Career:2,clubRevisit:true,premiumJourney:3,controlJourney:true,visionLongTerm:7,rankedRosterPolicy:2,partnerGrowthV1:1,
 unifiedPremiumTestV1:1,unifiedCareerWorldV1:1,club4ChangeoverV1:1,racketRolesV1:1,rarityOverlapV1:1,worldDrawV1:1,regionalRotationV1:1,manualServiceCareer:6,...(!trial?{clubSeasonV1:1 as const}:{}),
 ...(pool===8?{rarityPoolFreshV1:1 as const,...(rewards?{taskRewardsFreshV1:1 as const}:{})}:pool===7?{rarityPoolV1:7 as const}:{})
 });
const start=Date.UTC(2026,11,28,8);
async function play(c:CandidateCareer,at:number,ordinaryOnly=false){
 const current=await c.open();
 const ready=await c.writeSnapshot(current,{type:'prepare',args:[!ordinaryOnly&&current.save.delta.cleared<4&&canPlayChampion(current.save.delta),'balanced',undefined,false]},at);
 expect(ready.status).toBe('applied');if(ready.status!=='applied')throw Error('prepare');
 const setup=preparedLiveSetup(ready.snapshot.save.delta,ready.snapshot.save.rpg)!;
 const a=ready.snapshot.save.delta.archive;if(a?.rarityPoolV1===7){expect(setup.highCourtV1).toBe(1);expect(Object.values(setupBuilds(setup,CONVERGENCE_SCALE)).every(b=>b?.highAxesV1)).toBe(true);const kit=kitItems(a,ready.snapshot.save.delta.draft?.archiveLoadout);expect(setup.kitLawV1?.points).toEqual(kitPoints(kit));expect(setup.gearEnduranceV2).toBe(integerPoolEndurancePoints(kit));}
 const recorder=new LiveMatchRecorder(setup,CONVERGENCE_SCALE);
 while(!recorder.finished){const p=recorder.newPoint();while(!p.result&&recorder.withinBudget(p))p.step(null,null);recorder.complete(p);}
 const record=recorder.build(),reservation=ready.snapshot.save.reservation!;
 expect(await c.write(ready.snapshot,{type:'checkpoint',checkpoint:recorder.checkpoint(),finished:record})).toBe('applied');
 expect((await c.settle(record,reservation,at)).status).toBe('applied');
 const settled=await c.open();
 expect((await c.settle(record,reservation,at)).status).not.toBe('applied');
 expect((await c.open()).save).toEqual(settled.save);
 return settled;
}

import {taskPPForSet} from '../careerWorld/taskPPTest';
import {rebuildReviewKey,previewDailyRespec} from '../../lib/legacies/specializationRebuild';
import {clubReadiness} from '../livingHome/demands';
it('fresh V7 only; actual signed ordinary Live PP and free respec after first title',async()=>{
 const a=new MemoryAuthority(),c=make(a,8,false,false,false,true),old=make(new MemoryAuthority(),8),pre=make(new MemoryAuthority(),false),trial=make(new MemoryAuthority(),7);
 let s=await c.open(start);
 const older=await old.open(start),legacy=await pre.open(start),special=await trial.open(start);
 expect(s.save.delta.archive!.taskPPV1).toEqual({v:1,receipts:[]});
 expect(older.save.delta.archive!.taskPPV1).toBeUndefined();expect(legacy.save.delta.archive!.taskPPV1).toBeUndefined();expect(special.save.delta.archive!.taskPPV1).toBeUndefined();
 expect(c.readForeign(older.row.payload)?.delta.archive?.taskPPV1).toBeUndefined();
 expect(trial.readForeign(s.row.payload)).toBeNull();
 let prize=false,streak=false,rows:unknown[]=[];
 const advance=async(at:number)=>{const x=await c.writeSnapshot(s,{type:'advance',now:at});if(x.status!=='applied')throw Error('advance');s=x.snapshot;};
 const write=async(action:Parameters<CandidateCareer['writeSnapshot']>[1])=>{const x=await c.writeSnapshot(s,action);expect(x.status).toBe('applied');if(x.status!=='applied')throw Error('write');s=x.snapshot;};
 for(let i=0;i<34&&(!prize||!streak||s.save.delta.cleared<1);i++){
   const at=Math.max(s.save.delta.clockMs,start+Math.min(i,8)*86_400_000);if(at>s.save.delta.clockMs)await advance(at);
   const ready=clubReadiness(s.save.delta);if(ready&&ready.body<ready.ask.body){const drill=({power:'pushups',control:'wall',agility:'footwork',endurance:'rope'} as const)[ready.weakest]; await write({type:'ext',op:{op:'home-train',drill}});await advance(s.save.delta.clockMs+2*3_600_000);await advance(s.save.delta.clockMs+31_000);}
   const before=s.save.delta.archive!.ppHalf; s=await play(c,s.save.delta.clockMs,i<3);
   const p=taskPPForSet(s.save.delta,s.save.delta.matchSeq),r=s.save.delta.archive!.taskPPV1!.receipts.at(-1);
   expect(validArchive(s.save.delta)).toBe(true);
   rows.push({seq:s.save.delta.matchSeq,cleared:s.save.delta.cleared,bonus:p,pp:s.save.delta.archive!.ppHalf/2,receipt:p?r:null});
   if(p){expect(s.save.delta.archive!.ppHalf-before).toBeGreaterThanOrEqual(p*2);if(r?.daily)prize=true;if(r?.streaks)streak=true;
    if(process.env.PADEL_PP_EVIDENCE)writeFileSync(process.env.PADEL_PP_EVIDENCE+'/reward.json',fileText({career:s.row.payload,notes:{},savedAt:s.save.delta.clockMs,build:'test'},false));
   }
   const archive=s.save.delta.archive!;
   for(const id of archive.owned){const m=rarityPoolModel(id)!;if(!s.save.delta.archive!.equipped[m.slot])await write({type:'equip',model:id});}
   if(availableSp(s.save.rpg!)>0)await write({type:'allocate',axis:'agility'});
   if(!s.save.delta.cleared&&s.save.rpg!.ranks.agility>0){const old=s.save.rpg!,wish={...old.ranks,agility:old.ranks.agility-1,power:old.ranks.power+1},pre=previewDailyRespec(old,wish);
    if(pre)expect(await c.write(s,{type:'respec-v2',after:pre.after,place:wish,reviewed:rebuildReviewKey(old,s.save.delta.athlete.createdAtMs,s.save.delta.matchSeq),paidCents:0})).toBe('rejected');}

 }
 if(process.env.PADEL_PP_EVIDENCE)writeFileSync(process.env.PADEL_PP_EVIDENCE+'/rows.json',JSON.stringify(rows,null,2));
 expect(prize).toBe(true);expect(streak).toBe(true);expect(s.save.delta.cleared).toBeGreaterThanOrEqual(1);
 const rpg=s.save.rpg!,want={...rpg.ranks,agility:rpg.ranks.agility-1,power:rpg.ranks.power+1},preview=previewDailyRespec(rpg,want);expect(preview).toBeDefined();
 if(process.env.PADEL_PP_EVIDENCE)writeFileSync(process.env.PADEL_PP_EVIDENCE+'/respec-before.json',fileText({career:s.row.payload,notes:{},savedAt:s.save.delta.clockMs,build:'test'},false));
 const action={type:'respec-v2' as const,after:preview!.after,place:want,reviewed:rebuildReviewKey(rpg,s.save.delta.athlete.createdAtMs,s.save.delta.matchSeq),paidCents:0};
 const before=s.save;
 expect(await c.write(s,{...action,paidCents:1})).toBe('rejected');
 await write(action);
 expect(s.save.rpg!.ranks).toEqual(want);expect(availableSp(s.save.rpg!)).toBe(availableSp(rpg));expect(s.save.delta.athlete).toEqual(before.delta.athlete);expect(s.save.delta.xp).toBe(before.delta.xp);expect(s.save.delta.archive!.equipped).toEqual(before.delta.archive!.equipped);
 expect(s.save.delta.archive!.ppHalf).toBe(before.delta.archive!.ppHalf);
 expect(s.save.delta.archive!.freeRespecAtV1).toBe(s.save.delta.clockMs);
 expect((await c.open()).row.payload).toBe(s.row.payload);
 expect(await c.write(s,{...action,reviewed:rebuildReviewKey(s.save.rpg!,s.save.delta.athlete.createdAtMs,s.save.delta.matchSeq)})).toBe('rejected');
 expect(make(a,8,false,false,false,true).readForeign(s.row.payload)).not.toBeNull();
 const back=previewDailyRespec(s.save.rpg!,rpg.ranks)!;
 const backAction={type:'respec-v2' as const,after:back.after,place:rpg.ranks,reviewed:rebuildReviewKey(s.save.rpg!,s.save.delta.athlete.createdAtMs,s.save.delta.matchSeq),paidCents:0};
 expect(await c.write(s,backAction)).toBe('rejected');
 await advance(s.save.delta.clockMs+86_400_000);
 await write(backAction);
 expect(s.save.rpg!.ranks).toEqual(rpg.ranks);
 expect(s.save.delta.archive!.ppHalf).toBe(before.delta.archive!.ppHalf);
 expect(s.save.delta.archive!.freeRespecAtV1).toBe(s.save.delta.clockMs);
 const board=(s.save as IncSave).inc?.world?.daily;
 expect(board?.open.some(r=>r.k==='drills'&&r.have===1)).toBe(true);
 const wallet=s.save.delta.archive!.ppHalf,oldPending=s.save.delta.archive!.taskPPV1!.pending;
 expect(oldPending).toBeUndefined();
 await write({type:'ext',op:{op:'home-train',drill:'pushups'}});
 await advance(s.save.delta.clockMs+61_000);await write({type:'ext',op:{op:'home-stop'}});
 const pending=s.save.delta.archive!.taskPPV1!.pending;
 expect(pending?.length).toBe(1);expect(pending?.[0]?.daily).toBe('drills');
 expect(s.save.delta.archive!.ppHalf).toBe(wallet);expect((await c.open()).row.payload).toBe(s.row.payload);
 if(process.env.PADEL_PP_EVIDENCE)writeFileSync(process.env.PADEL_PP_EVIDENCE+'/pending.json',fileText({career:s.row.payload,notes:{},savedAt:s.save.delta.clockMs,build:'test'},false));
 for(let n=0;n<12&&s.save.delta.archive!.taskPPV1!.pending;n++)s=await play(c,s.save.delta.clockMs,true);
 expect(s.save.delta.archive!.taskPPV1!.pending).toBeUndefined();expect(s.save.delta.archive!.taskPPV1!.receipts.at(-1)?.deferred).toEqual(pending);expect(validArchive(s.save.delta)).toBe(true);
 if(process.env.PADEL_PP_EVIDENCE)writeFileSync(process.env.PADEL_PP_EVIDENCE+'/deferred-paid.json',fileText({career:s.row.payload,notes:{},savedAt:s.save.delta.clockMs,build:'test'},false));
},150_000);
