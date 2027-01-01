import {expect,it} from 'vitest';
import {previewKit} from './GearCourtPreview';
import {rarityPoolModels} from '../bplus/rarityPool';
import type {ArchiveLoadout,ArchiveProgress} from '../bplus/archive';
it('each of the 108 L1 models previews only its exact native slot, never mutates the worn kit',()=>{
 const current:ArchiveLoadout=Object.freeze({});
 const worn=Object.freeze({...current,...Object.fromEntries(rarityPoolModels.filter(m=>m.rarity==='common').map(m=>[m.slot,m.id]))}) as ArchiveLoadout;
 const original=JSON.stringify(worn);
 for(const model of rarityPoolModels){
  const next=previewKit(worn,model.id);
  expect(next[model.slot]).toBe(model.id);
  for(const [slot,id] of Object.entries(worn))if(slot!==model.slot)expect(next[slot as keyof ArchiveLoadout]).toBe(id);
  expect(next).not.toBe(worn);
  expect(JSON.stringify(worn)).toBe(original);
 }
});

import {freshArchive} from '../bplus/archive';
import {gearPreviewLevels} from './gearPreviewLevels';
it('isolated preview derives claimed visual levels, preserves other slots, and unowned/hidden selection stays I',()=>{
 const racket='r:racket:common:drive',shoes='r:shoes:common:sprint',other='r:racket:ultra:drive';
 const archive:ArchiveProgress={...freshArchive('sport-stable'),owned:[racket,shoes],equipped:{racket,shoes},manualMergeV1:{version:1,claims:[
  {id:racket,level:5,caseCount:20,matchSeq:20,revision:21},
  {id:shoes,level:3,caseCount:20,matchSeq:20,revision:22}
 ]}};
 const before=JSON.stringify(archive);
 expect(gearPreviewLevels(archive,[],racket,true)).toEqual([{id:racket,level:5},{id:shoes,level:3}]);
 expect(gearPreviewLevels(archive,[],other,false)).toEqual([{id:other,level:1},{id:shoes,level:3}]);
 expect(gearPreviewLevels(archive,[],racket,false)).toEqual([{id:racket,level:1},{id:shoes,level:3}]);
 expect(JSON.stringify(archive)).toBe(before);
});
