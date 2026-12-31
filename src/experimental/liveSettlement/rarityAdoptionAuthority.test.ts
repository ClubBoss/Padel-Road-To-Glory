import { readFileSync, writeFileSync } from 'node:fs';
import { expect,it } from 'vitest';
import { careerOptions } from '../../../scripts/economy-pilot/playable';
import { incExtension, type IncSave } from '../incrementalV02/extension';
import { CONVERGENCE_SCALE,validStaminaCareerSetup,setupBuilds } from '../livePractice/sportingSetup';
import { techniqueAccessV1,permanentRank,availableSp } from '../../lib/legacies/progression';
import { validKitLaw } from '../livePractice/kitLaw';
import { canPlayChampion } from '../w19/deltaEngine';
import { MemoryAuthority } from './authority';
import { CandidateCareer } from './candidateCareer';
import { CANDIDATE_SLOT, encodeCandidate } from './candidateSave';
import { careerFiles,fileText } from './careerFile';
import { preparedLiveSetup,kitLawOf } from './deltaAdapter';
import { LiveMatchRecorder } from './record';
import { validArchive, type ArchiveCase } from '../bplus/archive';
import { rarityPoolModel, RARITY_POOL_PRICE } from '../bplus/rarityPool';
import { freshRarityTarget } from '../bplus/rarityTarget';
import { smoothGearUnitsV6 } from '../bplus/integerRarityPoolV6';
import { rawKitPointsV7 } from '../bplus/integerRarityPoolV7';
import { ordinaryAthlete,formOf,courtForm } from '../careerWorld/courtNumbers';
import { integerPoolEndurancePoints } from '../bplus/integerRarityPoolV5';
import { kitPoints,kitItems } from '../bplus/kitPoints';
import { manualMergeProgress,earnedManualCopies } from '../bplus/manualMerge';
const make=(a:MemoryAuthority,pool:false|7|8,trial=false,streak=false,rival=false)=>new CandidateCareer(a,true,true,
 incExtension('phase2-200',2,'rpg3',true,true,true,trial,!trial,streak,!trial&&!streak,rival,!trial&&!streak&&!rival,!trial&&!streak&&!rival),true,false,{
 ...careerOptions,economyPilot:true,incremental3:true,upgradeTarget:2,a633Career:2,clubRevisit:true,premiumJourney:3,controlJourney:true,visionLongTerm:7,rankedRosterPolicy:2,partnerGrowthV1:1,
 unifiedPremiumTestV1:1,unifiedCareerWorldV1:1,club4ChangeoverV1:1,racketRolesV1:1,rarityOverlapV1:1,worldDrawV1:1,regionalRotationV1:1,manualServiceCareer:6,...(!trial?{clubSeasonV1:1 as const}:{}),
 ...(pool===8?{rarityPoolFreshV1:1 as const}:pool===7?{rarityPoolV1:7 as const}:{})
 });
const start=Date.UTC(2026,11,28,8);
const empty=()=>({length:0,key:()=>null,getItem:()=>null,setItem:()=>{},removeItem:()=>{}});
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
it('ordinary v7 first gear, favorite extra copy, manual upgrade and signed frozen integer kit, permanent-only perk and restore',async()=>{
 const c=make(new MemoryAuthority(),8);
 let snap=await c.open(start);expect(snap.save.rarityPoolEnrolledV1).toBe(1);expect((snap.save as IncSave).inc?.world?.returnStreakEnrolledV1).toBe(1);expect(snap.save.delta.livingEnrolledV1).toBe(1);expect(snap.save.delta.rivalIdentityEnrolledV1).toBe(1);
 let target:NonNullable<typeof snap.save.delta.archive>['owned'][number]|undefined,reward:ArchiveCase|undefined,paid=0,earned=0;
 const read=()=>snap.save.delta.archive!;
 let prePath=process.env.RARITY_ADOPT_PRE,output=process.env.RARITY_ADOPT_EXPORT;
 for(let i=0;i<40&&!reward;i++){
  snap=await play(c,start+i*3_600_000);
  let archive=read();
  expect(snap.save.rarityPoolEnrolledV1).toBe(1);
  if(i===0)expect((snap.save as IncSave).inc?.world?.returnStreakV1?.lastSeq).toBe(1);
  if(!target){
   target=archive.owned.find(id=>rarityPoolModel(id)?.rarity==='common');
   if(target){
    const r=await c.writeSnapshot(snap,{type:'rarity-target',id:target,revision:archive.revision});
    expect(r.status).toBe('applied');if(r.status==='applied')snap=r.snapshot;archive=read();
   }
  }
  for(const id of archive.owned){
   const m=rarityPoolModel(id)!;
   if(!archive.equipped[m.slot]){
    const rpg=snap.save.rpg,axes=snap.save.delta.athlete.axes;
    const r=await c.writeSnapshot(snap,{type:'equip',model:id});expect(r.status).toBe('applied');if(r.status==='applied')snap=r.snapshot;
    expect(snap.save.rpg).toEqual(rpg);expect(snap.save.delta.athlete.axes).toEqual(axes);archive=read();
   }
  }
  while(archive.ppHalf>=2*RARITY_POOL_PRICE){
   const before=snap,old=archive.cases.length;
   const r=await c.writeSnapshot(snap,{type:'buy'});expect(r.status).toBe('applied');if(r.status!=='applied')throw Error('buy');
   snap=r.snapshot;archive=read();paid++;
   expect(archive.cases.length).toBe(old+1);expect(archive.cases.at(-1)!.cashCents).toBe(25);
   expect((await c.writeSnapshot(before,{type:'buy'})).status).not.toBe('applied');
   if(archive.cases.at(-1)!.rarityTarget?.reward&&prePath)writeFileSync(prePath,fileText({career:before.row.payload,notes:{},savedAt:start+i*3_600_000,build:'test'},false));
  }
  reward=archive.cases.find(x=>x.rarityTarget?.reward);
  earned=archive.cases.filter(x=>x.kind==='daily'||x.kind==='earned').length;
  expect(validArchive(snap.save.delta)).toBe(true);expect((await c.open()).save).toEqual(snap.save);
 }
 expect(reward).toBeDefined();expect(target).toBeDefined();expect(paid).toBeGreaterThan(0);expect(earned).toBeGreaterThan(0);
 let archive=read();const beforeUpgrade=snap;
 const p=manualMergeProgress(archive,target!);expect(p.level).toBe(1);expect(p.ready).toBe(true);
 const upgrade={type:'manual-merge-upgrade' as const,id:target!,level:1,revision:archive.revision};
 const r=await c.writeSnapshot(snap,upgrade);expect(r.status).toBe('applied');if(r.status==='applied')snap=r.snapshot;archive=read();
 expect(manualMergeProgress(archive,target!).level).toBe(2);
 expect(snap.save.rpg).toEqual(beforeUpgrade.save.rpg);expect(snap.save.delta.athlete.axes).toEqual(beforeUpgrade.save.delta.athlete.axes);
 expect((await c.writeSnapshot(beforeUpgrade,upgrade)).status).not.toBe('applied');
 const kit=kitLawOf(snap.save.delta,snap.save.rpg,archive.equipped,snap.save.delta.athlete.selectedPartnerId);
 expect(kit.points).toEqual(kitPoints(kitItems(archive)));expect(kit.points.power).toBeCloseTo(smoothGearUnitsV6(rawKitPointsV7(kitItems(archive)).power));expect(validKitLaw(kit)).toBe(true);
 expect(earnedManualCopies(archive.cases).get(target!)).toBeGreaterThan(0);
 const gearEndurance=integerPoolEndurancePoints(kitItems(archive));expect(gearEndurance).toBeGreaterThan(0);
 const proof=make(new MemoryAuthority(),8);await proof.open(start+789);const proofFiles=careerFiles(proof,'proof_normal','test',()=>{},empty);const original=proofFiles.read(fileText({career:snap.row.payload,notes:{},savedAt:start,build:'test'},false));if('problem'in original)throw Error(original.problem);expect(await proofFiles.restore(original)).toBe(true);const proofSnapshot=await proof.open();
 const prepared=await proof.writeSnapshot(proofSnapshot,{type:'prepare',args:[false,'balanced',undefined,false]},start+39*3_600_000);
 if(prepared.status!=='applied')throw Error('prepare v7');
 const setup=preparedLiveSetup(prepared.snapshot.save.delta,prepared.snapshot.save.rpg)!;
 expect(setup.gearEnduranceV2).toBe(gearEndurance);expect(setup.highCourtV1).toBe(1);
 expect(setupBuilds(setup,CONVERGENCE_SCALE).alex?.gearEnduranceV2).toBe(gearEndurance);
 expect(validStaminaCareerSetup({...setup,gearEnduranceV2:gearEndurance+1},CONVERGENCE_SCALE)).toBe(false);expect(validStaminaCareerSetup({...setup,highCourtV1:2 as never},CONVERGENCE_SCALE)).toBe(false);
 expect(validStaminaCareerSetup({...setup,gearEnduranceV1:gearEndurance},CONVERGENCE_SCALE)).toBe(false);
 expect(validStaminaCareerSetup({...setup,kitLawV1:{...setup.kitLawV1!,points:{...setup.kitLawV1!.points,power:setup.kitLawV1!.points.power+.01}}},CONVERGENCE_SCALE)).toBe(false);
 const actual=ordinaryAthlete(snap.save.delta,snap.save.rpg),form=formOf(actual);expect(actual.gear).toEqual(kit.points);expect(actual.gearEnduranceV2).toBe(gearEndurance);expect(form.saved).toBeGreaterThan(courtForm(actual.axes,actual.endurance).saved);
 if(snap.save.rpg&&availableSp(snap.save.rpg)>0){
  const before=snap.save.rpg;expect(techniqueAccessV1(before,'soft_angle')).toBe(false);
  const alloc=await c.writeSnapshot(snap,{type:'allocate',axis:'control'});expect(alloc.status).toBe('applied');
  if(alloc.status==='applied'){snap=alloc.snapshot;expect(permanentRank(snap.save.rpg!,'control')).toBe(1);expect(techniqueAccessV1(snap.save.rpg!,'soft_angle')).toBe(true);}
 }
 const index=archive.cases.findIndex(x=>x.rarityTarget?.reward),old=archive.cases[index]!;
 const forged={...snap.save,delta:{...snap.save.delta,archive:{...archive,cases:archive.cases.map((x,i)=>i===index?{...old,rarityTarget:{...old.rarityTarget!,reward:false}}:x)}}};
 expect(c.readForeign(encodeCandidate(forged))).toBeNull();
 const files=careerFiles(c,'normal','test',()=>{},empty),file=await files.save();
 const next=make(new MemoryAuthority(),8);await next.open(start+123);
 const nf=careerFiles(next,'normal','test',()=>{},empty),found=nf.read(file.text);
 if('problem'in found)throw Error(found.problem);expect(await nf.restore(found)).toBe(true);expect((await next.open()).save).toEqual(snap.save);
 if(output){writeFileSync(output,file.text);writeFileSync(output+'.metrics.json',JSON.stringify({sets:snap.save.delta.matchSeq,earned,paid,target,reward,manual:manualMergeProgress(archive,target!),kit,gearEndurance,perk:techniqueAccessV1(snap.save.rpg!,'soft_angle')},null,2));}
},240000);


it('ordinary fresh enrollment and old raw carrier restore are mutually compatible; isolated TEST cannot cross the fence',async()=>{
 const controlA=new MemoryAuthority(),old=make(controlA,false);
 await old.open(start);const first=await play(old,start,true);
 const enrolled=make(new MemoryAuthority(),8),created=await enrolled.open(start+1234);
 expect(created.save.rarityPoolEnrolledV1).toBe(1);expect(created.save.delta.archive?.rarityPoolV1).toBe(7);expect(created.save.delta.archive?.rarityTargetV1).toEqual(freshRarityTarget());
 const opened=await make(controlA,8).open(start+9999);expect(opened.save).toEqual(first.save);expect(opened.row.payload).toBe(first.row.payload);
 expect(opened.save.rarityPoolEnrolledV1).toBeUndefined();expect(opened.save.delta.archive?.rarityPoolV1).toBeUndefined();
 const priorFiles=careerFiles(old,'normal','old',()=>{},empty),freshFiles=careerFiles(enrolled,'normal','new',()=>{},empty);
 const oldCopy=await priorFiles.save(),newCopy=await freshFiles.save();
 expect(JSON.parse(newCopy.text).kind).toBe('padel-career');expect(newCopy.name).toMatch(/^padel-career-/);
 const isolated=make(new MemoryAuthority(),7),test=await isolated.open(start+5678),testFiles=careerFiles(isolated,'normal_six_rarity_test_v7','test',()=>{},empty),testCopy=await testFiles.save();
 expect(enrolled.readForeign(test.row.payload)).toBeNull();expect(isolated.readForeign(created.row.payload)).toBeNull();
 expect(freshFiles.read(testCopy.text)).toHaveProperty('problem');expect(testFiles.read(newCopy.text)).toHaveProperty('problem');
 expect(freshFiles.read(JSON.stringify({...JSON.parse(testCopy.text),kind:'padel-career'}))).toHaveProperty('problem');
 const notEnrolled={...created.save};delete notEnrolled.rarityPoolEnrolledV1;expect(enrolled.readForeign(encodeCandidate(notEnrolled))).toBeNull();
 expect(enrolled.readForeign(encodeCandidate({...first.save,rarityPoolEnrolledV1:1}))).toBeNull();
 for(const special of [make(new MemoryAuthority(),false,true),make(new MemoryAuthority(),false,false,true),make(new MemoryAuthority(),false,false,false,true)]){
  const s=await special.open(start);expect(s.save.rarityPoolEnrolledV1).toBeUndefined();expect(special.readForeign(created.row.payload)).toBeNull();expect(enrolled.readForeign(s.row.payload)).toBeNull();
 }
 const found=freshFiles.read(oldCopy.text);if('problem'in found)throw Error(found.problem);expect(await freshFiles.restore(found)).toBe(true);
 expect((await enrolled.open()).row.payload).toBe(first.row.payload);
 const n=await play(enrolled,start+86_400_000,true);expect(n.save.rarityPoolEnrolledV1).toBeUndefined();expect(n.save.delta.archive?.rarityPoolV1).toBeUndefined();
 const newFound=freshFiles.read(newCopy.text);if('problem'in newFound)throw Error(newFound.problem);expect(await freshFiles.restore(newFound)).toBe(true);
 expect((await enrolled.open()).row.payload).toBe(created.row.payload);
 const after=await play(enrolled,start+86_400_000,true);expect(after.save.rarityPoolEnrolledV1).toBe(1);expect(after.save.delta.archive?.rarityPoolV1).toBe(7);
 if(process.env.RARITY_ADOPT_BASELINE){
   const baseline=JSON.parse(readFileSync(process.env.RARITY_ADOPT_BASELINE,'utf8'));
   expect(first.row.payload).toBe(baseline.first.row.payload);
   const oldNext=await play(make(controlA,8),start+86_400_000,true);
   expect(oldNext.row.payload).toBe(baseline.next.row.payload);
   expect((await controlA.read(CANDIDATE_SLOT))?.payload).toBe(baseline.next.row.payload);
 }
},120000);
