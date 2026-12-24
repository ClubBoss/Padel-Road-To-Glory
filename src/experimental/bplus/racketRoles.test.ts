import {expect,it} from 'vitest';
import {masteryLoadoutBonus,masteryLevel} from './equipmentMastery';
import type {ArchiveCase,ModelId} from './archive';
import {ARCHIVE_MODELS,archiveFamilyId,archiveModel,archiveModelsFor,freshArchive,racketRoleOf} from './archive';
it('gives each of the 14 racket families two independent model identities, never a stronger total budget',()=>{
 const p={...freshArchive('sport-stable'),racketRolesV1:1 as const};
 const all=archiveModelsFor(p);
 expect(all).toHaveLength(98); expect(archiveModelsFor()).toBe(ARCHIVE_MODELS);
 for(const base of ARCHIVE_MODELS.filter(m=>m.slot==='racket')){
   const pair=all.filter(m=>archiveFamilyId(m.id)===base.id);
   expect(pair.map(m=>racketRoleOf(m.id))).toEqual(['drive','precision']);
   for(const m of pair){expect(archiveModel(m.id)).toBe(m);expect(m.bonus.power+m.bonus.control).toBeCloseTo(base.bonus.power+base.bonus.control,10);}
   expect(pair[0]!.bonus.power).toBeGreaterThan(pair[1]!.bonus.power);
 }
});

it('transfers the same rounded Mastery budget between axes, independently at every level',()=>{
  const p={...freshArchive('sport-stable'),racketRolesV1:1 as const,equipmentMastery:1 as const};
  const b=(id:ModelId)=>archiveModel(id).bonus;
  for(const model of archiveModelsFor(p).filter(m=>m.slot==='racket'))for(const copies of [0,1,3,6,10,13]){
    const family=archiveFamilyId(model.id);
    const cases=(id:ModelId):ArchiveCase[]=>Array.from({length:copies},(_,i)=>({kind:'sport',tier:model.tier,
      seq:i+1,draws:[{id,duplicate:true}],cashCents:25,ppHalf:0,masteryChest:{version:1,bonusPpHalf:0,pricePpHalf:24}}));
    const role=masteryLoadoutBonus({...p,cases:cases(model.id)},{racket:model.id},b);
    const neutral=masteryLoadoutBonus({...freshArchive('sport-stable'),equipmentMastery:1,cases:cases(family)},{racket:family},b);
    expect(role.power+role.control,model.id+' '+masteryLevel(copies)).toBe(neutral.power+neutral.control);
    expect(role.agility).toBe(neutral.agility);
  }
});
