import { expect, it } from 'vitest';
import { createArchiveCareer } from '../v10g/sportFirst';
import type { LiveMatchRecord } from '../liveSettlement/record';
import { firstResultGlassPreparation } from './firstResultGlassPractice';
import type { PreparationTarget } from './rematchPreparation';

it('returns to a compatible Live setup only, preserving existing plan or side without replacing a different valid intent',()=>{
  const state={...createArchiveCareer(1000,'sport-stable'),matchSeq:1,wins:1,localWins:1};
  const record={matchId:'signed',slot:'1000:delta:1',setup:{seq:1,frontierIndex:0,rivalName:'Mia & Leo',champion:false}} as LiveMatchRecord;
  const fact={matchId:'signed',rival:'Mia & Leo',career:1000};
  const target:PreparationTarget={rival:'Nora & Sam',career:1000,seq:1,frontier:0,champion:false,development:'live'};
  const prepared={...target,plan:'net_pressure' as const,side:'right' as const};
  expect(firstResultGlassPreparation(state,fact,record,target)).toBe(target);
  expect(firstResultGlassPreparation(state,fact,record,target,prepared)).toBe(prepared);
  expect(firstResultGlassPreparation(state,fact,record,target,prepared,{...prepared,side:'left'})).toBeUndefined();
  expect(firstResultGlassPreparation(state,fact,record,target,{...target,rival:'Mia & Leo'})).toBeUndefined();
  expect(firstResultGlassPreparation(state,fact,{...record,matchId:'old'},target)).toBeUndefined();
  expect(firstResultGlassPreparation(state,fact,record,{...target,development:'quick'})).toBeUndefined();
  expect(firstResultGlassPreparation(state,undefined,record,target)).toBeUndefined();
});
