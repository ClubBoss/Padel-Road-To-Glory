import { writeFileSync } from 'node:fs';
import { expect,it } from 'vitest';
import { MemoryAuthority } from './authority';
import { validArchive, archiveTier, archivePrice, archiveModel } from '../bplus/archive';
import { manualMergeProgress } from '../bplus/manualMerge';
import { make, start, play, guardRarityExportPaths } from './rarityPoolAuthorityFixture';

guardRarityExportPaths();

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
