import { expect, it } from 'vitest';
import { sportFactsOf } from './setSportFacts';

type Points = Parameters<typeof sportFactsOf>[0];
const point = (strokes: number, winner: 'near' | 'far', terminal: object) =>
  ({ events: [...Array.from({ length: strokes }, () => ({ kind: 'stroke' })), { kind: 'point', winner, terminal }] });

it('counts own winners, points given away and the longest rally', () => {
  const points = [
    point(4, 'near', { kind: 'winner', team: 'near' }),
    point(9, 'far', { kind: 'winner', team: 'far' }),
    point(3, 'far', { kind: 'net', team: 'near' }),
    point(2, 'near', { kind: 'out', team: 'far' }),
  ] as unknown as Points;
  expect(sportFactsOf(points)).toEqual({ longestRally: 9, winners: 1, misses: 1 });
});
