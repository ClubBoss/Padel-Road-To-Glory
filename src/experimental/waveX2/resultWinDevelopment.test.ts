import { expect, it } from 'vitest';
import { createArchiveCareer } from '../v10g/sportFirst';
import type { LiveMatchRecord } from '../liveSettlement/record';
import { preparationChoice } from './rematchPreparation';
import { resultWinDevelopmentTarget } from './resultWinDevelopment';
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
