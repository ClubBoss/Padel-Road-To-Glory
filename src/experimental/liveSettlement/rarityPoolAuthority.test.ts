import { expect,it } from 'vitest';
import { MemoryAuthority } from './authority';
import { CANDIDATE_SLOT, encodeCandidate } from './candidateSave';
import { careerFiles } from './careerFile';
import { validArchive, archivePurchaseAllowed, archiveTier, archiveModelsFor, freshArchive } from '../bplus/archive';
import { rarityPoolDraw, rarityPoolOdds, RARITY_POOL_ORDER, rarityPoolModel, RARITY_POOL_PRICE,rarityPoolPaidBonus,rarityPoolMisses } from '../bplus/rarityPool';
import { itemPoints } from '../bplus/kitPoints';
import { make, start, empty, play } from './rarityPoolAuthorityFixture';

// Short, independent catalogue/backup/receipt/pity checks. The three real
// 36-set careers live in separate specs so CI can schedule them independently.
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
