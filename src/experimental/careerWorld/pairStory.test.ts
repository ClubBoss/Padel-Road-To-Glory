import { expect, it } from 'vitest';
import type { DeltaState } from '../w19/deltaEngine';
import { pairPage } from './albumPage';
import { freshWorldBlock, rememberPair, validWorld, type SetFact } from './model';

const fact = (seq: number, won: boolean, a: number, b: number): SetFact => ({ seq, live: true, rival: 'Rossi / Vale', won, gamesFor: a, gamesAgainst: b, champion: false, ranked: false, veteran: false, partner: 'partner_sofia' });
const state = (played: number, wins: number) => ({ athlete: { story: { pairHistory: { partner_sofia: { played, wins, sessions: 0 } } } } }) as unknown as DeltaState;

it('remembers the first set together and the closest win', () => {
  let pairs = rememberPair(undefined, fact(1, false, 3, 6), true);
  pairs = rememberPair(pairs, fact(2, true, 6, 1), false);
  pairs = rememberPair(pairs, fact(3, true, 7, 6), false);
  pairs = rememberPair(pairs, fact(4, true, 6, 5), false); // an equal margin keeps the earlier set
  const world = { ...freshWorldBlock(), seq: 4, pairs, titles: [['club-0', 3, 'Rossi / Vale', 7, 6] as const], mates: { 'club-0': 'partner_sofia' } };
  expect(validWorld(world)).toBe(true);
  expect(pairPage('partner_sofia', { state: state(4, 3), world })).toMatchObject({ tally: [3, 1], titles: ['club-0'], sets: [{ score: '3:6', won: false }, { score: '7:6', won: true }] });
});
it('never calls a later set the first one, and refuses damaged rows', () => {
  const pairs = rememberPair(undefined, fact(9, false, 2, 6), false), world = { ...freshWorldBlock(), seq: 9 };
  expect(pairs.partner_sofia).toEqual({});
  expect(pairPage('partner_sofia', { state: state(12, 7), world: { ...world, pairs } })?.sets).toEqual([]);
  expect(pairPage('partner_lucas', { state: state(12, 7), world })).toBeUndefined();
  expect(validWorld({ ...world, pairs: { stranger: {} } })).toBe(false);
  expect(validWorld({ ...world, pairs: { partner_sofia: { close: [9, 'Rossi / Vale', 0, 2, 6] } } })).toBe(false);
});
