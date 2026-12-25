import { expect, it } from 'vitest';
import type { DeltaState } from '../w19/deltaEngine';
import { closedUntil } from '../talentV03/closedUntil';
import { netShareOf, readNetShare, rememberNetShare } from './netShare';

const hit = (actor: string, z: number, incoming = 10) => ({ kind: 'stroke', actor, z, incoming });
const points = (n: number) => [{ events: Array.from({ length: n }, () => [hit('alex', 3), hit('mateo', -8), hit('mia', -4.2), hit('alex', 9, 0)]).flat() }] as never;

it('counts balls in play by pair and leaves serves out', () => {
  expect(readNetShare(points(1))).toEqual({ ours: [1, 2], theirs: [1, 1] });
});
it('answers only for the set just verified, and only with enough balls', () => {
  const record = { matchId: 'a' } as never;
  rememberNetShare(record, points(12));
  expect(netShareOf(record)).toEqual({ ours: [12, 24], theirs: [12, 12] });
  expect(netShareOf({ matchId: 'b' } as never)).toBeUndefined();
  rememberNetShare(record, points(3));
  expect(netShareOf(record)).toBeUndefined();
});
it('names what has to end before points and techniques open', () => {
  const at = (x: object) => closedUntil({ draft: null, ...x } as unknown as DeltaState);
  expect(at({ tour: { active: {} } })).toBe('After the Arena tour');
  expect(at({ development: { home: {} } })).toBe('After training');
  expect(at({})).toBeUndefined();
});
