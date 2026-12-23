import { describe, expect, it } from 'vitest';
import { rivalries } from './CareerCompass';
import type { DeltaState } from '../w19/deltaEngine';

const world = (rivals: Record<string, { played: number; won: number }>) => ({ world: { rivals } } as unknown as Pick<DeltaState, 'world'>);

describe('Premium Career rivalries', () => {
  it('names each relationship from the recorded sets only, most played first', () => {
    const r = rivalries(world({ 'A & B': { played: 12, won: 1 }, 'C & D': { played: 6, won: 0 }, 'E & F': { played: 7, won: 6 }, 'G & H': { played: 4, won: 2 }, 'I & J': { played: 2, won: 1 }, 'K & L': { played: 0, won: 0 } }), 5);
    expect(r.map(x => [x.name, x.tone, x.won, x.lost])).toEqual([
      ['A & B', 'bogey', 1, 11], ['E & F', 'owned', 6, 1], ['C & D', 'first-win', 0, 6], ['G & H', 'even', 2, 2], ['I & J', 'rivals', 1, 1],
    ]);
  });
  it('is empty without a recorded set', () => {
    expect(rivalries(world({}))).toEqual([]);
    expect(rivalries({} as Pick<DeltaState, 'world'>)).toEqual([]);
  });
});
