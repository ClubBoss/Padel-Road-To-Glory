import { writeFileSync } from 'node:fs';
import { expect,it } from 'vitest';
import { careerOptions } from '../../../scripts/economy-pilot/playable';
import { incExtension } from '../incrementalV02/extension';
import { CONVERGENCE_SCALE } from '../livePractice/sportingSetup';
import { canPlayChampion } from '../w19/deltaEngine';
import { MemoryAuthority } from './authority';
import { CandidateCareer } from './candidateCareer';
import { CANDIDATE_SLOT, encodeCandidate } from './candidateSave';
import { careerFiles } from './careerFile';
import { preparedLiveSetup } from './deltaAdapter';
import { LiveMatchRecorder } from './record';
import { validArchive, archivePurchaseAllowed, archiveTier, archiveModelsFor, freshArchive, archivePrice, archiveModel } from '../bplus/archive';
import { rarityPoolDraw, rarityPoolOdds, RARITY_POOL_ORDER, rarityPoolModel, RARITY_POOL_PRICE,rarityPoolPaidBonus,rarityPoolMisses } from '../bplus/rarityPool';
import { manualMergeProgress } from '../bplus/manualMerge';
import { itemPoints } from '../bplus/kitPoints';
const make=(a:MemoryAuthority,pool:boolean|2)=>new CandidateCareer(a,true,true,
 incExtension('phase2-200',2,'rpg3',true,true,true,false,true,false,true),true,false,{
 ...careerOptions,economyPilot:true,incremental3:true,upgradeTarget:2,a633Career:2,clubRevisit:true,premiumJourney:3,controlJourney:true,visionLongTerm:7,rankedRosterPolicy:2,partnerGrowthV1:1,
 unifiedPremiumTestV1:1,unifiedCareerWorldV1:1,club4ChangeoverV1:1,racketRolesV1:1,rarityOverlapV1:1,worldDrawV1:1,regionalRotationV1:1,manualServiceCareer:6,clubSeasonV1:1,
 ...(pool?{rarityPoolV1:pool===2?2 as const:1 as const}:{})
 });
// Keep the signed Auto fixture seed identical in local and UTC CI time zones.
const start=Date.UTC(2026,11,28,8);
const empty=()=>({length:0,key:()=>null,getItem:()=>null,setItem:()=>{},removeItem:()=>{}});
async function play(c:CandidateCareer,at:number){
 const current=await c.open();
 const ready=await c.writeSnapshot(current,{type:'prepare',args:[current.save.delta.cleared<4&&canPlayChampion(current.save.delta),'balanced',undefined,false]},at);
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
it('native 72 exact gear models use all six rarity bands; equal-budget distinct roles, cap 6',()=>{
 const a={...freshArchive('sport-stable'),rarityPoolV1:1 as const};
 const m=archiveModelsFor(a);
 expect(m.length).toBe(72);
 expect(new Set(m.map(x=>rarityPoolModel(x.id)?.rarity))).toEqual(new Set(RARITY_POOL_ORDER));
 for(const x of m){
   const points=itemPoints({id:x.id,level:5});for(const axis of Object.values(points))expect(Number.isFinite(axis)).toBe(true);
 }
 const odds=rarityPoolOdds(a);
 expect(odds).toEqual({common:69,rare:18,epic:7,mythic:5.5,legendary:.45,ultra:.05});
 let early=false;
 for(let seed=0;seed<20000;seed++)if(rarityPoolModel(rarityPoolDraw(a,seed).id)?.rarity==='ultra'){early=true;break;}
 expect(early).toBe(true);
});
it('isolates real fresh careers and reciprocal backup, including repackaging rejection',async()=>{
 const a=new MemoryAuthority(),b=new MemoryAuthority(),normal=make(a,false),test=make(b,true);
 const n=await normal.open(start),p=await test.open(start+1);
 expect(p.save.delta.archive?.rarityPoolV1).toBe(1);expect(n.save.delta.archive?.rarityPoolV1).toBeUndefined();
 expect(normal.readForeign(p.row.payload)).toBeNull();expect(test.readForeign(n.row.payload)).toBeNull();
 const nf=careerFiles(normal,'normal','test',()=>{},empty),tf=careerFiles(test,'normal_six_rarity_test_v1','test',()=>{},empty),nc=await nf.save(),tc=await tf.save();
 expect(JSON.parse(tc.text).kind).toBe('padel-rarity-test-career');
 expect(tf.read(nc.text)).toHaveProperty('problem');expect(nf.read(tc.text)).toHaveProperty('problem');
 expect(nf.read(JSON.stringify({...JSON.parse(tc.text),kind:'padel-career'}))).toHaveProperty('problem');
 expect(tf.read(JSON.stringify({...JSON.parse(nc.text),kind:'padel-rarity-test-career'}))).toHaveProperty('problem');
 const third=make(new MemoryAuthority(),true);await third.open(start+2);
 const cf=careerFiles(third,'normal_six_rarity_test_v1','test',()=>{},empty),found=cf.read(tc.text);
 if('problem' in found)throw Error(found.problem);
 expect(await cf.restore(found)).toBe(true);expect((await third.open()).save).toEqual(p.save);
 expect(await a.read(CANDIDATE_SLOT)).toEqual(n.row);
});
it('real signed Auto set stays sport-identical before any gear; native receipts and backup replay reject alteration',async()=>{
 const a=new MemoryAuthority(),b=new MemoryAuthority(),normal=make(a,false),test=make(b,true);
 const oldStart=await normal.open(start),poolStart=await test.open(start);
 expect(oldStart.save.rarityPoolEnrolledV1).toBeUndefined();expect(oldStart.save.delta.archive?.rarityPoolV1).toBeUndefined();
 expect(poolStart.save.rarityPoolEnrolledV1).toBeUndefined();expect(poolStart.save.delta.archive?.rarityPoolV1).toBe(1);
 const n=await play(normal,start),p=await play(test,start);
 expect(n.save.delta.last?.match.finalScore).toEqual(p.save.delta.last?.match.finalScore);
 expect(n.save.delta.last?.match.winner).toEqual(p.save.delta.last?.match.winner);
 expect(n.save.delta.athlete.economy.cashCents).toEqual(p.save.delta.athlete.economy.cashCents);
 expect(n.save.delta.archive?.ppHalf).toEqual(p.save.delta.archive?.ppHalf);
 expect(validArchive(p.save.delta)).toBe(true);
 expect(p.save.delta.archive?.cases.map(c=>c.ppHalf)).toEqual(n.save.delta.archive?.cases.map(c=>c.ppHalf));
 expect(p.save.delta.archive?.cases.map(c=>c.cashCents)).toEqual(n.save.delta.archive?.cases.map(c=>c.cashCents));
 const archive=p.save.delta.archive!;
 if(!archive.cases.length)throw Error('fixture first set did not earn case');
 expect(archive.cases.every(c=>c.draws.every(x=>rarityPoolModel(x.id)))).toBe(true);
 const forged={...p.save,delta:{...p.save.delta,archive:{...archive,ppHalf:archive.ppHalf+2*RARITY_POOL_PRICE}}};
 expect(test.readForeign(encodeCandidate(forged))).toBeNull();
 expect(archivePurchaseAllowed(p.save.delta,archiveTier(p.save.delta.cleared),{kind:'sport'},archive.revision)).toBe(archive.ppHalf>=2*RARITY_POOL_PRICE);
 expect(archivePurchaseAllowed(p.save.delta,archiveTier(p.save.delta.cleared),{kind:'sport'},archive.revision+1)).toBe(false);
});

it('plays a genuine thirty-six-set career, spends only affordable PP, equips new models and claims real duplicates once',async()=>{
 const c=make(new MemoryAuthority(),true);let snap=await c.open(start);
 let buys=0,upgrades=0,purchases=0;
 for(let i=0;i<36;i++){
   snap=await play(c,start+i*3_600_000);
   let archive=snap.save.delta.archive!;
   while(archive.ppHalf>=2*RARITY_POOL_PRICE){
     const prior=archive.ppHalf,receiptCount=archive.cases.length;
     const purchased=await c.writeSnapshot(snap,{type:'buy'});
     expect(purchased.status).toBe('applied');if(purchased.status!=='applied')throw Error('buy');
     snap=purchased.snapshot;archive=snap.save.delta.archive!;
     const latest=archive.cases.at(-1)!;
     expect(latest.kind).toBe('sport');expect(latest.masteryChest?.pricePpHalf).toBe(2*RARITY_POOL_PRICE);
     expect(archive.ppHalf).toBe(prior+latest.ppHalf);expect(archive.cases.length).toBe(receiptCount+1);
     buys++;purchases+=latest.masteryChest!.pricePpHalf;
   }
   for(const id of archive.owned){
     const old=archive.equipped[rarityPoolModel(id)!.slot];
     if(!old){
       const result=await c.writeSnapshot(snap,{type:'equip',model:id});expect(result.status).toBe('applied');
       if(result.status==='applied')snap=result.snapshot;
       archive=snap.save.delta.archive!;
     }
     const merge=manualMergeProgress(archive,id);
     if(merge.ready){
       const prior=snap;
       const action={type:'manual-merge-upgrade' as const,id,level:merge.level,revision:archive.revision};
       const r=await c.writeSnapshot(snap,action);expect(r.status).toBe('applied');if(r.status!=='applied')throw Error('upgrade');
       snap=r.snapshot;archive=snap.save.delta.archive!;upgrades++;
       expect(manualMergeProgress(archive,id).level).toBe(merge.level+1);
       expect((await c.writeSnapshot(prior,action)).status).not.toBe('applied');
     }
   }
   expect(validArchive(snap.save.delta)).toBe(true);
   expect((await c.open()).save).toEqual(snap.save);
 }
 expect(snap.save.delta.matchSeq).toBe(36);
 expect(purchases).toBe(buys*2*RARITY_POOL_PRICE);
 expect(buys).toBeGreaterThan(0);expect(upgrades).toBeGreaterThan(0);
},240000);

it('108 catalogue adds a third balanced variant without changing v1 or old career files; real paid bonus independent of chapter and intervening earned receipts',async()=>{
 const v1={...freshArchive('sport-stable'),rarityPoolV1:1 as const},v2={...freshArchive('sport-stable'),rarityPoolV1:2 as const};
 expect(archiveModelsFor(v1)).toHaveLength(72);expect(archiveModelsFor(v2)).toHaveLength(108);
 for(const slot of ['racket','shoes','jersey','shorts','overgrip','wristband'] as const)for(const rarity of RARITY_POOL_ORDER){
  const group=archiveModelsFor(v2).filter(m=>m.slot===slot&&rarityPoolModel(m.id)?.rarity===rarity);
  expect(group).toHaveLength(3);
  const axes=['power','agility','control'] as const;
  for(const a of group)for(const b of group)if(a!==b){
    const x=itemPoints({id:a.id,level:5}),y=itemPoints({id:b.id,level:5});
    expect(axes.some(k=>x[k]>y[k])).toBe(true);expect(axes.some(k=>x[k]<y[k])).toBe(true);
    // Mathematical axis budgets are equal; preserve v1's exact historical hundredth-point rounding.
    const va=rarityPoolModel(a.id)!.vector,vb=rarityPoolModel(b.id)!.vector;
    expect(axes.reduce((n,k)=>n+Math.round(va[k]*100),0)).toBe(axes.reduce((n,k)=>n+Math.round(vb[k]*100),0));
    expect(Math.abs(axes.reduce((n,k)=>n+x[k]-y[k],0))).toBeLessThanOrEqual(.01000001);
  }
 }
 const normal=make(new MemoryAuthority(),false),one=make(new MemoryAuthority(),true),two=make(new MemoryAuthority(),2);
 const [n,o,t]=await Promise.all([normal.open(start),one.open(start+1),two.open(start+2)]);
 expect(t.save.delta.archive?.rarityPoolV1).toBe(2);
 expect(normal.readForeign(t.row.payload)).toBeNull();expect(one.readForeign(t.row.payload)).toBeNull();expect(two.readForeign(o.row.payload)).toBeNull();expect(two.readForeign(n.row.payload)).toBeNull();
 const f2=careerFiles(two,'normal_six_rarity_test_v2','test',()=>{},empty),f1=careerFiles(one,'normal_six_rarity_test_v1','test',()=>{},empty);
 const c2=await f2.save(),c1=await f1.save();
 expect(JSON.parse(c2.text).kind).toBe('padel-rarity-test-career-v2');
 expect(f1.read(c2.text)).toHaveProperty('problem');expect(f2.read(c1.text)).toHaveProperty('problem');
 expect(f2.read(c2.text)).not.toHaveProperty('problem');
 const seen=new Set<string>();
 for(let seed=0;seed<2000;seed++){const d=rarityPoolDraw(v2,seed);seen.add(d.id);}
 expect([...seen].some(id=>rarityPoolModel(id)?.catalogueVersion===2)).toBe(true);
 let refunds=0;
 for(let seed=1;seed<=100;seed++){
   const budgets=[3,10,17,31,45,51,57,87,108,136,161,177];
   const settle=(wait:boolean)=>{
     let balance=0,prior=0,paid=0,rebate=0;
     const cases:typeof v2.cases=[];
     for(let i=0;i<budgets.length;i++){
       balance+=budgets[i]-prior;prior=budgets[i];
       cases.push({kind:'daily',seq:i+1,day:i+1,tier:(i<4?1:i<8?2:4),draws:[],ppHalf:0,cashCents:0});
       if(!wait||i===budgets.length-1)while(balance>=RARITY_POOL_PRICE){
         const bonus=rarityPoolPaidBonus({cases},seed);expect(bonus.cashCents).toBe(25);
         balance-=RARITY_POOL_PRICE-bonus.bonusPpHalf/2;paid++;rebate+=bonus.bonusPpHalf/2;
         cases.push({kind:'sport',seq:i+1,tier:i<4?1:i<8?2:4,draws:[],ppHalf:bonus.bonusPpHalf-2*RARITY_POOL_PRICE,cashCents:25});
       }
     }
     return {balance,paid,rebate};
   };
   const now=settle(false),later=settle(true);expect(now).toEqual(later);refunds+=now.rebate;
 }
 expect(refunds).toBeGreaterThan(0);
});
it('actual native 108 career: earned daily/title, fixed purchase receipts, manual upgrades and worn gear survive signed replay',async()=>{
 const c=make(new MemoryAuthority(),2);let snap=await c.open(start);
 let buys=0,upgrades=0,thirdRoles=0;
 for(let i=0;i<36;i++){
   snap=await play(c,start+i*3_600_000);
   let archive=snap.save.delta.archive!;
   while(archive.ppHalf>=2*RARITY_POOL_PRICE){
     const before=archive.ppHalf;
     const purchase=await c.writeSnapshot(snap,{type:'buy'});
     expect(purchase.status).toBe('applied');if(purchase.status!=='applied')throw Error('purchase');
     snap=purchase.snapshot;archive=snap.save.delta.archive!;
     const latest=archive.cases.at(-1)!;
     expect(latest.kind).toBe('sport');expect(latest.cashCents).toBe(25);expect(latest.masteryChest?.pricePpHalf).toBe(2*RARITY_POOL_PRICE);
     expect([0,2]).toContain(latest.masteryChest?.bonusPpHalf);expect(archive.ppHalf).toBe(before+latest.ppHalf);buys++;
   }
   for(const id of archive.owned){
     const model=rarityPoolModel(id)!;
     const old=archive.equipped[model.slot];
     if(!old||model.catalogueVersion===2&&rarityPoolModel(old)?.catalogueVersion!==2){
       const equip=await c.writeSnapshot(snap,{type:'equip',model:id});
       expect(equip.status).toBe('applied');if(equip.status==='applied')snap=equip.snapshot;
       archive=snap.save.delta.archive!;
     }
     const merge=manualMergeProgress(archive,id);
     if(merge.ready){
       const r=await c.writeSnapshot(snap,{type:'manual-merge-upgrade',id,level:merge.level,revision:archive.revision});
       expect(r.status).toBe('applied');if(r.status==='applied')snap=r.snapshot;
       archive=snap.save.delta.archive!;upgrades++;
     }
   }
   thirdRoles=archive.owned.filter(id=>rarityPoolModel(id)?.catalogueVersion===2).length;
   expect(validArchive(snap.save.delta)).toBe(true);expect((await c.open()).save).toEqual(snap.save);
 }
 const a=snap.save.delta.archive!,metrics={sets:snap.save.delta.matchSeq,wins:snap.save.delta.wins,titles:snap.save.delta.cleared,cases:a.cases.length,buys,upgrades,thirdRoles,pp:a.ppHalf/2,owned:a.owned.length,equipped:Object.keys(a.equipped).length};
 const output=process.env.RARITY_TEST_EXPORT_108;
 if(output){const file=await careerFiles(c,'normal_six_rarity_test_v2','test',()=>{},empty).save();writeFileSync(output,file.text);writeFileSync(output+'.metrics.json',JSON.stringify(metrics,null,2));}
 expect(buys).toBeGreaterThan(0);expect(upgrades).toBeGreaterThan(0);expect(thirdRoles).toBeGreaterThan(0);
},240000);

it('matched ordinary 36-set baseline with same seed, lawful title choice, first model per empty slot, manual claim policy and native current-series price',async()=>{
 const c=make(new MemoryAuthority(),false);let snap=await c.open(start);
 let buys=0,upgrades=0;
 for(let i=0;i<36;i++){
   snap=await play(c,start+i*3_600_000);
   let archive=snap.save.delta.archive!;
   while(archive.ppHalf>=2*archivePrice(archiveTier(snap.save.delta.cleared),{kind:'sport'},archive)){
     const r=await c.writeSnapshot(snap,{type:'buy'});expect(r.status).toBe('applied');if(r.status!=='applied')throw Error('buy');
     snap=r.snapshot;archive=snap.save.delta.archive!;buys++;
   }
   for(const id of archive.owned){
     const slot=archiveModel(id).slot;
     if(!archive.equipped[slot]){
       const r=await c.writeSnapshot(snap,{type:'equip',model:id});expect(r.status).toBe('applied');if(r.status==='applied')snap=r.snapshot;
       archive=snap.save.delta.archive!;
     }
     const m=manualMergeProgress(archive,id);
     if(m.ready){
       const r=await c.writeSnapshot(snap,{type:'manual-merge-upgrade',id,level:m.level,revision:archive.revision});
       expect(r.status).toBe('applied');if(r.status==='applied')snap=r.snapshot;archive=snap.save.delta.archive!;upgrades++;
     }
   }
   expect(validArchive(snap.save.delta)).toBe(true);expect((await c.open()).save).toEqual(snap.save);
 }
 const a=snap.save.delta.archive!,metrics={sets:snap.save.delta.matchSeq,wins:snap.save.delta.wins,titles:snap.save.delta.cleared,cases:a.cases.length,buys,upgrades,pp:a.ppHalf/2,owned:a.owned.length,equipped:Object.keys(a.equipped).length};
 expect(metrics.sets).toBe(36);const output=process.env.RARITY_BASELINE_METRICS;
 if(output)writeFileSync(output,JSON.stringify(metrics,null,2));
},240000);

it('native pool pity carries across daily, title and paid draws, retains natural Ultra and max item budget',()=>{
 for(const version of [1,2] as const){
   const start={...freshArchive('sport-stable'),rarityPoolV1:version};
   for(let seed=1;seed<=64;seed++){
     let p=start;
     for(let i=0;i<90;i++){
       const misses=rarityPoolMisses(p),d=rarityPoolDraw(p,seed),rarity=rarityPoolModel(d.id)!.rarity;
       if(misses===29)expect(['legendary','ultra']).toContain(rarity);
       expect(rarityPoolOdds(p).ultra).toBe(.05);
       const source=i%3===0?{kind:'sport' as const}:i%3===1?{kind:'daily' as const,day:1}:{kind:'earned' as const,milestone:'test-receipt'};
       p={...p,owned:d.duplicate?p.owned:[...p.owned,d.id],cases:[...p.cases,{...source,seq:i+1,tier:1,draws:[d],ppHalf:0,cashCents:0}]};
       expect(rarityPoolMisses(p)).toBe(rarity==='legendary'||rarity==='ultra'?0:Math.min(29,misses+1));
     }
   }
 }
 const p={...freshArchive('sport-stable'),rarityPoolV1:2 as const};
 const models=archiveModelsFor(p);
 for(const m of models){
  const info=rarityPoolModel(m.id)!;
  const index=RARITY_POOL_ORDER.indexOf(info.rarity),sum=(level:1|5,id=m.id)=>Object.values(itemPoints({id,level})).reduce((n,x)=>n+x,0);
  if(index<5){
    const next=models.find(x=>x.slot===m.slot&&rarityPoolModel(x.id)?.role===info.role&&rarityPoolModel(x.id)?.rarity===RARITY_POOL_ORDER[index+1])!;
    expect(sum(5)).toBeCloseTo(sum(1,next.id),8);
  }else expect(sum(5)/sum(1)).toBeCloseTo(1.2,8);
 }
});
