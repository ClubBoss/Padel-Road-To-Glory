import { describe, expect, it } from 'vitest';
import { homeMantel } from './HomeMantel';
import type { DeltaState } from '../w19/deltaEngine';

const s = (cleared: number, arenaMedals: string[] = []) => ({ cleared, arenaMedals } as unknown as DeltaState);

describe('Premium Home mantel', () => {
  it('shows only won titles and medals, with the next title marked', () => {
    const m = homeMantel(s(2, ['glass']), { open: 1, regional: 0, national: 0, world: 0 }, { tier: 0, tiers: 8 });
    expect(m.titles.map(x => x.won)).toEqual([true, true, false, false]);
    expect(m.titles.findIndex(x => x.next)).toBe(2);
    expect(m.medals.filter(x => x.won).map(x => x.event)).toEqual(['glass']);
    expect(m.cupTitles).toEqual([{ tier: 'open', count: 1 }]);
    expect(m.earned).toBe(4);
    expect(m.nextHome).toBe(1);
  });
  it('a beginner has an empty shelf and a crowned final home has no next home', () => {
    expect(homeMantel(s(0), undefined, { tier: 0, tiers: 8 }).earned).toBe(0);
    const elite = homeMantel(s(4, ['glass', 'overhead', 'precision']), undefined, { tier: 7, tiers: 8 });
    expect(elite.earned).toBe(7);
    expect(elite.titles.some(x => x.next)).toBe(false);
    expect(elite.nextHome).toBeUndefined();
  });
});

import { mantelArrivals } from './HomeMantel';
describe('mantel arrivals', () => {
  it('first visit records only; later visits name exactly what arrived', () => {
    expect(mantelArrivals(undefined, { titles: 2, medals: [], home: 1 })).toEqual({ titles: [], medals: [], home: false });
    expect(mantelArrivals({ titles: 1, medals: [], home: 0 }, { titles: 2, medals: ['glass'], home: 1 })).toEqual({ titles: [1], medals: ['glass'], home: true });
    expect(mantelArrivals({ titles: 3, medals: ['glass'], home: 4 }, { titles: 1, medals: ['glass'], home: 0 })).toEqual({ titles: [], medals: [], home: false });
  });
});
