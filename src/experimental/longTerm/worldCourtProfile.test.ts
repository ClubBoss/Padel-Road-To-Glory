import {describe,expect,it} from 'vitest';
import { generatedWorldRoster, validWorldCourtProfile, worldCourtProfile, worldCourtPolicy, courtSum } from './worldCourtProfile';
import { npcPopulation } from './npcWorld';
const identity='1796800400000';
describe('generated world pair court profile TEST',()=>{
 it('freezes independent identity, rating band, calibrated axes and fixed sporting style',()=>{
   const national=generatedWorldRoster(identity,23,'national')!,world=generatedWorldRoster(identity,24,'world')!;
   expect(national.map(p=>p.name)).toEqual(['Facu & Sergio','Hugo & Ana','Olga & Rafa']);
   expect(world.map(p=>p.name)).toEqual(['Cris & Olga','Noor & Sergio','Nico & Paula']);
   expect(national.every(p=>p.rating>=96&&p.rating<108)).toBe(true);expect(world.every(p=>p.rating>=108)).toBe(true);
   for(const p of [...national,...world]){
     expect(p.authored).toBe(false);
     expect(worldCourtProfile(identity,p.pairId,p.week)).toEqual(p);
     expect(validWorldCourtProfile(JSON.parse(JSON.stringify(p)),identity,p.week)).toBe(true);
     expect(Object.values(p.axes).reduce((n,a)=>n+a,0)).toBe(courtSum(p.rating));
     expect(worldCourtPolicy(p).far).toHaveLength(2);
     expect(validWorldCourtProfile({...p,axes:{...p.axes,power:p.axes.power+1}},identity,p.week)).toBe(false);
     expect(validWorldCourtProfile({...p,name:'proxy'},identity,p.week)).toBe(false);
     expect(validWorldCourtProfile({...p,extra:true},identity,p.week)).toBe(false);
     expect(validWorldCourtProfile(p,'different',p.week)).toBe(false);
     expect(validWorldCourtProfile(p,identity,p.week+1)).toBe(false);
   }
   expect(generatedWorldRoster(identity,23,'national')).toEqual(national);
   expect(generatedWorldRoster(identity,24,'world')).toEqual(world);
   for(const p of npcPopulation(identity).filter(p=>p.authored))expect(worldCourtProfile(identity,p.id,23)).toBeUndefined();
 });
});
