import { describe,it,expect } from 'vitest';
import { freshSkillWeb, buySkillRank, resetSkillWeb, validSkillWeb, freezeSkillWeb, validFrozenSkillWeb, availableSkillPoints } from './careerPlan';
const body={power:5,agility:5,control:5,endurance:5};
describe('versioned career skill plan',()=>{
 it('earns at exact XP milestones, buys once per requested rank, not gear or a paid foundation as own body',()=>{
  const fresh=freshSkillWeb();expect(availableSkillPoints(fresh,0)).toBe(0);
  expect(buySkillRank(fresh,10,body,'fire_foundation',2)).toBeNull();
  const a=buySkillRank(fresh,10,body,'fire_foundation',1)!;
  expect(a.ranks).toEqual({fire_foundation:1});expect(availableSkillPoints(a,10)).toBe(0);
  expect(buySkillRank(a,70,body,'fire_foundation',1)).toBeNull();
  expect(buySkillRank(a,70,{...body,power:4},'fire_flat_drive',1)).toBeNull();
  expect(buySkillRank(a,70,body,'fire_flat_drive',1)?.ranks.fire_flat_drive).toBe(1);
  expect(buySkillRank(a,6358,body,'fire_vibora',1)).toBeNull();
 });
 it('free reset after title and 24h returns ranks, preserves budget; frozen plan validates independent of current mutable purchase state',()=>{
  const a=buySkillRank(freshSkillWeb(),70,body,'fire_foundation',1)!;
  const frozen=freezeSkillWeb(a,70,body);expect(validFrozenSkillWeb(frozen)).toBe(true);
  expect(resetSkillWeb(a,100,0)).toBeNull();
  const reset=resetSkillWeb(a,100,1)!;expect(reset.ranks).toEqual({});expect(availableSkillPoints(reset,70)).toBe(5);
  const bought=buySkillRank(reset,70,body,'water_foundation',1)!;
  expect(resetSkillWeb(bought,100+86_400_000-1,1)).toBeNull();expect(resetSkillWeb(bought,100+86_400_000,1)).not.toBeNull();
  expect(frozen.ranks).toEqual(a.ranks);expect(validFrozenSkillWeb({...frozen,level:0})).toBe(false);
  expect(validSkillWeb({...a,ranks:{fire_foundation:2}},10,body,100,1)).toBe(false);
  expect(validSkillWeb({...a,resetAt:101},70,body,100,1)).toBe(false);
 });
});
