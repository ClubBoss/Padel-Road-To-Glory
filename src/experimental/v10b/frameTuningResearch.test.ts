import { describe,expect,it } from 'vitest';
import { createDelta,effectiveAxes } from '../w19/deltaEngine';
import { initializeEquipment,enableFrameTuningResearch,frameProfile } from './rewards';
import { initializeDevelopment } from '../v10c/development';
import { initializeFunctionalWorld } from '../v10d/career';
import { serializeDelta,deserializeDelta } from '../w19/deltaStorage';

describe('non-imported rare tuning challenger',()=>{
  it('preserves default and uses full career tuning only on explicit opt-in',()=>{
    const s=initializeFunctionalWorld(initializeDevelopment(initializeEquipment(createDelta(1796600000000))));
    expect(frameProfile(s,'placement').tuning).toBe(.8);
    const next=enableFrameTuningResearch(s);
    expect(frameProfile(next,'placement').tuning).toBe(1);
    expect(frameProfile(next,'overhead').tuning).toBe(1);
    expect(frameProfile(next,'kingfisher')).toEqual(frameProfile(s,'kingfisher'));
    expect(effectiveAxes(next)).toEqual(effectiveAxes(s));
    expect(deserializeDelta(serializeDelta(next))!.equipment).toEqual(next.equipment);
    expect(enableFrameTuningResearch(next)).toBe(next);
  });
  it('does not change inherited workshop coefficients',()=>{
    const s=initializeFunctionalWorld(initializeDevelopment(initializeEquipment(createDelta(1796600000000))));
    const legacy={...s,workshop:{active:'original' as const,placement:3}};
    expect(frameProfile(enableFrameTuningResearch(legacy),'placement')).toEqual(frameProfile(legacy,'placement'));
  });
});
