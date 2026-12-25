import { describe, expect, it } from 'vitest';
import { PracticePoint, SCENARIOS } from '../livePractice/simulation';
import type { PresentationActorState } from '../integratedMatch/contract';
import { CourtGait, footAt, REACH, strideOf } from './courtGait';

const MS = 1000 / 60;
const actor = (action: string, x: number) => ({ id: 'alex', action, position: { mode: 'world-3d', x, z: 5, jumpY: 0 }, kinematics: { leanRad: .02, crouchPx: 0, isPlanted: false, shuffleStep: 2 } }) as unknown as PresentationActorState;

describe('steps on the Career World court', () => {
  it('keeps a foot still on the court while the body passes over it', () => {
    for (const [vx, vz] of [[3, 0], [-5, 0], [0, 3], [-2, -2.5]] as const) {
      const gait = new CourtGait(), planted = { left: 0, right: 0 };
      let last: { left: number[]; right: number[] } | undefined;
      for (let i = 0; i < 120; i++) {
        const x = vx * i / 60, z = vz * i / 60, legs = gait.step('a', x, z, i * MS);
        if (!legs || i < 30) continue;
        const now = { left: [x + legs.left.x, z + legs.left.z], right: [x + legs.right.x, z + legs.right.z] };
        for (const side of ['left', 'right'] as const) if (last && legs[side].lift === 0 && last[side].length === 2) {
          expect(Math.hypot(now[side][0]! - last[side][0]!, now[side][1]! - last[side][1]!)).toBeLessThan(.02);
          planted[side]++;
        }
        last = { left: legs.left.lift ? [] : now.left, right: legs.right.lift ? [] : now.right };
      }
      expect(Math.min(planted.left, planted.right)).toBeGreaterThan(8);
    }
  });

  it('never stretches a leg past its reach and has no jump between two moments of a step', () => {
    for (const speed of [.5, 2, 4, 6]) {
      const stride = strideOf(speed);
      for (let p = 0; p < 1; p += .01) {
        const a = footAt(p, stride, speed), b = footAt(p + .01, stride, speed);
        expect(Math.abs(a.along)).toBeLessThanOrEqual(REACH + 1e-9);
        expect(Math.abs(a.along - b.along)).toBeLessThan(.03);
        expect(a.lift).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it('returns to the painted stance after a stop and ignores a new place', () => {
    const gait = new CourtGait();
    for (let i = 0; i <= 30; i++) gait.step('a', i * .06, 0, i * MS);
    expect(gait.step('a', 31 * .06, 0, 31 * MS)).toBeDefined();
    for (let i = 32; i < 60; i++) gait.step('a', 31 * .06, 0, i * MS);
    expect(gait.step('a', 31 * .06, 0, 60 * MS)).toBeUndefined();
    expect(gait.step('a', -3, 5, 61 * MS)).toBeUndefined();
  });

  it('shows no pose that runs the wrong way, and leaves strokes as painted', () => {
    const gait = new CourtGait();
    let shown = actor('run_left', 0);
    for (let i = 0; i < 30; i++) shown = gait.dress([actor('run_left', -i * .07)], i * MS)[0]!;
    expect(shown.action).toBe('ready');
    expect(shown.kinematics).toMatchObject({ leanRad: .02, shuffleStep: undefined });
    expect(shown.kinematics?.legs).toBeDefined();
    const stroke = actor('forehand', -2.1);
    expect(gait.dress([stroke], 30 * MS)[0]).toBe(stroke);
  });

  it('gives almost all travel between strokes real steps in played points', () => {
    let travelled = 0, stepped = 0;
    for (const scenario of SCENARIOS) for (let seed = 1; seed <= 4; seed++) {
      const point = new PracticePoint(scenario, seed), gait = new CourtGait();
      while (!point.result && point.tick < 900) {
        point.step(null);
        for (const a of point.athletes) {
          const legs = gait.step(a.id, a.x, a.z, point.tick * MS), ground = Math.hypot(a.vx, a.vz) / 60;
          if (!a.stroke) { travelled += ground; if (legs) stepped += ground; }
        }
      }
    }
    expect(stepped / travelled).toBeGreaterThan(.95);
  });
});
