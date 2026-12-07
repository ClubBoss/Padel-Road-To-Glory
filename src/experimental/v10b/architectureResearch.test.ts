import { describe,expect,it } from 'vitest';
import { createDelta,advanceDelta,improveDeltaAxis,canPlayChampion,buyDeltaGear,gearCost,gearBonus,prepareDeltaMatch,settleDeltaMatch,effectiveAxes } from '../w19/deltaEngine';
import { initializeEquipment,openEquipmentCase,equipFrame,tradeFrame,tradeValue,buyBasicFrame } from './rewards';
import { initializeDevelopment,startHomeProgram } from '../v10c/development';
import { initializeFunctionalWorld } from '../v10d/career';
import { enableArchitectureResearch,buyResearchFit,fitRank,architectureSpend,architectureBonus,FIT_CASH,FIT_LEVELS,FIT_PP } from './architectureResearch';
import { deserializeDelta,serializeDelta } from '../w19/deltaStorage';

const fresh=()=>initializeFunctionalWorld(initializeDevelopment(initializeEquipment(createDelta(1796600000500))));
function earn(kind:'individual'|'fitting',pp=false){
 let s=enableArchitectureResearch(fresh(),kind,pp);
 for(let i=0;i<96&&(s.athlete.economy.cashCents<10000||!s.equipment!.owned.includes('club-drive')||!s.equipment!.owned.includes('overhead'));i++){
  // Genuine earned early rewards. Advance title when eligible, training and XP via match.
  const champion=canPlayChampion(s);
  s=settleDeltaMatch(prepareDeltaMatch(s,champion,'balanced'),'balanced');
  for(const c of s.equipment!.cases.filter(c=>!c.receipt))s=openEquipmentCase(s,c.id);
  const axis=(['power','agility','control'] as const).reduce((a,b)=>s.athlete.axes[a]<=s.athlete.axes[b]?a:b);
  s=improveDeltaAxis(s,axis);
  s=advanceDelta(startHomeProgram(s,axis,true),s.clockMs+300000);
 }
 return s;
}
describe('isolated equipment architectures',()=>{
 it('preserves accepted default and never converts an existing career',()=>{
  const s=fresh(),legacy=buyDeltaGear(s,1);
  expect(legacy).not.toBe(s);
  expect(enableArchitectureResearch(legacy,'fixed')).toBe(legacy);
  const draft=prepareDeltaMatch(s,false,'balanced');
  expect(enableArchitectureResearch(draft,'fitting')).toBe(draft);
  expect(enableArchitectureResearch(settleDeltaMatch(draft,'balanced'),'individual').equipment!.architecture).toBeUndefined();
  const a=enableArchitectureResearch(s,'fixed');
  expect(buyDeltaGear(a,1)).toBe(a);
  expect(effectiveAxes(a)).toEqual(effectiveAxes(s));
  expect(serializeDelta(deserializeDelta(serializeDelta(s))!)).toEqual(serializeDelta(s));
 });
 it('uses the identical cumulative cash curve and equal raw bonus mass',()=>{
  expect(FIT_CASH.reduce((a,b)=>a+b,0)).toBe(Array.from({length:25},(_,i)=>gearCost(i)).reduce((a,b)=>a+b,0));
  const s=enableArchitectureResearch(fresh(),'individual');
  for(const [i,level] of FIT_LEVELS.entries()){
   // Diagnostic pure bonus fixture only; not an acquired save or transaction.
   const fixture={...s,equipment:{...s.equipment!,architecture:{...s.equipment!.architecture!,investments:{'club-drive':Array(i+1).fill('cash')}}}};
   const bonus=architectureBonus(fixture,'club-drive')!;
   expect(Object.values(bonus).reduce((a,b)=>a+b,0)).toBeCloseTo(Object.values(gearBonus(level)).reduce((a,b)=>a+b,0));
   expect(bonus.power).toBeGreaterThan(bonus.control);
  }
 });
 it('purchases are atomic, stale revisions and draft-time transactions are rejected',()=>{
  let s=enableArchitectureResearch(fresh(),'individual');
  for(let i=0;i<96&&s.athlete.economy.cashCents<FIT_CASH[0]!;i++)s=settleDeltaMatch(prepareDeltaMatch(s,false,'balanced'),'balanced');
  const before=s.athlete.economy.cashCents,r=s.equipment!.revision;
  const fitted=buyResearchFit(s,'borrowed',r,'cash');
  expect(fitted).not.toBe(s);
  expect(fitted.athlete.economy.cashCents).toBe(before-FIT_CASH[0]!);
  expect(fitRank(fitted,'borrowed')).toBe(1);
  expect(buyResearchFit(fitted,'borrowed',r,'cash')).toBe(fitted);
  expect(buyResearchFit(fitted,'borrowed',fitted.equipment!.revision,'pp')).toBe(fitted);
  const draft=prepareDeltaMatch(fitted,false,'balanced');
  expect(buyResearchFit(draft,'borrowed',draft.equipment!.revision,'cash')).toBe(draft);
  expect(deserializeDelta(serializeDelta(fitted))!.equipment).toEqual(fitted.equipment);
  const bad={...fitted,equipment:{...fitted.equipment!,points:fitted.equipment!.points+1}};
  expect(deserializeDelta(serializeDelta(bad))).toBeNull();
 });
 it('C preserves owned model investment; D transfers the same role, never grants gear',()=>{
  for(const kind of ['individual','fitting'] as const){
   let s=earn(kind);
   // Actual earned same-role pair is required; the deterministic seed covers both.
   expect(s.equipment!.owned).toContain('club-blend');
   expect(s.equipment!.owned).toContain('borrowed');
   s=equipFrame(s,'club-blend');
   const before=s.athlete.economy.cashCents;
   const fitted=buyResearchFit(s,'club-blend',s.equipment!.revision,'cash');
   expect(fitted).not.toBe(s);
   const switched=equipFrame(fitted,'borrowed');
   expect(switched.athlete.economy.cashCents).toBe(before-FIT_CASH[0]!);
   expect(fitRank(switched,'borrowed')).toBe(kind==='fitting'?1:0);
   expect(fitRank(equipFrame(switched,'club-blend'),'club-blend')).toBe(1);
   expect(tradeValue(switched,'club-blend')).toBe(kind==='individual'?0:14);
   expect(deserializeDelta(serializeDelta(switched))!.equipment).toEqual(switched.equipment);
  }
 });
 it('earned PP may substitute for a specific fitting only in the explicit optional policy',()=>{
  let s=earn('fitting',true);
  s=equipFrame(s,'borrowed');
  for(const id of s.equipment!.owned)if(s.equipment!.points<FIT_PP[0])s=tradeFrame(s,id,s.equipment!.revision);
  expect(s.equipment!.points).toBeGreaterThanOrEqual(FIT_PP[0]);
  const cash=s.athlete.economy.cashCents,points=s.equipment!.points,rev=s.equipment!.revision;
  const fitted=buyResearchFit(s,'borrowed',rev,'pp');
  expect(fitted.equipment!.points).toBe(points-FIT_PP[0]);
  expect(fitted.athlete.economy.cashCents).toBe(cash);
  expect(architectureSpend(fitted.equipment!.architecture!)).toEqual({cash:0,pp:FIT_PP[0],steps:1});
  expect(buyResearchFit(fitted,'borrowed',rev,'pp')).toBe(fitted);
  expect(deserializeDelta(serializeDelta(fitted))!.equipment).toEqual(fitted.equipment);
  const extra={...fitted,equipment:{...fitted.equipment!,points:points}};
  expect(deserializeDelta(serializeDelta(extra))).toBeNull();
  const next=buyBasicFrame(fitted);
  if(next!==fitted)expect(deserializeDelta(serializeDelta(next))).not.toBeNull();
 });
});
