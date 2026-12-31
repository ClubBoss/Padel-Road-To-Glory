import { writeFileSync } from 'node:fs';
import { expect,it } from 'vitest';
import { careerOptions } from '../../../scripts/economy-pilot/playable';
import { incExtension } from '../incrementalV02/extension';
import { CONVERGENCE_SCALE } from '../livePractice/sportingSetup';
import { canPlayChampion } from '../w19/deltaEngine';
import { MemoryAuthority } from './authority';
import { CandidateCareer } from './candidateCareer';
import { encodeCandidate } from './candidateSave';
import { careerFiles,fileText } from './careerFile';
import { preparedLiveSetup } from './deltaAdapter';
import { LiveMatchRecorder } from './record';
import { validArchive, archiveModelsFor, freshArchive, type ArchiveCase } from '../bplus/archive';
import { rarityPoolDraw, rarityPoolOdds, rarityPoolModel, RARITY_POOL_PRICE,rarityPoolMisses } from '../bplus/rarityPool';
import { freshRarityTarget,rarityTargetInfo,rarityTargetReceipt } from '../bplus/rarityTarget';
import { itemPoints } from '../bplus/kitPoints';
import { manualMergeProgress,earnedManualCopies } from '../bplus/manualMerge';
const make=(a:MemoryAuthority,pool:boolean|2|3)=>new CandidateCareer(a,true,true,
 incExtension('phase2-200',2,'rpg3',true,true,true,false,true,false,true),true,false,{
 ...careerOptions,economyPilot:true,incremental3:true,upgradeTarget:2,a633Career:2,clubRevisit:true,premiumJourney:3,controlJourney:true,visionLongTerm:7,rankedRosterPolicy:2,partnerGrowthV1:1,
 unifiedPremiumTestV1:1,unifiedCareerWorldV1:1,club4ChangeoverV1:1,racketRolesV1:1,rarityOverlapV1:1,worldDrawV1:1,regionalRotationV1:1,manualServiceCareer:6,clubSeasonV1:1,
 ...(pool?{rarityPoolV1:pool===3?3 as const:pool===2?2 as const:1 as const}:{})
 });
const start=new Date(2026,11,28,12).getTime();
const empty=()=>({length:0,key:()=>null,getItem:()=>null,setItem:()=>{},removeItem:()=>{}});
async function play(c:CandidateCareer,at:number,ordinaryOnly=false){
 const current=await c.open();
 const ready=await c.writeSnapshot(current,{type:'prepare',args:[!ordinaryOnly&&current.save.delta.cleared<4&&canPlayChampion(current.save.delta),'balanced',undefined,false]},at);
 expect(ready.status).toBe('applied');if(ready.status!=='applied')throw Error('prepare');
 const recorder=new LiveMatchRecorder(preparedLiveSetup(ready.snapshot.save.delta,ready.snapshot.save.rpg)!,CONVERGENCE_SCALE);
 while(!recorder.finished){const p=recorder.newPoint();while(!p.result&&recorder.withinBudget(p))p.step(null,null);recorder.complete(p);}
 const record=recorder.build(),reservation=ready.snapshot.save.reservation!;
 expect(await c.write(ready.snapshot,{type:'checkpoint',checkpoint:recorder.checkpoint(),finished:record})).toBe('applied');
 expect((await c.settle(record,reservation,at)).status).toBe('applied');
 const settled=await c.open();
 expect((await c.settle(record,reservation,at)).status).not.toBe('applied');
 expect((await c.open()).save).toEqual(settled.save);
 return settled;
}
it('v3 profile binds independently of v1/v2 and ordinary save wrappers',async()=>{
 const profiles=[false,true,2,3] as const;
 const cs=profiles.map(p=>make(new MemoryAuthority(),p));
 const snaps=await Promise.all(cs.map(c=>c.open(start)));
 expect(snaps[3]!.save.delta.archive?.rarityTargetV1).toEqual(freshRarityTarget());
 for(let i=0;i<3;i++){
  expect(snaps[i]!.save.delta.archive?.rarityTargetV1).toBeUndefined();
  expect(cs[i]!.readForeign(snaps[3]!.row.payload)).toBeNull();
  expect(cs[3]!.readForeign(snaps[i]!.row.payload)).toBeNull();
 }
 const names=['normal','normal_six_rarity_test_v1','normal_six_rarity_test_v2','normal_six_rarity_test_v3'];
 const fs=cs.map((c,i)=>careerFiles(c,names[i]!,'test',()=>{},empty));
 const files=await Promise.all(fs.map(f=>f.save()));
 expect(JSON.parse(files[3]!.text).kind).toBe('padel-rarity-test-career-v3');
 for(let i=0;i<3;i++){expect(fs[i]!.read(files[3]!.text)).toHaveProperty('problem');expect(fs[3]!.read(files[i]!.text)).toHaveProperty('problem');}
 expect(fs[3]!.read(files[3]!.text)).not.toHaveProperty('problem');
 expect(archiveModelsFor(snaps[3]!.save.delta.archive)).toHaveLength(108);
});
it('actual signed v3: select and switch owned target, natural/earned PP cases, atomic extra copy, explicit manual upgrade and receipt replay',async()=>{
 const c=make(new MemoryAuthority(),3);let snap=await c.open(start);
 let target:NonNullable<typeof snap.save.delta.archive>['owned'][number]|undefined;
 let switched=false,claimed=false,rewardCase:ArchiveCase|undefined,paid=0,earned=0;
 for(let i=0;i<40&&!rewardCase;i++){
  snap=await play(c,start+i*3_600_000);
  let archive=snap.save.delta.archive!;
  if(!target){
   target=archive.owned.find(id=>rarityPoolModel(id)?.rarity==='common');
   if(target){
    const before=snap,unchanged=JSON.stringify(archive.cases);
    const action={type:'rarity-target' as const,id:target,revision:archive.revision};
    const result=await c.writeSnapshot(snap,action);expect(result.status).toBe('applied');if(result.status!=='applied')throw Error('pin');
    snap=result.snapshot;archive=snap.save.delta.archive!;
    expect(JSON.stringify(archive.cases)).toBe(unchanged);expect(rarityTargetInfo(archive,target)?.progress).toBe(0);
    expect((await c.writeSnapshot(before,action)).status).not.toBe('applied');
    const fake=archiveModelsFor(archive).find(x=>!archive.owned.includes(x.id))!.id;
    expect((await c.writeSnapshot(snap,{type:'rarity-target',id:fake,revision:archive.revision})).status).not.toBe('applied');
   }
  }
  if(target&&!switched&&rarityTargetInfo(archive,target)!.progress>0&&archive.owned.length>1){
   const oldProgress=rarityTargetInfo(archive,target)!.progress,other=archive.owned.find(id=>id!==target)!;
   const a=await c.writeSnapshot(snap,{type:'rarity-target',id:other,revision:archive.revision});expect(a.status).toBe('applied');if(a.status!=='applied')throw Error('switch');
   snap=a.snapshot;archive=snap.save.delta.archive!;
   const b=await c.writeSnapshot(snap,{type:'rarity-target',id:target,revision:archive.revision});expect(b.status).toBe('applied');if(b.status!=='applied')throw Error('switch back');
   snap=b.snapshot;archive=snap.save.delta.archive!;
   expect(rarityTargetInfo(archive,target)?.progress).toBe(oldProgress);switched=true;
  }
  while(archive.ppHalf>=2*RARITY_POOL_PRICE){
   const prev=snap,oldCases=archive.cases.length;
   const paidResult=await c.writeSnapshot(snap,{type:'buy'});expect(paidResult.status).toBe('applied');if(paidResult.status!=='applied')throw Error('buy');
   snap=paidResult.snapshot;archive=snap.save.delta.archive!;
   expect(archive.cases.length).toBe(oldCases+1);
   expect(archive.cases.at(-1)!.cashCents).toBe(25);
   if(archive.cases.at(-1)!.rarityTarget?.reward&&process.env.RARITY_TEST_EXPORT_V3_PRE)writeFileSync(process.env.RARITY_TEST_EXPORT_V3_PRE,fileText({career:prev.row.payload,notes:{},savedAt:start+i*3_600_000,build:'test'},false,3));
   expect((await c.writeSnapshot(prev,{type:'buy'})).status).not.toBe('applied');paid++;
  }
  for(const id of archive.owned){
   const model=rarityPoolModel(id)!;
   if(!archive.equipped[model.slot]){
    const r=await c.writeSnapshot(snap,{type:'equip',model:id});expect(r.status).toBe('applied');if(r.status==='applied')snap=r.snapshot;archive=snap.save.delta.archive!;
   }
  }
  rewardCase=archive.cases.find(x=>x.rarityTarget?.reward);
  if(rewardCase&&target){
   const progress=manualMergeProgress(archive,target);expect(progress.level).toBe(1);
   expect(progress.ready).toBe(true);
   const r=await c.writeSnapshot(snap,{type:'manual-merge-upgrade',id:target,level:1,revision:archive.revision});expect(r.status).toBe('applied');
   if(r.status==='applied'){snap=r.snapshot;archive=snap.save.delta.archive!;claimed=true;expect(manualMergeProgress(archive,target).level).toBe(2);}
  }
  earned=archive.cases.filter(x=>x.kind==='daily'||x.kind==='earned').length;
  expect(validArchive(snap.save.delta)).toBe(true);expect((await c.open()).save).toEqual(snap.save);
 }
 expect(rewardCase).toBeDefined();expect(paid).toBeGreaterThan(0);expect(earned).toBeGreaterThan(0);expect(switched).toBe(true);expect(claimed).toBe(true);
 const archive=snap.save.delta.archive!,index=archive.cases.findIndex(x=>x.rarityTarget?.reward);
 expect(index).toBeGreaterThanOrEqual(0);
 expect(rewardCase!.draws).toHaveLength(1);expect(rewardCase!.rarityTarget!.id).toBe(target);
 expect(earnedManualCopies(archive.cases).get(target!)).toBeGreaterThan(0);
 expect(rarityPoolMisses(archive)).toBe(rarityPoolMisses({...archive,cases:archive.cases.map(({rarityTarget:_,...x})=>x)}));
 const old=archive.cases[index]!;
 const forged={...snap.save,delta:{...snap.save.delta,archive:{...archive,cases:archive.cases.map((x,i)=>i===index?{...old,rarityTarget:{...old.rarityTarget!,steps:old.rarityTarget!.steps===2?1 as const:2 as const}}:x)}}};
 expect(c.readForeign(encodeCandidate(forged))).toBeNull();
 const fake={...snap.save,delta:{...snap.save.delta,archive:{...archive,rarityTargetV1:{...archive.rarityTargetV1!,target:null}}}};
 expect(c.readForeign(encodeCandidate(fake))).toBeNull();
 const files=careerFiles(c,'normal_six_rarity_test_v3','test',()=>{},empty),file=await files.save();
 const next=make(new MemoryAuthority(),3);await next.open(start+123);
 const nf=careerFiles(next,'normal_six_rarity_test_v3','test',()=>{},empty),found=nf.read(file.text);
 if('problem'in found)throw Error(found.problem);expect(await nf.restore(found)).toBe(true);expect((await next.open()).save).toEqual(snap.save);
 const output=process.env.RARITY_TEST_EXPORT_V3;
 if(output){writeFileSync(output,file.text);writeFileSync(output+'.metrics.json',JSON.stringify({sets:snap.save.delta.matchSeq,earned,paid,owned:archive.owned.length,target,reward:rewardCase,claimed,progress:rarityTargetInfo(archive,target)},null,2));}
},240000);
it('actual v3 natural draw and pity are byte-equivalent to v2, maxed duplicate gives only two steps, never a reroll',()=>{
 let a={...freshArchive('sport-stable'),rarityPoolV1:2 as const};
 let b={...freshArchive('sport-stable'),rarityPoolV1:3 as const,rarityTargetV1:freshRarityTarget()};
 for(let i=0;i<100;i++){
  const x=rarityPoolDraw(a,start),y=rarityPoolDraw(b,start);expect(y).toEqual(x);expect(rarityPoolOdds(a)).toEqual(rarityPoolOdds(b));
  const receipt:ArchiveCase={kind:'sport',seq:i+1,tier:1,draws:[x],ppHalf:0,cashCents:0,masteryChest:{version:1,bonusPpHalf:0,pricePpHalf:0}};
  a={...a,cases:[...a.cases,receipt],owned:x.duplicate?a.owned:[...a.owned,x.id]};
  b={...b,cases:[...b.cases,receipt],owned:x.duplicate?b.owned:[...b.owned,x.id]};
 }
 const id=archiveModelsFor(b).find(x=>x.rarity==='common')!.id,other=archiveModelsFor(b).find(x=>x.rarity==='common'&&x.id!==id)!.id;
 const p={...b,owned:[id,other],cases:[],rarityTargetV1:{target:id,changes:[]},manualMergeV1:{version:1 as const,claims:[{id:other,level:5 as const,caseCount:0,matchSeq:0,revision:1}]}};
 const receipt=rarityTargetReceipt(p,{id:other,duplicate:true});expect(receipt).toEqual({id,steps:2,progress:2,reward:false});
 expect(rarityTargetReceipt(p,{id,duplicate:true})).toEqual({id,steps:0,progress:0,reward:false});
 const q={...p,cases:[{kind:'sport' as const,seq:1,tier:1 as const,draws:[{id:other,duplicate:true}],ppHalf:0,cashCents:0,masteryChest:{version:1 as const,bonusPpHalf:0,pricePpHalf:0},rarityTarget:{id,steps:2 as const,progress:5,reward:false}}]};
 const last=rarityTargetReceipt(q,{id:other,duplicate:true});expect(last).toEqual({id,steps:2,progress:0,reward:true});
 expect(rarityTargetInfo(q,id,[])?.progress).toBe(0);
});
// Chosen seed is coverage only, selected by reading the unchanged native natural
// stream. Actual sets and case purchases below remain genuine signed authority.
it('bounded genuine case path reaches manual V, switches favorite, and credits a later maxed duplicate twice',async()=>{
 const at0=1798444802341,c=make(new MemoryAuthority(),3),targetId='r:wristband:common:swift' as const;
 let snap=await c.open(at0);
 let nextId:typeof targetId|NonNullable<typeof snap.save.delta.archive>['owned'][number]|undefined;
 let proved:ArchiveCase|undefined,levelVAt=0,played=0;
 const read=()=>snap.save.delta.archive!;
 async function action(a:Parameters<CandidateCareer['writeSnapshot']>[1]){
  const w=await c.writeSnapshot(snap,a);expect(w.status).toBe('applied');if(w.status!=='applied')throw Error(a.type);snap=w.snapshot;
 }
 async function manage(){
  let p=read();
  if(!p.rarityTargetV1!.target&&p.owned.includes(targetId))await action({type:'rarity-target',id:targetId,revision:p.revision});
  p=read();
  if(p.owned.includes(targetId)){
   let m=manualMergeProgress(p,targetId);
   while(m.ready){await action({type:'manual-merge-upgrade',id:targetId,level:m.level,revision:p.revision});p=read();m=manualMergeProgress(p,targetId);}
   if(m.level===5&&!nextId){
    levelVAt=p.cases.length;
    nextId=p.owned.find(id=>id!==targetId&&rarityPoolModel(id)?.rarity==='common'&&manualMergeProgress(p,id).level<5);
    if(nextId)await action({type:'rarity-target',id:nextId,revision:p.revision});
   }
  }
  p=read();
  for(const slot of ['racket','shoes','jersey','shorts','overgrip','wristband'] as const){
   const score=(id:typeof p.owned[number])=>Object.values(itemPoints({id,level:manualMergeProgress(p,id).level})).reduce((s,x)=>s+x,0);
   const best=p.owned.filter(id=>rarityPoolModel(id)?.slot===slot).sort((a,b)=>score(b)-score(a))[0];
   if(best&&p.equipped[slot]!==best){await action({type:'equip',model:best});p=read();}
  }
  proved=p.cases.find(x=>x.rarityTarget?.steps===2&&x.draws.some(d=>d.id===targetId&&d.duplicate));
 }
 // No intentional losing, no fake funds, no quick finish. Use ordinary matches
 // for focused equipment QA and a real calendar day between sets.
 for(let i=0;i<80&&!proved;i++){
  snap=await play(c,at0+i*86_400_000,true);played++;
  await manage();
  while(read().ppHalf>=2*RARITY_POOL_PRICE&&!proved){await action({type:'buy'});await manage();}
 }
 expect(levelVAt).toBeGreaterThan(0);expect(proved).toBeDefined();
 const p=read(),receipt=proved!,index=p.cases.findIndex(x=>x.rarityTarget?.steps===2&&x.draws.some(d=>d.id===targetId&&d.duplicate));
 expect(validArchive(snap.save.delta)).toBe(true);expect((await c.open()).save).toEqual(snap.save);
 const tampered={...snap.save,delta:{...snap.save.delta,archive:{...p,cases:p.cases.map((x,i)=>i===index?{...x,rarityTarget:{...x.rarityTarget!,steps:1 as const}}:x)}}};
 expect(c.readForeign(encodeCandidate(tampered))).toBeNull();
 const exportPath=process.env.RARITY_TEST_EXPORT_V3_MAX;
 if(exportPath){const f=await careerFiles(c,'normal_six_rarity_test_v3','test',()=>{},empty).save();writeFileSync(exportPath,f.text);writeFileSync(exportPath+'.metrics.json',JSON.stringify({played,cases:p.cases.length,levelVAt,targetId,nextId,receipt},null,2));}
},240000);
