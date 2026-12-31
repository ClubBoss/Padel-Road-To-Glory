import { describe, expect, it } from 'vitest';
import { createDelta, type DeltaState } from '../w19/deltaEngine';
import { ARCHIVE_SLOTS, freshArchive, type ArchiveLoadout, type ModelId } from '../bplus/archive';
import { EQUIPMENT_MASTERY_THRESHOLDS } from '../bplus/equipmentMastery';
import { integerPoolPointsV7 } from '../bplus/integerRarityPoolV7';
import type { ManualMergeClaim } from '../bplus/manualMerge';
import { rarityPoolModelsFor } from '../bplus/rarityPool';
import { freshLiving } from '../livingHome/rules';
import { CLUB_ASKS, CUP_ASKS, LEAGUE_ASKS, gearStrength } from '../livingHome/demands';
import { compareToEquipped } from '../waveX2/gearCompare';
import { rarityEntryImpact } from './gearCompareContext';

// Controlled projection fixtures, not minted or signed careers. No court,
// reward, save or schema changes. Exercise the actual current gate authority.
const catalogue=rarityPoolModelsFor({rarityPoolV1:7});
const kit=Object.fromEntries(ARCHIVE_SLOTS.map(slot=>[slot,catalogue.find(m=>m.slot===slot&&m.rarity==='common')!.id])) as ArchiveLoadout;
const gates=[...CLUB_ASKS,...Object.values(CUP_ASKS),...LEAGUE_ASKS].map(a=>a.gear);
const req=(need:number)=>({title:'Title or event',need});
const primary=['power','agility','control'] as const;
const levels=[2,3,4,5] as const;
function claims(id:ModelId, level:number):ManualMergeClaim[]{
  return levels.filter(n=>n<=level).map(n=>({id,level:n,caseCount:EQUIPMENT_MASTERY_THRESHOLDS[n-1]!,matchSeq:n,revision:n}));
}
function fixture(equipped:ArchiveLoadout, merged:ManualMergeClaim[]=[]):DeltaState{
  return {...createDelta(1796800400000),livingV1:freshLiving(),archive:{
    ...freshArchive('sport-stable'),rarityPoolV1:7,racketRolesV1:1,rarityOverlapV1:1,equipmentMastery:1,
    owned:catalogue.map(m=>m.id),equipped,manualMergeV1:{version:1,claims:merged}
  }};
}
function verify(state:DeltaState,after:DeltaState,id:ModelId,need:number,nextLevel:boolean,oldLevel:number,afterLevel:number,wornId:ModelId){
  const beforeStrength=gearStrength(state),afterStrength=gearStrength(after);
  const a=integerPoolPointsV7(wornId,oldLevel)!,b=integerPoolPointsV7(id,afterLevel)!;
  const enduranceOnly=b.endurance>a.endurance&&primary.every(axis=>a[axis]===b[axis]);
  const expected=beforeStrength>=need&&afterStrength>=need&&afterStrength>=beforeStrength
    ?undefined:{before:beforeStrength,after:afterStrength,need,nextLevel,enduranceOnly};
  const original=JSON.stringify(state);
  expect(rarityEntryImpact(state,id,req(need)),`${wornId} ${oldLevel} -> ${id} ${afterLevel}, need ${need}`).toEqual(expected);
  expect(JSON.stringify(state)).toBe(original);
}
describe('A05 V7 gate label catalogue matrix (projection only)',()=>{
  it('checks each of 108 current models against all other level-I models in its slot',()=>{
    expect(new Set(catalogue.map(m=>m.id)).size).toBe(108);
    let count=0,drop=0,pure=0;
    catalogue.forEach((candidate,i)=>{
      catalogue.filter(m=>m.slot===candidate.slot&&m.id!==candidate.id).forEach((worn,j)=>{
        const state=fixture({...kit,[candidate.slot]:worn.id});
        const after={...state,archive:{...state.archive!,equipped:{...state.archive!.equipped,[candidate.slot]:candidate.id}}};
        const beforeStrength=gearStrength(state),afterStrength=gearStrength(after);
        const cmp=compareToEquipped(state.archive!.equipped,candidate.id,state.archive);
        verify(state,after,candidate.id,gates[(i+j)%gates.length]!,false,1,1,worn.id);
        if(cmp.verdict==='upgrade'){
          pure++;
          expect(afterStrength).toBeGreaterThanOrEqual(beforeStrength);
        }
        if(afterStrength<beforeStrength){
          drop++;
          expect(cmp.verdict).not.toBe('upgrade');
          // A genuine downgrade remains disclosed even if entry is already met.
          verify(state,after,candidate.id,CLUB_ASKS[0]!.gear,false,1,1,worn.id);
        }
        count++;
      });
    });
    expect(count).toBe(108*17);
    expect(pure).toBeGreaterThan(0);
    expect(drop).toBeGreaterThan(0);
  });
  it('checks all 432 next-level previews against the unchanged gate using the actual claimed kit',()=>{
    let count=0;
    catalogue.forEach((model,i)=>{
      for(const level of [1,2,3,4] as const){
        const equipped={...kit,[model.slot]:model.id};
        const state=fixture(equipped,claims(model.id,level)),after=fixture(equipped,claims(model.id,level+1));
        expect(gearStrength(after)).toBeGreaterThanOrEqual(gearStrength(state));
        verify(state,after,model.id,gates[(i+level)%gates.length]!,true,level,level+1,model.id);
        count++;
      }
      const max=fixture({...kit,[model.slot]:model.id},claims(model.id,5));
      expect(rarityEntryImpact(max,model.id,req(LEAGUE_ASKS[2]!.gear))).toBeUndefined();
    });
    expect(count).toBe(108*4);
  });
});
