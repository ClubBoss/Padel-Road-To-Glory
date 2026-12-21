import { describe, expect, it } from 'vitest';
import { TECHNIQUE_IDS_V1, TECHNIQUE_PROFILE_V1, TECHNIQUE_REQUIREMENTS_V1, techniqueAdmittedV1, techniqueTierV1, validTechniqueLoadoutV1 } from './techniqueRegistryV1';

describe('the versioned ordinary technique registry',()=>{
  it('only admits named moves; hybrid effect follows the weaker permanent required rank',()=>{
    expect(TECHNIQUE_IDS_V1).toHaveLength(7);
    expect(techniqueAdmittedV1('fast_winner')).toBe(false);
    expect(techniqueAdmittedV1('reset_lob')).toBe(false);
    expect(techniqueAdmittedV1('patient_bandeja')).toBe(false);
    expect(TECHNIQUE_REQUIREMENTS_V1.glass_counter).toEqual({agility:2,endurance:2});
    expect(techniqueTierV1('overhead_finish',axis=>axis==='power'?5:1)).toBeUndefined();
    expect(techniqueTierV1('overhead_finish',axis=>axis==='power'?5:2)).toBe(1);
    expect(techniqueTierV1('flat_drive',()=>5)).toBe(3);
  });
  it('validates persisted setup shape, canonical order and actual limited loadout',()=>{
    const p=(active:unknown)=>({profile:TECHNIQUE_PROFILE_V1,active});
    expect(validTechniqueLoadoutV1(p([]))).toBe(true);
    const flat={id:'flat_drive',tier:1}, net={id:'net_rush',tier:2}, angle={id:'soft_angle',tier:1}, glass={id:'glass_counter',tier:1};
    expect(validTechniqueLoadoutV1(p([flat,net,angle]))).toBe(true);
    for(const active of [[net,flat],[flat,flat],[flat,glass,net,angle],[{id:'unknown',tier:1}],[{id:'reset_lob',tier:1}],[{id:'patient_bandeja',tier:1}],[{...flat,tier:0}],[{...flat,rank:2}]])
      expect(validTechniqueLoadoutV1(p(active))).toBe(false);
    expect(validTechniqueLoadoutV1({...p([flat]),unapproved:true})).toBe(false);
    expect(validTechniqueLoadoutV1({profile:'legacy',active:[]})).toBe(false);
  });
});
