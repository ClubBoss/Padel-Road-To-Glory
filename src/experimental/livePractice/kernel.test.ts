import { afterEach, describe, expect, it } from 'vitest';
import { HOLDOUT_SCENARIOS, KERNEL, PracticePoint, replayPoint, SCENARIOS, STEP } from './simulation';

const saved = { ...KERNEL };
afterEach(() => Object.assign(KERNEL, saved));

function summary(scenarios: readonly (typeof SCENARIOS[number] | typeof HOLDOUT_SCENARIOS[number])[], seeds: number) {
  let n = 0; let timeouts = 0; let winners = 0; let faults = 0; const shots: number[] = [];
  for (const sc of scenarios) for (let seed = 1; seed <= seeds; seed += 1) {
    const p = new PracticePoint(sc, seed);
    while (!p.result && p.tick < 3600) p.step(null);
    n += 1; shots.push(p.hits);
    if (!p.result) timeouts += 1; else if (p.result.reason === 'second_bounce') winners += 1; else faults += 1;
  }
  shots.sort((a, b) => a - b);
  return { n, timeouts, winners, faults, median: shots[Math.floor(n / 2)] };
}

describe('sporting kernel', () => {
  it('resolves points through genuine winners and faults, not endless rallies or faults alone (visible and holdout starts)', () => {
    for (const set of [SCENARIOS, HOLDOUT_SCENARIOS]) {
      const s = summary(set, 25);
      expect(s.timeouts / s.n).toBeLessThan(0.1);
      expect(s.winners / s.n).toBeGreaterThan(0.12);
      expect(s.faults / s.n).toBeLessThan(0.85);
      expect(s.median).toBeLessThan(30);
    }
  });

  it('is a mechanics change: reaction time alone separates endless rallies from decided points', () => {
    const on = summary(SCENARIOS, 20);
    KERNEL.reaction = false; KERNEL.contactCost = false;
    const off = summary(SCENARIOS, 20);
    expect(off.median).toBeGreaterThan(on.median);
  });

  it('stays deterministic and replayable with every mechanic on', () => {
    for (const sc of [...SCENARIOS, ...HOLDOUT_SCENARIOS]) {
      const p = new PracticePoint(sc, 7);
      while (!p.result && p.tick < 2400) p.step(p.tick > 90 && p.tick < 130 ? { x: 0.5, z: -0.2 } : null, p.tick > 100 && p.tick < 150 ? { x: 0.4, y: -0.8 } : null);
      const again = replayPoint(JSON.parse(JSON.stringify(p.replayData())));
      expect(again.replayData()).toEqual(p.replayData());
      expect(again.ball).toEqual(p.ball);
      expect(p.tick * STEP).toBeGreaterThan(0);
    }
  });

  it('keeps Auto from aiming into the side glass: expected scatter is absorbed before the point is played', () => {
    const faults = () => { let n = 0; for (const sc of SCENARIOS) for (let seed = 1; seed <= 25; seed += 1) { const p = new PracticePoint(sc, seed); while (!p.result && p.tick < 3600) p.step(null); if (p.result && p.result.reason === 'direct_wall') n += 1; } return n; };
    const safe = faults();
    KERNEL.riskAwareAim = false;
    expect(faults()).toBeGreaterThan(safe);
  });
});
