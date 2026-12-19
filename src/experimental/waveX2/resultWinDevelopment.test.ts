import { freshInc, INC_VERSION_V2 } from "../incrementalV02/state";
import { resultTrainerInvestment } from "./resultTrainerInvestment";
import { startHomeProgram } from "../v10c/development";

import { expect, it } from 'vitest';
import { createArchiveCareer } from '../v10g/sportFirst';
import type { LiveMatchRecord } from '../liveSettlement/record';
import { preparationChoice, readPreparationTarget, writePreparationTarget } from './rematchPreparation';
import { resultWinDevelopmentTarget, resultGearPreparationTarget } from './resultWinDevelopment';
import { matchIntent } from './waveX2Model';

const state = { ...createArchiveCareer(1000, 'sport-stable'), matchSeq: 1, localWins: 1 };
const result = { source: 'live', rival: 'Mia & Leo', won: true, scoreLabel: '4–1' } as const;
const next = matchIntent(state)!;
const record = { matchId: 'last-live', setup: { seq: 1, frontierIndex: 0, champion: false, rivalName: result.rival,
  courtSideV1: 'left', styles: { near: 'attacking' } },
  outcome: { winner: 'near', finalScore: { gamesPlayer: 4, gamesOpponent: 1, setsWonPlayer: 1, setsWonOpponent: 0 } } } as LiveMatchRecord;
const proof = { record, latestCredit: record.matchId };

it('pins the actual different Live next opponent through development without inheriting the preceding match choices', () => {
  expect(next.rivalName).toBe('Nora & Sam');
  const target = resultWinDevelopmentTarget(state, result, next, proof);
  expect(target).toEqual({ career: 1000, seq: 1, frontier: 0, rival: 'Nora & Sam', champion: false, development: 'live' });
  expect(preparationChoice({ ...state, clockMs: 3000 }, target, true)).toEqual({ kind: 'ordinary', name: 'Nora & Sam' });
  expect(preparationChoice({ ...state, matchSeq: 2 }, target, true)).toBeUndefined();
  expect(preparationChoice(state, target, false)).toBeUndefined();
});

it('does not synthesize a target for stale receipts, titles, series, rivals or modes', () => {
  for (const receipt of [{ ...result, won: false }, { ...result, champion: true }, { ...result, scoreLabel: '4–2' }])
    expect(resultWinDevelopmentTarget(state, receipt, next, proof)).toBeUndefined();
  for (const target of [null, { ...next, live: false }, { ...next, champion: true },
    { ...next, ordinaryName: result.rival, rivalName: result.rival }, { ...next, ordinaryName: 'Unknown', rivalName: 'Unknown' }])
    expect(resultWinDevelopmentTarget(state, result, target, proof)).toBeUndefined();
  for (const mismatch of [{ ...proof, latestCredit: 'past' },
    { ...proof, record: { ...record, setup: { ...record.setup, frontierIndex: 1 } } },
    { ...proof, record: { ...record, setup: { ...record.setup, bo3Leg: { version: 'bo3-rpg-v2', ordinal: 0, first: 'near' } as const } } }])
    expect(resultWinDevelopmentTarget(state, result, next, mismatch)).toBeUndefined();
});

it('offers only an affordable primary trainer that raises real drill yield, while holding stays available', () => {
  const balances = {...state,athlete:{...state.athlete,economy:{...state.athlete.economy,cashCents:5000}}};
  const inc = freshInc(balances,'phase2-200',undefined,INC_VERSION_V2);
  expect(resultTrainerInvestment(balances,inc,5000,48)).toMatchObject({track:'power',cost:2000,remaining:3000});
  for (const unsupported of [
    resultTrainerInvestment(balances,inc,4999,48),
    resultTrainerInvestment(balances,inc,5000,0),
    resultTrainerInvestment(startHomeProgram(balances,'power'),inc,5000,48),
    resultTrainerInvestment({...balances,athlete:{...balances.athlete,axes:{power:30,agility:30,control:30}}},inc,5000,48),
  ]) expect(unsupported).toBeUndefined();
});

it('preserves the verified next set through earned gear review even when the player reloads before Match setup', () => {
  const verified = resultWinDevelopmentTarget(state, result, next, proof);
  const prepared = resultGearPreparationTarget(state, verified, next);
  expect(prepared).toMatchObject({ rival: 'Nora & Sam', development: 'live', champion: false });
  const memory = new Map<string, string>();
  writePreparationTarget('same earned gear career', prepared, {
    setItem: (key, value) => { memory.set(key, value); },
    removeItem: key => { memory.delete(key); },
  });
  const restored = readPreparationTarget('same earned gear career', { getItem: key => memory.get(key) ?? null });
  expect(preparationChoice({ ...state, clockMs: 3000 }, restored, true)).toEqual({ kind: 'ordinary', name: 'Nora & Sam' });
  expect(restored?.plan).toBeUndefined();
  expect(restored?.side).toBeUndefined();
  expect(preparationChoice({ ...state, matchSeq: 2 }, restored, true)).toBeUndefined();

  expect(resultGearPreparationTarget(state, undefined, next)).toBeUndefined();
  expect(resultGearPreparationTarget(state, verified, matchIntent(state, {kind:'ordinary',name:'Mia & Leo'}))).toBeUndefined();
  expect(resultGearPreparationTarget(state, verified, { ...next, champion: true })).toBeUndefined();
  expect(resultGearPreparationTarget(state, verified, { ...next, live: false })).toBeUndefined();
  expect(resultGearPreparationTarget({ ...state, trialPartner:'partner_sofia' }, verified, next)).toBeUndefined();
});
