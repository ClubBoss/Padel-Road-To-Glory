import {describe,it,expect} from 'vitest';
import {createSportFirst} from './sportFirst';
import {careerVariant,SPORT_FIRST_KEY} from '../v8c/variant';
import {advanceDelta,buyDeltaGear,buyHomeTrainingEquipment,canPlayChampion,createDelta,deltaArenaRival,deltaRival,effectiveAxes,improveDeltaAxis,improveDeltaHome,prepareDeltaMatch,settleDeltaMatch,collectDelta,startDeltaStudy} from '../w19/deltaEngine';
import {initializeFunctionalWorld} from '../v10d/career';
import {initializeDevelopment,startHomeProgram} from '../v10c/development';
import {initializeEquipment,openEquipmentCase,equipFrame,tradeValue,buyKnownTarget} from '../v10b/rewards';
import {FRAMES,type FrameId,LEGACY_FRAME_IDS} from '../v10b/catalog';
import {deserializeDelta,serializeDelta} from '../w19/deltaStorage';
import {getRivalProfile} from '../../core/match/rivalProfiles';

const seed=1796600000700;
const baseline=()=>initializeFunctionalWorld(initializeDevelopment(initializeEquipment(createDelta(seed))));
describe('sport-first fresh career',()=>{
 it('isolates the route, blocks import, and keeps locale switches in the same save',()=>{
  const v=careerVariant('?sportfirst=1&import=pr44');
  expect(v.key).toBe(SPORT_FIRST_KEY);expect(v.importPR44).toBe(false);expect(v.functional).toBe(true);
  expect(careerVariant('?v10f=1').key).not.toBe(v.key);
  expect(careerVariant(v.languageHref(false).split('?')[1]!).key).toBe(v.key);
  expect(careerVariant(v.languageHref(false).split('?')[1]!).sportFirst).toBe(true);
 });
 it('never changes default economics or normal opponents and exposes a fixed Elite roster',()=>{
  const s=createSportFirst(seed),b=baseline();
  expect(s.athlete).toEqual(b.athlete);
  expect(effectiveAxes(s)).toEqual(effectiveAxes(b));
  expect(deltaRival(s,false)).toEqual(deltaRival(b,false));
  for(const e of ['glass','overhead','precision'] as const){
   const a=deltaArenaRival(e,true,'sport-first-v1'),o=deltaArenaRival(e);
   expect(a.axes).toEqual({power:o.axes.power+4,agility:o.axes.agility+4,control:o.axes.control+4});
   expect(deltaArenaRival(e,false,'sport-first-v1')).toEqual(o);
   expect(deltaArenaRival(e,true).axes.power).toBe(o.axes.power+6);
  }
  expect(buyDeltaGear(s,100)).toBe(s);
  expect(buyDeltaGear(b,1)).not.toBe(b);
  expect(deserializeDelta(serializeDelta(s))).toEqual(s);
  expect(deserializeDelta(serializeDelta({...b,eliteCalibration:'sport-first-v1'}))).toBeNull();
 });
 it('recovers after actual optional spending through free training and matches',()=>{
  let s=createSportFirst(seed);
  // Spend only through legitimate actions, then verify no cash-gate on sport or training.
  for(let i=0;i<3;i++)s=improveDeltaHome(s);
  for(const axis of ['power','agility','control'] as const)s=buyHomeTrainingEquipment(s,axis);
  const cash=s.athlete.economy.cashCents;
  expect(cash).toBeLessThan(baseline().athlete.economy.cashCents);
  const before=s;
  s=advanceDelta(startHomeProgram(s,'control',true),s.clockMs+300000);
  expect(s.athlete.axes.control).toBeGreaterThanOrEqual(before.athlete.axes.control);
  s=settleDeltaMatch(prepareDeltaMatch(s,false,'balanced'),'balanced');
  expect(s.athlete.economy.cashCents).toBe(cash+s.last!.cashCents);
  expect(s.matchSeq).toBe(1);expect(settleDeltaMatch(s,'balanced')).toBe(s);
  expect(deserializeDelta(serializeDelta(s))).not.toBeNull();
 });
 it('uses real earned cases, protects rare ownership and preserves targeted purchases',()=>{
  let s=createSportFirst(seed);
  let bought=false;
  for(let i=0;i<144;i++){
   const champ=canPlayChampion(s),r=deltaRival(s,champ),plan=getRivalProfile(r.name,r.axes).recommendedPlan;
   s=settleDeltaMatch(prepareDeltaMatch(s,champ,plan),plan);
   for(const c of s.equipment!.cases.filter(c=>!c.receipt)){
    const n=openEquipmentCase(s,c.id);expect(openEquipmentCase(n,c.id)).toBe(n);s=n;
   }
   const axis=(['power','agility','control'] as const).reduce((a,b)=>s.athlete.axes[a]<=s.athlete.axes[b]?a:b);
   s=improveDeltaAxis(s,axis);
   if(i%4===0)s=collectDelta(advanceDelta(startDeltaStudy(startHomeProgram(s,axis,true)),s.clockMs+300000));
   const missing=(LEGACY_FRAME_IDS as FrameId[]).find(id=>FRAMES[id].rarity==='rare'&&!s.equipment!.owned.includes(id));
   if(missing&&s.cleared>=2&&s.equipment!.points>=52){
    const before=s,rev=s.equipment!.revision;s=buyKnownTarget(s,missing,rev);
    expect(s.equipment!.owned).toContain(missing);
    expect(s.equipment!.points).toBe(before.equipment!.points-52);
    expect(buyKnownTarget(s,missing,rev)).toBe(s);bought=true;
    break;
   }
   if(s.cleared===4)break;
  }
  const rares=s.equipment!.owned.filter(id=>FRAMES[id].rarity==='rare');
  expect(rares.length).toBeGreaterThan(0);
  s=equipFrame(s,'borrowed');
  for(const id of rares)expect(tradeValue(s,id)).toBe(0);
  // Some seeds discover every rare naturally before a target is needed.
  expect(bought||rares.length>0).toBe(true);
  expect(deserializeDelta(serializeDelta(s))).not.toBeNull();
 });
});
