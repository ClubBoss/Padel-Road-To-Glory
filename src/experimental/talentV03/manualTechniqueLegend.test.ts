import {expect,it} from 'vitest';
import type {TechniqueIdV1,TechniqueLoadoutV1} from '../athleteMastery9/techniqueRegistryV1';
import {manualTechniqueLegend} from './ordinaryTechniqueCopy';
const load=(ids:TechniqueIdV1[]):TechniqueLoadoutV1=>({profile:'ordinary-techniques-v1',active:ids.sort().map(id=>({id,tier:1}))});
it('combines all eligible manual gestures instead of replacing one with another',()=>{
  const mixed=load(['soft_angle','glass_counter','flat_drive']);
  const en=manualTechniqueLegend(6,mixed,false,false);
  expect(en?.short).toContain('↖↗');
  expect(en?.short).toContain('↑');
  expect(en?.short).toContain('↓ Lob');
  expect(en?.help).toContain('glass');
  expect(en?.help).toContain('drive');
  expect(en?.help).toContain('volley');
  const ru=manualTechniqueLegend(6,mixed,false,true);
  expect(ru?.help).toContain('стекла');
  expect(ru?.help).toContain('драйв');
  expect(ru?.help).toContain('с лёта');
});
it('keeps independent manual modes scoped and never teaches net rush as manual',()=>{
  expect(manualTechniqueLegend(6,load(['net_rush']),false,false)).toBeUndefined();
  expect(manualTechniqueLegend(3,load(['flat_drive']),false,false)).toBeUndefined();
  expect(manualTechniqueLegend(4,load(['glass_counter','flat_drive']),false,false)?.help).not.toContain('drive');
  expect(manualTechniqueLegend(5,load(['soft_angle']),false,false)).toBeUndefined();
  expect(manualTechniqueLegend(6,load(['soft_angle']),true,false)).toBeUndefined();
  expect(manualTechniqueLegend(6,load(['overhead_finish']),false,false)?.help).toContain('overhead');
});
