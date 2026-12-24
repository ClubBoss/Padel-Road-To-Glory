import {expect,it} from 'vitest';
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
