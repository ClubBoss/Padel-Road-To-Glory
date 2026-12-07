import {describe,it,expect} from 'vitest';
import {initializeCareerWorld,initializeIntegratedWorld,usesTitleSeries} from '../v10d/career';
import {initializeEquipment} from '../v10b/rewards';
import {initializeDevelopment,startHomeProgram} from '../v10c/development';
import {advanceDelta,canPlayChampion,createDelta,prepareDeltaMatch,settleDeltaMatch,improveDeltaAxis,type DeltaState} from '../w19/deltaEngine';
import {deserializeDelta,serializeDelta} from '../w19/deltaStorage';
import {careerVariant,PR43_KEY} from '../v8c/variant';
const base=(n=1796600000005)=>initializeDevelopment(initializeEquipment(createDelta(n)));
const copy=(s:DeltaState)=>{const r=deserializeDelta(serializeDelta(s));expect(r).not.toBeNull();return r!;};
const train=(s:DeltaState)=>{const a=(['power','agility','control'] as const).reduce((a,b)=>s.athlete.axes[a]<=s.athlete.axes[b]?a:b);return improveDeltaAxis(advanceDelta(startHomeProgram(s,a,true),s.clockMs+1800000),a);};
const play=(s:DeltaState)=>copy(settleDeltaMatch(prepareDeltaMatch(s,canPlayChampion(s),'balanced'),'balanced'));
describe('V10.E conservative sporting policy',()=>{
 it('uses separate key and preserves PR42 sporting receipts over real earned progression',()=>{
  expect(careerVariant('?v10e=1&import=pr43').key).not.toBe(PR43_KEY);
  expect(careerVariant('?v10e=1&import=pr43').languageHref(false)).toContain('v10e=1&import=pr43&lang=ru');
  let a=base(),b=initializeIntegratedWorld(a);
  for(let i=0;i<45&&a.cleared<4;i++){
   expect(usesTitleSeries(b)).toBe(false);
   a=play(a);b=play(b);
   expect(b.last).toEqual(a.last);expect(b.athlete).toEqual(a.athlete);expect(b.equipment).toEqual(a.equipment);
   expect(b.cleared).toBe(a.cleared);
   a=train(a);b=train(b);
  }
  expect(a.cleared).toBeGreaterThan(0);
 });
 it('retains saved PR43 draft and original series until it finishes, then uses single-set rules',()=>{
  let d=initializeCareerWorld(base());
  for(let i=0;i<100&&!canPlayChampion(d);i++)d=train(play(d));
  expect(canPlayChampion(d)).toBe(true);
  d=prepareDeltaMatch(d,true,'balanced');
  const before=serializeDelta(d);
  let e=copy(initializeIntegratedWorld(d));expect(usesTitleSeries(e)).toBe(true);
  expect(e.draft).toEqual(d.draft);
  d=copy(settleDeltaMatch(d,'balanced'));e=copy(settleDeltaMatch(e,'balanced'));
  expect(e.last).toEqual(d.last);expect(e.world?.series).toEqual(d.world?.series);
  expect(serializeDelta(initializeCareerWorld(deserializeDelta(before)!))).toBe(before);
  for(let i=0;i<3&&usesTitleSeries(e);i++){
   d=copy(prepareDeltaMatch(d,true,'balanced'));e=copy(prepareDeltaMatch(e,true,'balanced'));
   expect(e.draft).toEqual(d.draft);
   d=copy(settleDeltaMatch(d,'balanced'));e=copy(settleDeltaMatch(e,'balanced'));
   expect(e.last).toEqual(d.last);
  }
  expect(usesTitleSeries(e)).toBe(false);expect(e.cleared).toBe(d.cleared);
  expect(e.equipment).toEqual(d.equipment);expect(e.world?.rivals).toEqual(d.world?.rivals);
 });
 it('copies an existing partial series without a draft and preserves prior milestones',()=>{
  let s=initializeCareerWorld(base(1796600000011));
  for(let i=0;i<150&&!(s.world?.series.won||s.world?.series.lost);i++)s=train(play(s));
  expect(s.world!.series.won+s.world!.series.lost).toBeGreaterThan(0);
  const next=copy(initializeIntegratedWorld(s));expect(usesTitleSeries(next)).toBe(true);
  expect(next.world?.series).toEqual(s.world?.series);
  expect(next.athlete).toEqual(s.athlete);expect(next.equipment).toEqual(s.equipment);expect(next.development).toEqual(s.development);
 });
});
