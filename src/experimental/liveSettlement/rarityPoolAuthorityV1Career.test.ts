import { expect,it } from 'vitest';
import { MemoryAuthority } from './authority';
import { validArchive } from '../bplus/archive';
import { rarityPoolModel, RARITY_POOL_PRICE } from '../bplus/rarityPool';
import { manualMergeProgress } from '../bplus/manualMerge';
import { make, start, play } from './rarityPoolAuthorityFixture';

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
