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

describe('optional style-diverse generated roster policy 2',()=>{
 it('changes only eligible selection, never original seed results, bands, individual axes or policies',()=>{
   const legacy=generatedWorldRoster(identity,23,'national')!;
   const revised=generatedWorldRoster(identity,23,'national',2)!;
   expect(legacy.map(p=>p.style)).toEqual(['agility','agility','agility']);
   expect(revised.map(p=>[p.name,p.rating,p.style])).toEqual([
     ['Facu & Sergio',107.9,'agility'],['Ana & Teo',104.6,'control'],['Gema & Ana',102.9,'power'],
   ]);
   expect(new Set(revised.flatMap(p=>worldCourtPolicy(p).far)).size).toBe(6);
   expect(revised.every(p=>p.rating>=96&&p.rating<108&&validWorldCourtProfile(p,identity,23))).toBe(true);
   expect(generatedWorldRoster(identity,23,'national')).toEqual(legacy);
   expect(generatedWorldRoster(identity,23,'national',2)).toEqual(revised);
   // Existing World bracket already represents all three styles: preserve strongest selection exactly.
   expect(generatedWorldRoster(identity,24,'world',2)).toEqual(generatedWorldRoster(identity,24,'world'));
 });
 it('selects strongest per available style, never adding outside the existing band or player dependence',()=>{
   for(const week of [24,45,80,160]){
     const revised=generatedWorldRoster(identity,week,'national',2)!;
     expect(new Set(revised.map(p=>p.style)).size).toBe(3);
     expect(revised.every(p=>p.rating>=96&&p.rating<108)).toBe(true);
     const pool=npcPopulation(identity).filter(p=>!p.authored).map(p=>worldCourtProfile(identity,p.id,week)!)
       .filter(p=>p.rating>=96&&p.rating<108);
     for(const p of revised)expect(p.rating).toBe(Math.max(...pool.filter(x=>x.style===p.style).map(x=>x.rating)));
   }
 });
});

describe('fixed seeded bracket TEST policy 3',()=>{
 it('reorders exactly the admitted profiles, represents each seat, and never changes an older draw',()=>{
   const firstSeats=new Set<string>();
   for(const tier of ['national','world'] as const){
     for(const week of [23,24,25,26,30,40,60,100,160]){
       const control=generatedWorldRoster(identity,week,tier,2)!;
       const drawn=generatedWorldRoster(identity,week,tier,3)!;
       expect(drawn).toHaveLength(3);
       expect([...drawn].sort((a,b)=>a.pairId.localeCompare(b.pairId))).toEqual([...control].sort((a,b)=>a.pairId.localeCompare(b.pairId)));
       expect(generatedWorldRoster(identity,week,tier,3)).toEqual(drawn);
       expect(generatedWorldRoster(identity,week,tier,2)).toEqual(control);
       firstSeats.add(String(control.findIndex(p=>p.pairId===drawn[0].pairId)));
     }
   }
   expect(firstSeats).toEqual(new Set(['0','1','2']));
   expect(generatedWorldRoster(identity,800,'world',3)).toBeUndefined();
 });
});
