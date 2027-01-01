import {expect,it} from 'vitest';
import {previewKit} from './GearCourtPreview';
import {rarityPoolModels} from '../bplus/rarityPool';
import type {ArchiveLoadout} from '../bplus/archive';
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
