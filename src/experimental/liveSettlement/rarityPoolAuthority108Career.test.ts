import { writeFileSync } from 'node:fs';
import { expect,it } from 'vitest';
import { MemoryAuthority } from './authority';
import { careerFiles } from './careerFile';
import { validArchive } from '../bplus/archive';
import { rarityPoolModel, RARITY_POOL_PRICE } from '../bplus/rarityPool';
import { manualMergeProgress } from '../bplus/manualMerge';
import { make, start, empty, play, guardRarityExportPaths } from './rarityPoolAuthorityFixture';

guardRarityExportPaths();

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
