import { describe, expect, it } from 'vitest';
import {
  accrue, audienceRate, careerLevel, careerXpThreshold, LEGACY_XP_THRESHOLDS, titleFans, bankCapacity, bulkQuote, contentFans, CONTROL_160, effortRequirement, famePermille, globalOrdinal,
  matchFans, movePrice, PHASE2, price, tierCap, tierStart, totalLevels, trainingBonus, xpForLevel, yieldAt,
} from './economy';

describe('V0.2 economy matches the Phase 2 model (model.py reference values)', () => {
  it('prices, yields, tiers, move, effort, XP and audience equal the reference numbers', () => {
    expect([0, 1, 9, 23, 24, 49, 198].map(g => price(PHASE2, g))).toEqual([2000, 2120, 3379, 7639, 8098, 34755, 204923289]);
    expect([0, 1, 8, 9, 23, 24, 48, 49, 199].map(g => yieldAt(PHASE2, g))).toEqual([1000, 1100, 1800, 2850, 4950, 7650, 13050, 19912, 803452]);
    expect([tierStart(PHASE2, 1), tierCap(PHASE2, 0), tierCap(PHASE2, 1), movePrice(PHASE2, 0)]).toEqual([24, 24, 25, 40490]);
    expect([0, 12, 13, 20, 29].map(l => effortRequirement(PHASE2, l))).toEqual([10, 70, 120, 4725, 457480]);
    expect(effortRequirement(PHASE2, 30)).toBeNull();
    expect([1, 5, 10].map(l => xpForLevel(PHASE2, l))).toEqual([10, 61, 159]);
    expect(audienceRate(PHASE2, 1000)).toBe(3000);
    expect(audienceRate(PHASE2, 250)).toBe(923);
    expect(audienceRate(PHASE2, 0)).toBe(0);
  });

  it('keeps 200 and 160 levels configurable and the last move impossible', () => {
    for (const c of [PHASE2, CONTROL_160]) {
      const last = c.maxTiers - 1;
      expect(globalOrdinal(c, last, tierCap(c, last)) + 1).toBe(totalLevels(c));
      expect(movePrice(c, last)).toBeNull();
    }
    expect(totalLevels(PHASE2)).toBe(200);
    expect(totalLevels(CONTROL_160)).toBe(160);
  });

  it('tier continuity: the previous tier maximum yields exactly the next tier minimum', () => {
    for (const c of [PHASE2, CONTROL_160])
      for (let t = 0; t < c.maxTiers - 1; t++)
        expect(yieldAt(c, globalOrdinal(c, t, tierCap(c, t)))).toBe(yieldAt(c, globalOrdinal(c, t + 1, 0)));
  });

  it('bulk quotes are exact sums, stop at cash and at the tier cap', () => {
    const one = bulkQuote(PHASE2, 0, 0, 2000, 1);
    expect(one).toEqual({ count: 1, cost: 2000, nextPrice: 2120 });
    expect(bulkQuote(PHASE2, 0, 0, 4119)).toMatchObject({ count: 1, cost: 2000 });
    expect(bulkQuote(PHASE2, 0, 0, 4120)).toMatchObject({ count: 2, cost: 4120 });
    const all = bulkQuote(PHASE2, 0, 0, Number.MAX_SAFE_INTEGER);
    let sum = 0;
    for (let g = 0; g < 24; g++) sum += price(PHASE2, g);
    expect(all).toEqual({ count: 24, cost: sum, nextPrice: null });
    expect(bulkQuote(PHASE2, 0, 24, Number.MAX_SAFE_INTEGER)).toEqual({ count: 0, cost: 0, nextPrice: null });
    expect(bulkQuote(PHASE2, 1, 3, 0)).toEqual({ count: 0, cost: 0, nextPrice: price(PHASE2, 24 + 3) });
  });

  it('fans, fame and content follow the Phase 2 rules; the computer raises fans, not income', () => {
    expect(matchFans(PHASE2, true, false, 0)).toBe(6);
    expect(matchFans(PHASE2, false, false, 3)).toBe(2);
    expect(matchFans(PHASE2, true, true, 1)).toBe(12 + 120);
    expect(famePermille(PHASE2, 2)).toBe(3000);
    expect(contentFans(PHASE2, 1000, 0)).toBe(20);
    expect(contentFans(PHASE2, 2850, 1)).toBe(57 * 2);
    expect(trainingBonus(12, 1000)).toBe(0);
    expect(trainingBonus(12, 2850)).toBe(22);
  });

  it('accrual is integer-exact whatever the step size, and the bank is bounded', () => {
    let rem = 0, total = 0;
    for (let i = 0; i < 3600; i++) { const a = accrue(923, 1000, rem); total += a.gained; rem = a.remainder; }
    expect(total).toBe(accrue(923, 3_600_000, 0).gained);
    expect(total).toBe(923);
    expect(bankCapacity(PHASE2, 600 + 3000)).toBe(28800);
  });

  it('character XP keeps the legacy thresholds (D19 skill points) and grows +10% per level above 8', () => {
    for (let L = 1; L <= 8; L++) expect(careerXpThreshold(PHASE2, L)).toBe(LEGACY_XP_THRESHOLDS[L - 1]);
    expect([9, 10, 11].map(L => careerXpThreshold(PHASE2, L))).toEqual([160 + 39, 160 + 39 + 42, 160 + 39 + 42 + 47]);
    expect([0, 9, 10, 159, 160, 199].map(x => careerLevel(PHASE2, x))).toEqual([0, 0, 1, 7, 8, 9]);
    for (let L = 1; L < 40; L++) expect(careerXpThreshold(PHASE2, L + 1)).toBeGreaterThan(careerXpThreshold(PHASE2, L));
  });

  it('title fans: first title in full, a repeat at a quarter', () => {
    expect(titleFans(PHASE2, 0, false)).toBe(60);
    expect(titleFans(PHASE2, 3, false)).toBe(240);
    expect(titleFans(PHASE2, 3, true)).toBe(60);
  });
});
