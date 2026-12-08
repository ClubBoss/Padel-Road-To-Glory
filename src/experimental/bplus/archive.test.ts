import {describe,it,expect} from 'vitest';
import {createArchiveCareer} from '../v10g/sportFirst';
import {advanceDelta,deltaFrontier,canPlayChampion,prepareDeltaMatch,lockDeltaTactic,settleDeltaMatch,improveDeltaAxis,effectiveAxes} from '../w19/deltaEngine';
import {startHomeProgram} from '../v10c/development';
import {serializeDelta,deserializeDelta} from '../w19/deltaStorage';
import {archivePrice,archiveTier,archiveTarget,archivePurchaseAllowed,buyArchiveCase,equipArchiveModel,archiveModel,validArchive,ARCHIVE_MODELS} from './archive';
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

describe('Sport stability isolated eligibility and recovery',()=>{
 it('keeps checkpoint namespaces distinct and replays stable mixed-tier accounting',()=>{
  expect(new Set(['9','bplus-sport','bplus-focus','bplus-sport-stable'].map(x=>careerVariant('?sportfirst='+x).key)).size).toBe(4);
  let s=createArchiveCareer(1796700000800,'sport-stable'), half=0;
  for(let i=0;i<96&&s.cleared<4;i++){
   const before=s; s=play(s);
   expect(s.matchSeq).toBe(before.matchSeq+1);
   if(s.last!.archiveReward==='career')half+=archiveTier(before.cleared);
   expect(s.archive!.ppHalf+s.archive!.carryHalf).toBe(s.archive!.cases.reduce((a,c)=>a+c.ppHalf,0)+half);
   expect(deserializeDelta(serializeDelta(s))).not.toBeNull();
   expect(settleDeltaMatch(s,'balanced')).toBe(s);
  }
  expect(s.cleared).toBe(4);
  expect(deserializeDelta(serializeDelta({...s,archive:{...s.archive!,eligibleSets:s.archive!.eligibleSets!+1}}))).toBeNull();
  const rev=s.archive!.revision;
  const b=buyArchiveCase(s,1,sport,rev);
  expect(b.archive!.ppHalf).toBe(s.archive!.ppHalf-24);
  expect(buyArchiveCase(b,1,sport,rev)).toBe(b);
  expect(deserializeDelta(serializeDelta(b))).not.toBeNull();
 });
 it('never pays repeat PP for a beaten ordinary rival after qualification',()=>{
  let s=createArchiveCareer(1796700000800,'sport-stable');
  const rival=deltaFrontier(s).ordinaryRivals[0]!;
  const settle=(v:DeltaState)=>settleDeltaMatch(lockDeltaTactic(prepareDeltaMatch(v,false,'balanced',undefined,false,rival.name),'balanced'),'balanced');
  for(let i=0;i<64&&!canPlayChampion(s);i++)s=settle(s);
  expect(canPlayChampion(s)).toBe(true);
  const pp=s.archive!.ppHalf,eligible=s.archive!.eligibleSets;
  for(let i=0;i<16;i++){
   s=settle(s);
   expect(s.last!.archiveReward).not.toBe('career');
   expect(s.last!.cashCents).toBeGreaterThan(0);
   expect(s.last!.xp).toBeGreaterThan(0);
   expect(deserializeDelta(serializeDelta(s))).not.toBeNull();
  }
  expect(s.archive!.ppHalf).toBe(pp);
  expect(s.archive!.eligibleSets).toBe(eligible);
 });
 it('zero-cash/XP/PP fixture can enter native sport and recover without purchases',()=>{
  // A deliberately depleted but ledger-consistent save; no claim of a naturally reached zero balance.
  const q=createArchiveCareer(1796700000800,'sport-stable');
  const e=q.athlete.economy;
  let s={...q,xp:0,athlete:{...q.athlete,economy:{...e,cashCents:0,lifetimeSpentCents:e.lifetimeEarnedCents}}};
  expect(deserializeDelta(serializeDelta(s))).not.toBeNull();
  expect(buyArchiveCase(s,1,sport,0)).toBe(s);
  s=settleDeltaMatch(lockDeltaTactic(prepareDeltaMatch(s,false,'balanced'),'balanced'),'balanced');
  expect(s.matchSeq).toBe(1);
  expect(s.athlete.economy.cashCents).toBeGreaterThan(0);
  expect(s.xp).toBeGreaterThan(0);
  expect(deserializeDelta(serializeDelta(s))).not.toBeNull();
 });
 it('exhausted current tier: every purchase consumes PP and preserves ownership',()=>{
  // Synthetic funded fixture isolates exhaustion; not a native save validation claim.
  let s=createArchiveCareer(1796700000800,'sport-stable');
  const owned=ARCHIVE_MODELS.map(m=>m.id);
  s={...s,cleared:4,archive:{...s.archive!,owned,ppHalf:9600}};
  for(let i=0;i<100;i++){
   const before=s; s=buyArchiveCase(s,4,sport,s.archive!.revision);
   expect(s.archive!.ppHalf).toBe(before.archive!.ppHalf-96);
   expect(s.archive!.owned).toEqual(owned);
   expect(s.archive!.cases.at(-1)!.draws.every(d=>d.duplicate)).toBe(true);
   expect(s.archive!.cases.at(-1)!.cashCents).toBeGreaterThan(0);
  }
  expect(s.archive!.ppHalf).toBe(0);
  expect(buyArchiveCase(s,4,sport,s.archive!.revision)).toBe(s);
 });
});
