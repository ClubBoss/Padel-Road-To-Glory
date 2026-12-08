import {describe,it,expect} from 'vitest';
import {createArchiveCareer} from '../v10g/sportFirst';
import {advanceDelta,canPlayChampion,prepareDeltaMatch,lockDeltaTactic,settleDeltaMatch,improveDeltaAxis,effectiveAxes} from '../w19/deltaEngine';
import {startHomeProgram} from '../v10c/development';
import {serializeDelta,deserializeDelta} from '../w19/deltaStorage';
import {archivePrice,archiveTier,archiveTarget,archivePurchaseAllowed,buyArchiveCase,equipArchiveModel,archiveModel,validArchive} from './archive';
import {careerVariant} from '../v8c/variant';
import type {DeltaState} from '../w19/deltaEngine';

const axes=['power','agility','control'] as const;
const sport={kind:'sport' as const};
const focus={kind:'focus' as const,slot:'racket' as const};
function play(s:DeltaState):DeltaState{
 const a=[...axes].sort((a,b)=>s.athlete.axes[a]-s.athlete.axes[b])[0]!;
 s=advanceDelta(startHomeProgram(s,a,true),s.clockMs+300000);s=improveDeltaAxis(s,a);
 return settleDeltaMatch(lockDeltaTactic(prepareDeltaMatch(s,canPlayChampion(s),'balanced'),'balanced'),'balanced');
}
describe('B+ experimental archive integrity',()=>{
 it('separates experimental routes and preserves old price',()=>{
  expect(new Set(['9','bplus-sport','bplus-focus'].map(x=>careerVariant('?sportfirst='+x).key)).size).toBe(3);
  expect(archivePrice(1,sport)).toBe(12);expect(archivePrice(4,sport)).toBe(48);
  expect(archivePrice(1,focus)).toBe(28);expect(archivePrice(4,focus)).toBe(112);
  const fresh=createArchiveCareer(1796700000800,'sport');
  expect(archivePurchaseAllowed(fresh,1,sport,0)).toBe(false);
  expect(buyArchiveCase(fresh,2,sport,0)).toBe(fresh);
 });
 it('replays legal native career, exact entitlement and PP ledger, stale purchase and tamper rejection',()=>{
  let s=createArchiveCareer(1796700000800,'sport');
  let half=0;
  for(let i=0;i<96;i++){
   if(s.cleared===4)break;
   const old=s;
   const tier=archiveTier(old.cleared);
   s=play(old);
   expect(s.matchSeq).toBe(old.matchSeq+1);
   expect(settleDeltaMatch(s,'balanced')).toBe(s);
   const awards=s.archive!.cases.slice(old.archive!.cases.length);
   half+=tier;
   const earned=s.archive!.cases.reduce((a,c)=>a+c.ppHalf,0);
   expect(s.archive!.ppHalf%2).toBe(0);
   expect(s.archive!.ppHalf+s.archive!.carryHalf).toBe(earned+half);
   expect(awards.every(c=>c.kind==='earned')).toBe(true);
   expect(validArchive(s)).toBe(true);
   expect(deserializeDelta(serializeDelta(s))).not.toBeNull();
  }
  expect(s.cleared).toBe(4);
  expect(s.archive!.cases.filter(x=>x.kind==='earned')).toHaveLength(12);
  const rev=s.archive!.revision;
  expect(archivePurchaseAllowed(s,1,sport,rev)).toBe(true);
  const bought=buyArchiveCase(s,1,sport,rev);
  expect(bought.archive!.ppHalf).toBe(s.archive!.ppHalf-24);
  expect(buyArchiveCase(bought,1,sport,rev)).toBe(bought);
  expect(buyArchiveCase(bought,1,focus,bought.archive!.revision)).toBe(bought);
  expect(deserializeDelta(serializeDelta(bought))).not.toBeNull();
  const item=bought.archive!.owned[0]!;
  const equipped=equipArchiveModel(bought,item,bought.archive!.revision);
  expect(equipped.athlete.axes).toEqual(bought.athlete.axes);
  const b=archiveModel(item).bonus;
  expect(effectiveAxes(equipped).power-effectiveAxes(bought).power).toBeCloseTo(b.power,2);
  expect(deserializeDelta(serializeDelta(equipped))).not.toBeNull();
  expect(deserializeDelta(serializeDelta({...bought,archive:{...bought.archive!,ppHalf:bought.archive!.ppHalf+2}}))).toBeNull();
  expect(deserializeDelta(serializeDelta({...bought,archive:{...bought.archive!,cases:[...bought.archive!.cases,bought.archive!.cases[0]!]}}))).toBeNull();
 });
 it('deterministic synthetic targeting fixture activates third compatible Focus, resets and does not carry tiers',()=>{
  // Synthetic funded state only for targeted RNG branch coverage; not native earned evidence.
  let witness:DeltaState|undefined;
  for(let seed=1;seed<5000;seed++){
   let s=createArchiveCareer(seed,'focus');
   s={...s,archive:{...s.archive!,ppHalf:1000}};
   s=buyArchiveCase(s,1,focus,s.archive!.revision);
   if(s.archive!.focus[archiveTarget(1,'racket')]!==1)continue;
   s=buyArchiveCase(s,1,focus,s.archive!.revision);
   if(s.archive!.focus[archiveTarget(1,'racket')]!==2)continue;
   s=buyArchiveCase(s,1,focus,s.archive!.revision);
   const c=s.archive!.cases.at(-1)!;
   if(c.draws[1]?.protection!=='focus')continue;
   expect(c.draws[1].id).toBe(archiveTarget(1,'racket'));
   expect(s.archive!.focus[archiveTarget(1,'racket')]).toBeUndefined();
   expect(s.archive!.ppHalf).toBe(1000-168);
   expect(buyArchiveCase(s,1,focus,s.archive!.revision)).toBe(s);
   witness=s;break;
  }
  expect(witness).toBeDefined();
  const x={...witness!,cleared:1};
  expect(archivePurchaseAllowed(x,2,focus,x.archive!.revision)).toBe(true);
  expect(x.archive!.focus[archiveTarget(2,'racket')]).toBeUndefined();
 });
});
