import { describe, expect, it } from 'vitest';
import { PHASE2_V2, globalOrdinal, movePrice, price, tierCap, tierStart, TRAINING_TRACKS, TRACKS } from '../../src/experimental/incrementalV02/economy';
import { cumulativeHomeCosts, HOME_PILOT_LABEL, pilotMovePrice, pilotTrainerPrice, projectHomeBudget } from './home';

describe('isolated continuous home affordability challenger', () => {
  const c = PHASE2_V2;
  it('keeps baseline prices, trainer gates and move boundary exact in the comparator', () => {
    const all = cumulativeHomeCosts(c, false);
    const firstMove = TRACKS.length * Array.from({ length: tierCap(c, 0) }, (_, i) => price(c, globalOrdinal(c, 0, i))).reduce((a,b)=>a+b,0) + movePrice(c,0)!;
    expect(all[0]).toEqual({ home: 1, cashCents:0 });
    expect(all[1]).toEqual({home:2,cashCents:firstMove});
    expect(projectHomeBudget(c, firstMove-1, false)).toMatchObject({home:1, purchases:120});
    expect(projectHomeBudget(c, firstMove, false)).toMatchObject({home:2, purchases:120, remainingCents:0});
    expect(TRAINING_TRACKS.length).toBe(4);
  });
  it('prices are monotone, finite, integer cents, continuous around Home 4 and beneath baseline', () => {
    const boundary = tierStart(c,3);
    expect(HOME_PILOT_LABEL).toBeTruthy();
    expect(pilotTrainerPrice(c,0)).toBe(600);
    for(let g=0;g<c.maxTiers*c.levelsPerTier;g++) {
      const p=pilotTrainerPrice(c,g);
      expect(Number.isSafeInteger(p)).toBe(true);
      expect(p).toBeGreaterThan(0);
      expect(p).toBeLessThan(price(c,g));
      if(g>0)expect(p).toBeGreaterThanOrEqual(pilotTrainerPrice(c,g-1));
    }
    expect(pilotTrainerPrice(c,boundary+1)/pilotTrainerPrice(c,boundary)).toBeCloseTo(1.04,2);
    expect(pilotTrainerPrice(c,boundary)/pilotTrainerPrice(c,boundary-1)).toBeCloseTo(1.018,2);
  });
  it('advances only after all five tracks purchased and move affordable; no free benefits', () => {
    const costs=cumulativeHomeCosts(c,true);
    expect(costs.map(row=>row.home)).toEqual([1,2,3,4,5,6,7,8]);
    for(let i=1;i<costs.length;i++){
      const {home,cashCents}=costs[i]!;
      expect(projectHomeBudget(c,cashCents-1,true).home).toBe(home-1);
      const reached=projectHomeBudget(c,cashCents,true);
      expect(reached).toMatchObject({home, remainingCents:0});
      expect(reached.purchases).toBe(tierStart(c,home-1)*TRACKS.length);
      expect(reached.local.every(x=>x===0)).toBe(true);
    }
    expect(pilotMovePrice(c,7)).toBeNull();
    expect(pilotMovePrice(c,2)).toBe(c.moveMult*pilotTrainerPrice(c,tierStart(c,3)));
    expect(projectHomeBudget(c,0,true)).toMatchObject({home:1,purchases:0,remainingCents:0});
  });
  it('ordinary partial budget reaches meaningful homes and later aspirations stay large', () => {
    const costs=cumulativeHomeCosts(c,true);
    expect(costs[1]!.cashCents/100).toBeLessThan(1_000);
    expect(costs[3]!.cashCents/100).toBeLessThan(5_000);
    expect(costs[7]!.cashCents/100).toBeGreaterThan(100_000);
    const baseline=projectHomeBudget(c,500_000,false);
    const pilot=projectHomeBudget(c,500_000,true);
    expect(baseline.home).toBe(1);
    expect(pilot.home).toBe(4);
    expect(pilot.remainingCents).toBeGreaterThanOrEqual(0);
    expect(pilot.totalSpentCents+pilot.remainingCents).toBe(500_000);
  });
});
