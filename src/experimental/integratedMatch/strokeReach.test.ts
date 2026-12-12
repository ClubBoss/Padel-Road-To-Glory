import { describe, expect, it } from 'vitest';
import { computeCourtStageRect, projectCourtToStage } from './courtProjection';
import { DEFAULT_REACH_BOUNDS, solveStrokeReach, strokeReachWeights, type StrokeReachInput } from './strokeReach';
import { predictStrike } from '../livePractice/practiceFrame';
import { PracticePoint, SCENARIOS } from '../livePractice/simulation';

const stage = computeCourtStageRect(393, 852, 'Cplus');
const floor = (x: number, z: number) => projectCourtToStage(x, 0, z, stage, 'Cplus');

function input(athlete: { x: number; z: number }, target: { x: number; y: number; z: number }, overhead = false): StrokeReachInput {
  const foot = floor(athlete.x, athlete.z);
  return {
    athlete,
    target,
    targetScreen: projectCourtToStage(target.x, target.y, target.z, stage, 'Cplus'),
    projectFloor: floor,
    // A right-side hand at chest height and an upright racket, as in the rear-facing poses.
    handOffset: { x: 20 * foot.scale, y: -50 * foot.scale },
    baseScale: foot.scale,
    racketRotation: 0.4,
    sweetLocal: { x: 0, y: -14 * foot.scale },
    overhead,
    bounds: DEFAULT_REACH_BOUNDS,
  };
}

describe('shared stroke reach', () => {
  it('keeps every degree of freedom inside its bound and reduces the miss', () => {
    for (const [athlete, target] of [
      [{ x: 0.9, z: 3.7 }, { x: 0.86, y: 0.98, z: 2.85 }],
      [{ x: 1.6, z: 8.4 }, { x: 1.92, y: 0.52, z: 8.22 }],
      [{ x: -3.1, z: -7.3 }, { x: -3.06, y: 0.34, z: -6.45 }],
      [{ x: 4.2, z: -5.9 }, { x: 4.6, y: 0.54, z: -6.7 }],
    ] as const) {
      const solved = solveStrokeReach(input(athlete, target));
      const none = solveStrokeReach({ ...input(athlete, target), bounds: { ...DEFAULT_REACH_BOUNDS, stepM: 0, leanRad: 0, wristRad: 0 } });
      expect(Math.abs(solved.leanDelta)).toBeLessThanOrEqual(DEFAULT_REACH_BOUNDS.leanRad + 1e-9);
      expect(Math.abs(solved.wristDelta)).toBeLessThanOrEqual(DEFAULT_REACH_BOUNDS.wristRad + 1e-9);
      expect(Math.hypot(solved.stepX, solved.stepZ)).toBeLessThanOrEqual(DEFAULT_REACH_BOUNDS.stepM + 1e-9);
      expect(solved.residualPx).toBeLessThanOrEqual(none.residualPx);
    }
  });

  it('never steps past the contact floor point and keeps clear of a low ball', () => {
    const athlete = { x: 0.9, z: 3.7 };
    const target = { x: 0.86, y: 0.5, z: 3.3 };
    const s = solveStrokeReach(input(athlete, target));
    const gap = Math.hypot(target.x - (athlete.x + s.stepX), target.z - (athlete.z + s.stepZ));
    const along = (s.stepX * (target.x - athlete.x) + s.stepZ * (target.z - athlete.z)) / Math.hypot(target.x - athlete.x, target.z - athlete.z);
    expect(along).toBeLessThanOrEqual(Math.hypot(target.x - athlete.x, target.z - athlete.z) + 1e-9);
    expect(gap).toBeGreaterThanOrEqual(Math.min(0.4, DEFAULT_REACH_BOUNDS.bodyClearanceM) - 1e-6);
  });

  it('is deterministic and changes little for a small change in input', () => {
    const a = solveStrokeReach(input({ x: 0.9, z: 3.7 }, { x: 0.86, y: 0.98, z: 2.85 }));
    const b = solveStrokeReach(input({ x: 0.9, z: 3.7 }, { x: 0.86, y: 0.98, z: 2.85 }));
    const c = solveStrokeReach(input({ x: 0.905, z: 3.7 }, { x: 0.86, y: 0.98, z: 2.85 }));
    expect(b).toEqual(a);
    expect(Math.hypot(c.stepX - a.stepX, c.stepZ - a.stepZ)).toBeLessThan(0.08);
  });

  it('eases in through the wind-up, holds at contact and releases a missed stroke', () => {
    expect(strokeReachWeights(6, false).body).toBe(0);
    expect(strokeReachWeights(0, true)).toEqual({ body: 1, racket: 1 });
    expect(strokeReachWeights(-1, false)).toEqual({ body: 0, racket: 0 });
    expect(strokeReachWeights(-20, true)).toEqual({ body: 0, racket: 0 });
    let prev = 0;
    for (let t = 6; t >= 1; t -= 1) {
      const w = strokeReachWeights(t, false).body;
      expect(w).toBeGreaterThanOrEqual(prev);
      prev = w;
    }
  });
});

describe('strike forecast', () => {
  it('forecasts the exact kernel contact without touching the live point', () => {
    let checked = 0;
    for (const scenario of SCENARIOS) for (let seed = 1; seed <= 6; seed += 1) {
      const point = new PracticePoint(scenario, seed);
      const forecasts = new Map<string, { x: number; y: number; z: number }>();
      while (!point.result && point.tick < 2400) {
        point.step(null);
        for (const actor of point.athletes) {
          if (!actor.stroke || actor.stroke.madeContact) continue;
          const before = JSON.stringify(point.ball);
          const serving = point.serve?.server === actor.id && !point.events.some(e => e.kind === 'serve');
          const f = predictStrike(point, actor, serving);
          expect(JSON.stringify(point.ball)).toBe(before);
          if (f && f.ticksToImpact === 1) forecasts.set(`${actor.id}:${actor.stroke.impact}`, f);
        }
        const last = point.events.at(-1);
        if (last?.kind === 'stroke' && last.tick === point.tick) {
          const f = forecasts.get(`${last.actor}:${last.tick}`);
          if (f) {
            expect(f.x).toBeCloseTo(last.x, 6);
            expect(f.y).toBeCloseTo(last.y, 6);
            expect(f.z).toBeCloseTo(last.z, 6);
            checked += 1;
          }
        }
      }
    }
    expect(checked).toBeGreaterThan(20);
  });
});
