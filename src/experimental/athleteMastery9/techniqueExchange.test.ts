import {expect,it} from 'vitest';
import {freshRpg,availableSp,techniqueEquippedCountV1,techniqueEquippedV1,techniqueLearnedV1,type RpgState} from '../../lib/legacies/progression';
import {exchangeKnownTechnique} from './techniqueExchange';
import {TECHNIQUE_PROFILE_V1} from './techniqueRegistryV1';

const onePoint:RpgState={...freshRpg(),xp:160,ranks:{power:3,agility:2,control:2,endurance:0},sets:1,earnedSets:['ordinary'],
  techniqueProfileV1:TECHNIQUE_PROFILE_V1,athleteDevelopmentV1:3,techniqueOrdinaryMatch:'ordinary',
  learnedAngle:true,learnedTechniqueIdsV1:['flat_drive'],activeTechniqueIdsV1:['flat_drive']};
it('trades the occupied point directly for a known eligible move without changing knowledge, permanent build or resources',()=>{
  expect(availableSp(onePoint)).toBe(0);
  const next=exchangeKnownTechnique(onePoint,'flat_drive','soft_angle');
  expect(techniqueEquippedV1(next,'soft_angle')).toBe(true);
  expect(techniqueEquippedV1(next,'flat_drive')).toBe(false);
  expect(techniqueLearnedV1(next,'flat_drive')).toBe(true);
  expect(availableSp(next)).toBe(0);
  expect(techniqueEquippedCountV1(next)).toBe(1);
  expect(exchangeKnownTechnique(next,'soft_angle','flat_drive')).toEqual(onePoint);
  expect(exchangeKnownTechnique(next,'flat_drive','soft_angle')).toBe(next);
});
it('cannot spend a slot for an unknown, ineligible, planned or already equipped receiver, or discard the old move on failure',()=>{
  for(const r of [onePoint,{...onePoint,learnedAngle:false},{...onePoint,ranks:{...onePoint.ranks,control:0}},
      {...onePoint,techniqueOrdinaryMatch:undefined},{...onePoint,athleteDevelopmentV1:1 as const}]) {
    const to=r===onePoint?'reset_lob':'soft_angle';
    expect(exchangeKnownTechnique(r,'flat_drive',to)).toBe(r);
    expect(exchangeKnownTechnique(r,'net_rush','soft_angle')).toBe(r);
    expect(exchangeKnownTechnique(r,'flat_drive','flat_drive')).toBe(r);
  }
});
it('exchanges at the three-slot ceiling without opening a fourth slot or charging another point',()=>{
  const full:RpgState={...onePoint,xp:3000,ranks:{power:2,agility:2,control:1,endurance:0},learnedNetRush:true,
    activeNetRush:true,activeAngle:true,learnedTechniqueIdsV1:['flat_drive','overhead_finish']};
  expect(techniqueEquippedCountV1(full)).toBe(3);
  const next=exchangeKnownTechnique(full,'net_rush','overhead_finish');
  expect(techniqueEquippedCountV1(next)).toBe(3);
  expect(availableSp(next)).toBe(availableSp(full));
  expect(next.ranks).toEqual(full.ranks);
  expect(techniqueEquippedV1(next,'overhead_finish')).toBe(true);
  expect(techniqueLearnedV1(next,'net_rush')).toBe(true);
});
