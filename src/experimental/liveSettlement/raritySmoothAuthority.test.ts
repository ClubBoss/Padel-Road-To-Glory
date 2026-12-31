import { writeFileSync } from 'node:fs';
import { expect,it } from 'vitest';
import { careerOptions } from '../../../scripts/economy-pilot/playable';
import { incExtension } from '../incrementalV02/extension';
import { CONVERGENCE_SCALE,validStaminaCareerSetup,setupBuilds } from '../livePractice/sportingSetup';
import { techniqueAccessV1,permanentRank,availableSp } from '../../lib/legacies/progression';
import { validKitLaw } from '../livePractice/kitLaw';
import { canPlayChampion } from '../w19/deltaEngine';
import { MemoryAuthority } from './authority';
import { CandidateCareer } from './candidateCareer';
import { encodeCandidate } from './candidateSave';
import { careerFiles,fileText } from './careerFile';
import { preparedLiveSetup,kitLawOf } from './deltaAdapter';
import { LiveMatchRecorder } from './record';
import { validArchive, archiveModelsFor, freshArchive, type ArchiveCase } from '../bplus/archive';
import { rarityPoolDraw, rarityPoolOdds, rarityPoolModel, RARITY_POOL_PRICE } from '../bplus/rarityPool';
import { freshRarityTarget } from '../bplus/rarityTarget';
import { integerPoolPointsV6,rawKitPointsV6,gearEnduranceCostFactorV6,smoothGearUnitsV6,RARITY_BUDGET_V6 } from '../bplus/integerRarityPoolV6';
import { ordinaryAthlete,formOf,courtForm } from '../careerWorld/courtNumbers';
import { careerNoteKey } from '../careerWorld/careerChoice';
import { integerPoolEndurancePoints } from '../bplus/integerRarityPoolV5';
import { kitPoints,kitItems,displayKitPoints } from '../bplus/kitPoints';
import { manualMergeProgress,earnedManualCopies } from '../bplus/manualMerge';
const make=(a:MemoryAuthority,pool:boolean|2|3|4|5|6)=>new CandidateCareer(a,true,true,
 incExtension('phase2-200',2,'rpg3',true,true,true,false,true,false,true),true,false,{
 ...careerOptions,economyPilot:true,incremental3:true,upgradeTarget:2,a633Career:2,clubRevisit:true,premiumJourney:3,controlJourney:true,visionLongTerm:7,rankedRosterPolicy:2,partnerGrowthV1:1,
 unifiedPremiumTestV1:1,unifiedCareerWorldV1:1,club4ChangeoverV1:1,racketRolesV1:1,rarityOverlapV1:1,worldDrawV1:1,regionalRotationV1:1,manualServiceCareer:6,clubSeasonV1:1,
 ...(pool?{rarityPoolV1:pool===6?6 as const:pool===5?5 as const:pool===4?4 as const:pool===3?3 as const:pool===2?2 as const:1 as const}:{})
 });
const start=new Date(2026,11,28,12).getTime();
const empty=()=>({length:0,key:()=>null,getItem:()=>null,setItem:()=>{},removeItem:()=>{}});
async function play(c:CandidateCareer,at:number,ordinaryOnly=false){
 const current=await c.open();
 const ready=await c.writeSnapshot(current,{type:'prepare',args:[!ordinaryOnly&&current.save.delta.cleared<4&&canPlayChampion(current.save.delta),'balanced',undefined,false]},at);
 expect(ready.status).toBe('applied');if(ready.status!=='applied')throw Error('prepare');
 const setup=preparedLiveSetup(ready.snapshot.save.delta,ready.snapshot.save.rpg)!;
 const a=ready.snapshot.save.delta.archive;if(a?.rarityPoolV1===6){const kit=kitItems(a,ready.snapshot.save.delta.draft?.archiveLoadout);expect(setup.kitLawV1?.points).toEqual(kitPoints(kit));expect(setup.gearEnduranceV2).toBe(integerPoolEndurancePoints(kit));}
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
it('v6 model has 108 distinct roles at every level, monotone growth and safe caps',()=>{
 const models=archiveModelsFor({...freshArchive('sport-stable'),rarityPoolV1:6});
 expect(models).toHaveLength(108);
 const axes=['power','agility','control','endurance'] as const, budget=(p:ReturnType<typeof integerPoolPointsV6>)=>axes.reduce((sum,k)=>sum+p![k],0);
 const slots=[...new Set(models.map(m=>m.slot))],rarities=['common','rare','epic','mythic','legendary','ultra'];
 const counts={one:0,two:0},peaks={power:0,agility:0,control:0,endurance:0};
 const table=RARITY_BUDGET_V6;
 for(const slot of slots){
  const own=models.filter(m=>m.slot===slot);
  for(let r=0;r<6;r++){
   const group=own.filter(m=>rarityPoolModel(m.id)?.rarity===rarities[r]);
   expect(group).toHaveLength(3);
   for(let l=1;l<=5;l++){
    const points=group.map(m=>integerPoolPointsV6(m.id,l)!);
    expect(new Set(points.map(p=>JSON.stringify(p))).size).toBe(3);
    for(const [i,p] of points.entries()){
     expect(budget(p)).toBe(table[r]![l-1]);
     if(slot==='wristband')expect([p.power,p.agility]).toEqual([0,0]);
     if(l>1){const prev=integerPoolPointsV6(group[i]!.id,l-1)!;expect(axes.every(k=>p[k]>=prev[k])).toBe(true);const n=budget(p)-budget(prev);if(n===1)counts.one++;else if(n===2)counts.two++;else throw Error('invalid growth');}
    }
   }
  }
  for(const k of axes)peaks[k]+=Math.max(...own.map(m=>integerPoolPointsV6(m.id,5)![k]));
 }
 expect(counts).toEqual({one:198,two:234});
 expect(peaks).toEqual({power:40,agility:77,control:70,endurance:88});
 expect(gearEnduranceCostFactorV6(0)).toBe(1);expect(gearEnduranceCostFactorV6(88)).toBeCloseTo(.7714,3);
});
it('v6 backup is strictly isolated from ordinary and v1-v5',async()=>{
 const cs=[false,true,2,3,4,5,6].map(n=>make(new MemoryAuthority(),n as false|true|2|3|4|5|6)),s=await Promise.all(cs.map(c=>c.open(start)));
 const names=['normal','normal_six_rarity_test_v1','normal_six_rarity_test_v2','normal_six_rarity_test_v3','normal_six_rarity_test_v4','normal_six_rarity_test_v5','normal_six_rarity_test_v6'];
 const fs=cs.map((c,i)=>careerFiles(c,names[i]!,'test',()=>{},empty)),files=await Promise.all(fs.map(f=>f.save()));
 expect(JSON.parse(files[6]!.text).kind).toBe('padel-rarity-test-career-v6');
 for(let i=0;i<6;i++){expect(cs[i]!.readForeign(s[6]!.row.payload)).toBeNull();expect(cs[6]!.readForeign(s[i]!.row.payload)).toBeNull();expect(fs[i]!.read(files[6]!.text)).toHaveProperty('problem');expect(fs[6]!.read(files[i]!.text)).toHaveProperty('problem');}
 expect(rarityPoolOdds(s[5]!.save.delta.archive!)).toEqual(rarityPoolOdds(s[6]!.save.delta.archive!));expect(rarityPoolDraw(s[5]!.save.delta.archive!,start)).toEqual(rarityPoolDraw(s[6]!.save.delta.archive!,start));
 expect(s[6]!.save.delta.archive?.rarityTargetV1).toEqual(freshRarityTarget());
 expect(careerNoteKey('example',false,6)).toBe('example_six_rarity_test_v6');expect(careerNoteKey('other',false,6)).not.toBe(careerNoteKey('example',false,6));
});
it('real v6 first gear, favorite extra copy, manual upgrade and signed frozen integer kit, permanent-only perk and restore',async()=>{
 const c=make(new MemoryAuthority(),6),control=make(new MemoryAuthority(),5);
 let snap=await c.open(start);await control.open(start);
 let target:NonNullable<typeof snap.save.delta.archive>['owned'][number]|undefined,reward:ArchiveCase|undefined,paid=0,earned=0;
 const read=()=>snap.save.delta.archive!;
 let prePath=process.env.RARITY_V6_PRE,output=process.env.RARITY_V6_EXPORT;
 for(let i=0;i<40&&!reward;i++){
  snap=await play(c,start+i*3_600_000);
  let archive=read();
  if(i===0){
   const old=await play(control,start);expect(snap.save.delta.last?.match.finalScore).toEqual(old.save.delta.last?.match.finalScore);
   expect(archive.cases.map(x=>x.draws)).toEqual(old.save.delta.archive?.cases.map(x=>x.draws));
  }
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
   if(archive.cases.at(-1)!.rarityTarget?.reward&&prePath)writeFileSync(prePath,fileText({career:before.row.payload,notes:{},savedAt:start+i*3_600_000,build:'test'},false,6));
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
 expect(kit.points).toEqual(kitPoints(kitItems(archive)));expect(kit.points.power).toBeCloseTo(smoothGearUnitsV6(rawKitPointsV6(kitItems(archive)).power));expect(validKitLaw(kit)).toBe(true);
 expect(earnedManualCopies(archive.cases).get(target!)).toBeGreaterThan(0);
 const gearEndurance=integerPoolEndurancePoints(kitItems(archive));expect(gearEndurance).toBeGreaterThan(0);
 const proof=make(new MemoryAuthority(),6);await proof.open(start+789);const proofFiles=careerFiles(proof,'proof_six_rarity_test_v6','test',()=>{},empty);const original=proofFiles.read(fileText({career:snap.row.payload,notes:{},savedAt:start,build:'test'},false,6));if('problem'in original)throw Error(original.problem);expect(await proofFiles.restore(original)).toBe(true);const proofSnapshot=await proof.open();
 const prepared=await proof.writeSnapshot(proofSnapshot,{type:'prepare',args:[false,'balanced',undefined,false]},start+39*3_600_000);
 if(prepared.status!=='applied')throw Error('prepare v6');
 const setup=preparedLiveSetup(prepared.snapshot.save.delta,prepared.snapshot.save.rpg)!;
 expect(setup.gearEnduranceV2).toBe(gearEndurance);
 expect(setupBuilds(setup,CONVERGENCE_SCALE).alex?.gearEnduranceV2).toBe(gearEndurance);
 expect(validStaminaCareerSetup({...setup,gearEnduranceV2:gearEndurance+1},CONVERGENCE_SCALE)).toBe(false);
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
 const files=careerFiles(c,'normal_six_rarity_test_v6','test',()=>{},empty),file=await files.save();
 const next=make(new MemoryAuthority(),6);await next.open(start+123);
 const nf=careerFiles(next,'normal_six_rarity_test_v6','test',()=>{},empty),found=nf.read(file.text);
 if('problem'in found)throw Error(found.problem);expect(await nf.restore(found)).toBe(true);expect((await next.open()).save).toEqual(snap.save);
 if(output){writeFileSync(output,file.text);writeFileSync(output+'.metrics.json',JSON.stringify({sets:snap.save.delta.matchSeq,earned,paid,target,reward,manual:manualMergeProgress(archive,target!),kit,gearEndurance,perk:techniqueAccessV1(snap.save.rpg!,'soft_angle')},null,2));}
},240000);

it('full kit exhaustive overlap and smooth conversion stay within prior maximum at every stage',()=>{
 const models=archiveModelsFor({...freshArchive('sport-stable'),rarityPoolV1:6}), slots=[...new Set(models.map(m=>m.slot))], rarities=['common','rare','epic','mythic','legendary','ultra'],axes=['power','agility','control'] as const;
 const kit=(r:number,l:1|2|3|4|5,i:number)=>slots.map((slot,k)=>({id:models.filter(m=>m.slot===slot&&rarityPoolModel(m.id)?.rarity===rarities[r])[Math.floor(i/3**k)%3]!.id,level:l,integerV6:1 as const}));
 const summ=(d:object)=>Object.values(d).reduce((sum:number,x:number)=>sum+x,0);
 const rows=rarities.flatMap((rarity,r)=>[1,5].map(n=>{
  const l=n as 1|5;let total=0,min=Infinity,max=0;
  for(let i=0;i<729;i++){
   const k=kit(r,l,i),raw=rawKitPointsV6(k),physical=kitPoints(k),ui=displayKitPoints(k);
   expect(summ(raw)).toBe(6*RARITY_BUDGET_V6[r]![l-1]!);
   for(const a of axes){expect(ui[a]*2).toBe(raw[a]);expect(physical[a]).toBe(smoothGearUnitsV6(raw[a]));expect(physical[a]).toBeLessThan(20);}
   const all=summ(physical)+smoothGearUnitsV6(raw.endurance);
   expect(all).toBeLessThanOrEqual(39.000001);total+=all;min=Math.min(min,all);max=Math.max(max,all);
   if(l===5&&r<5){const next=kit(r+1,2,i);expect(rawKitPointsV6(next)).toEqual(raw);expect(kitPoints(next)).toEqual(physical);}
  }
  return {rarity,level:l,min,mean:total/729,max};
 }));
 expect(rows[0]!.mean).toBeCloseTo(5.77,2);expect(rows.at(-1)!.mean).toBeCloseTo(38.58,2);
 const naked=courtForm({power:4,agility:6,control:5}),early=courtForm({power:4,agility:6,control:5},0,undefined,undefined,kitPoints(kit(0,1,728))),late=courtForm({power:30,agility:30,control:30},4,undefined,undefined,kitPoints(kit(5,5,728)));
 expect(early.shot).toBeGreaterThan(naked.shot);expect(early.run).toBeGreaterThan(naked.run);expect(early.spread).toBeLessThan(naked.spread);
 if(process.env.RARITY_V6_MODEL)writeFileSync(process.env.RARITY_V6_MODEL,JSON.stringify({rows,naked,early,late},null,2));
});

it.runIf(Boolean(process.env.RARITY_V6_PAIRED))('paired v5 and v6 actual early career tempo on three signed origins', async()=>{
 const origins=[start,start-86_400_000,start-6*86_400_000];
 const rows=[];
 for(const origin of origins){
   const sides=[];
   for(const profile of [5,6] as const){
    const c=make(new MemoryAuthority(),profile);let s=await c.open(origin);
    let firstBuy:number|undefined,firstUpgrade:number|undefined,title:number|undefined;
    let target:NonNullable<typeof s.save.delta.archive>['owned'][number]|undefined;
    let bought=0;
    for(let i=0;i<16;i++){
     s=await play(c,origin+i*3_600_000);let a=s.save.delta.archive!;
     if(title===undefined&&s.save.delta.cleared>0)title=i+1;
     if(!target){target=a.owned.find(id=>rarityPoolModel(id)?.rarity==='common');if(target){
       const pin=await c.writeSnapshot(s,{type:'rarity-target',id:target,revision:a.revision},origin+i*3_600_000);if(pin.status!=='applied')throw Error('pin');s=pin.snapshot;a=s.save.delta.archive!;
     }}
     for(const id of a.owned){const model=rarityPoolModel(id)!;if(!a.equipped[model.slot]){
       const equip=await c.writeSnapshot(s,{type:'equip',model:id},origin+i*3_600_000);if(equip.status!=='applied')throw Error('equip');s=equip.snapshot;a=s.save.delta.archive!;
     }}
     while(a.ppHalf>=2*RARITY_POOL_PRICE){const paid=await c.writeSnapshot(s,{type:'buy'},origin+i*3_600_000);if(paid.status!=='applied')throw Error('buy');s=paid.snapshot;a=s.save.delta.archive!;bought++;firstBuy??=i+1;}
     if(target&&firstUpgrade===undefined&&manualMergeProgress(a,target).ready){const up=await c.writeSnapshot(s,{type:'manual-merge-upgrade',id:target,level:1,revision:a.revision},origin+i*3_600_000);if(up.status!=='applied')throw Error('upgrade');s=up.snapshot;firstUpgrade=i+1;a=s.save.delta.archive!;}
    }
    const a=s.save.delta.archive!;sides.push({profile,sets:s.save.delta.matchSeq,wins:s.save.delta.wins,cleared:s.save.delta.cleared,title,firstBuy,firstUpgrade,bought,cases:a.cases.length,earned:a.cases.length-bought,ppHalf:a.ppHalf,kit:a.equipped});
   }
   rows.push({origin,sides});
   writeFileSync(process.env.RARITY_V6_PAIRED!,JSON.stringify(rows,null,2));
 }
},360000);
