import {describe,it,expect} from 'vitest';
import {createSportFirst} from '../v10g/sportFirst';
import {careerVariant,ATHLETE_KIT_KEY,SPORT_REWARDS_KEY} from '../v8c/variant';
import {advanceDelta,canPlayChampion,chooseDeltaPerk,effectiveAxes,improveDeltaAxis,prepareDeltaMatch,settleDeltaMatch,startDeltaStudy,type DeltaState} from '../w19/deltaEngine';
import {deserializeDelta,serializeDelta} from '../w19/deltaStorage';
import {openEquipmentCase,equipFrame} from '../v10b/rewards';
import {accessory,accessoryIds,awardAccessory,equipAccessory,freshKit,GRADES,ownedAccessories,SLOTS,STARTERS,validAthleteKit} from './athleteKit';
import {startHomeProgram} from '../v10c/development';
const seed=1796600000800;
const save=(s:DeltaState)=>deserializeDelta(serializeDelta(s));
function earned(){
 let s=createSportFirst(seed,true,true);
 for(let i=0;i<100&&s.cleared<2;i++){
  const axis=(['power','agility','control'] as const)[i%3]!;
  if(i%4===0)s=advanceDelta(startDeltaStudy(startHomeProgram(s,axis,true)),s.clockMs+300000);
  s=settleDeltaMatch(prepareDeltaMatch(s,canPlayChampion(s),'balanced'),'balanced');
  for(const c of s.equipment!.cases.filter(c=>!c.receipt))s=openEquipmentCase(s,c.id);
  s=improveDeltaAxis(s,axis);
 }
 expect(s.cleared).toBeGreaterThanOrEqual(2);
 return s;
}
describe('isolated athlete equipment',()=>{
 it('has six starter slots, append-only seven grade taxonomy, distinct save, no import',()=>{
  const v=careerVariant('?sportfirst=3&import=pr44');
  expect(v.key).toBe(ATHLETE_KIT_KEY);expect(v.importPR44).toBe(false);
  expect(careerVariant(v.languageHref(false).split('?')[1]!).key).toBe(v.key);
  expect(careerVariant('?sportfirst=2').key).toBe(SPORT_REWARDS_KEY);
  const s=createSportFirst(seed,true,true);
  expect(SLOTS).toHaveLength(6);expect(GRADES).toHaveLength(7);expect(ownedAccessories(s)).toHaveLength(5);
  expect(s.athleteKit).toEqual(freshKit());expect(save(s)).toEqual(s);
  expect(effectiveAxes(s)).toEqual(effectiveAxes(createSportFirst(seed,true)));
  expect(createSportFirst(seed,true).athleteKit).toBeUndefined();
  expect(accessoryIds.filter(id=>accessory(id).award).length).toBe(16);
 });
 it('awards known items exactly once only upon actually opening earned cases, preserves cash and points',()=>{
  let s=createSportFirst(seed,true,true);
  for(let i=0;i<30&&!s.equipment!.cases.length;i++)s=settleDeltaMatch(prepareDeltaMatch(s,false,'balanced'),'balanced');
  const c=s.equipment!.cases[0]!;
  expect(c.id).toBe('milestone:first-win');expect(awardAccessory(s,c.id)).toBe('shoe-club');
  expect(ownedAccessories(s)).not.toContain('shoe-club');
  expect(equipAccessory(s,'shoe-club',0)).toBe(s);
  const legacy={...s,athleteKit:undefined};
  const a=openEquipmentCase(s,c.id),b=openEquipmentCase(legacy,c.id);
  expect(a.equipment).toEqual(b.equipment);expect(a.athlete.economy).toEqual(b.athlete.economy);
  expect(ownedAccessories(a)).toContain('shoe-club');
  expect(openEquipmentCase(a,c.id)).toBe(a);expect(save(a)).toEqual(a);
  const n=equipAccessory(a,'shoe-club',0);
  expect(n.athlete.axes).toEqual(a.athlete.axes);expect(n.athlete.economy).toEqual(a.athlete.economy);
  expect(effectiveAxes(n).agility).toBeCloseTo(effectiveAxes(a).agility+.8);
  expect(equipAccessory(n,'shoe-start',0)).toBe(n);
  expect(equipAccessory(n,'shoe-club',1)).toBe(n);expect(save(n)).toEqual(n);
 });
 it('freezes six-slot loadout and actual match axes, rejects switch during draft and invalid save',()=>{
  let s=earned();
  s=equipAccessory(s,'shoe-stable',s.athleteKit!.revision);
  const d=prepareDeltaMatch(s,canPlayChampion(s),'balanced');
  expect(d.draft!.kitLoadout).toEqual(s.athleteKit!.active);
  expect(d.draft!.athleteAxes).toEqual(effectiveAxes(s));expect(save(d)).toEqual(d);
  expect(equipAccessory(d,'shoe-start',d.athleteKit!.revision)).toBe(d);
  const after=settleDeltaMatch(d,'balanced');expect(after.last!.kitLoadout).toEqual(d.draft!.kitLoadout);
  expect(settleDeltaMatch(after,'balanced')).toBe(after);
  const switched=equipAccessory(after,'shoe-start',after.athleteKit!.revision);
  expect(save(switched)).toEqual(switched);expect(switched.last!.kitLoadout!.shoes).toBe('shoe-stable');
  expect(save({...d,draft:{...d.draft!,kitLoadout:{...d.draft!.kitLoadout!,shoes:'shoe-start'}}})).toBeNull();
  const bad={...s,athleteKit:{...s.athleteKit!,active:{...s.athleteKit!.active,shoes:'shoe-legend' as const}}};
  expect(validAthleteKit(bad)).toBe(false);expect(save(bad)).toBeNull();
  expect(save({...s,athleteKit:{...s.athleteKit!,active:{...s.athleteKit!.active,shoes:'grip-start'}}})).toBeNull();
 });
 it('cosmetic slots change no effective power and cannot unlock signatures with gear',()=>{
  let s=earned();
  const before=effectiveAxes(s);s=equipAccessory(s,'apparel-club',s.athleteKit!.revision);expect(effectiveAxes(s)).toEqual(before);
  s=equipAccessory(s,'shoe-stable',s.athleteKit!.revision);
  s=equipFrame(s,s.equipment!.owned.find(id=>id==='placement')??'borrowed');
  const fixture={...s,xp:1000,athlete:{...s.athlete,axes:{power:4,agility:4,control:5}}};
  expect(effectiveAxes(fixture).agility).toBeGreaterThanOrEqual(5);
  expect(chooseDeltaPerk(fixture,'agility')).toBe(fixture);
  expect(chooseDeltaPerk(fixture,'control')).toBe(fixture);
  expect(STARTERS.apparel).toBe('apparel-start');
 });
 it('first elite bonus uses whichever format earned first and is independent of opening order',()=>{
  const s=createSportFirst(seed,true,true);
  const fixture={...s,equipment:{...s.equipment!,cases:[{id:'milestone:elite:mastery:1',pool:'tour-1' as const,seq:100},{id:'milestone:elite:styles:1',pool:'tour-1' as const,seq:101}]}};
  expect(awardAccessory(fixture,'milestone:elite:mastery:1')).toBe('shoe-legend');
  expect(awardAccessory(fixture,'milestone:elite:styles:1')).toBeUndefined();
 });
});
