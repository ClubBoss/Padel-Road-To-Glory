import { describe, expect, it } from 'vitest';
import { PracticePoint, SCENARIOS } from '../livePractice/simulation';
import type { PresentationActorState } from '../integratedMatch/contract';
import { CourtGait, REACH } from './courtGait';

const MS = 1000 / 60;
const actor = (action: string, x: number) => ({ id: 'alex', isHero: true, action, position: { mode: 'world-3d', x, z: 5, jumpY: 0 }, kinematics: { leanRad: .02, crouchPx: 0, isPlanted: false, shuffleStep: 2 } }) as unknown as PresentationActorState;
const SIDES = ['left', 'right'] as const;

describe('steps on the Career World court', () => {
  it('keeps the feet on their spots while the body only shifts its weight', () => {
    const gait = new CourtGait();
    gait.step('a', 0, 0, 0);
    for (let i = 1; i < 120; i++) {
      const x = .15 * Math.sin(i / 14), { legs } = gait.step('a', x, 0, i * MS);
      for (const side of SIDES) { expect(legs[side].lift).toBe(0); expect(x + legs[side].x).toBeCloseTo(0, 9); }
    }
  });

  it('steps at a human pace in played points, with little sliding and no leg beyond its reach', () => {
    let seconds = 0, steps = 0, slid = 0, ground = 0, turns = 0;
    for (const scenario of SCENARIOS) for (let seed = 1; seed <= 4; seed++) {
      const point = new PracticePoint(scenario, seed), gait = new CourtGait(), last = new Map<string, { air: boolean; x: number; z: number }>(), faced = new Map<string, number>();
      while (!point.result && point.tick < 900) {
        point.step(null);
        for (const a of point.athletes) {
          const { legs, facing } = gait.step(a.id, a.x, a.z, point.tick * MS);
          seconds += 1 / 60; ground += Math.hypot(a.vx, a.vz) / 60;
          if ((faced.get(a.id) ?? facing) !== facing) turns++;
          faced.set(a.id, facing);
          for (const side of SIDES) {
            const f = legs[side], key = a.id + side, was = last.get(key), air = f.lift > 0, x = a.x + f.x, z = a.z + f.z;
            expect(Math.hypot(f.x, f.z)).toBeLessThanOrEqual(REACH + 1e-9);
            if (was && air && !was.air) steps++;
            if (was && !air && !was.air) slid += Math.hypot(x - was.x, z - was.z) / 2;
            last.set(key, { air, x, z });
          }
        }
      }
    }
    // The first version made 4.3 steps a second for every player, all the time: too restless to watch.
    expect(steps / seconds).toBeLessThan(3.5);
    expect(slid / ground).toBeLessThan(.15);
    expect(turns / seconds).toBeLessThan(.35);
  });

  it('brings the feet back under the body after a stop and forgets an old place', () => {
    const gait = new CourtGait();
    for (let i = 0; i <= 30; i++) gait.step('a', i * .06, 0, i * MS);
    for (let i = 31; i < 140; i++) gait.step('a', 1.8, 0, i * MS);
    for (const side of SIDES) expect(Math.abs(gait.step('a', 1.8, 0, 140 * MS).legs[side].x)).toBeLessThan(.1);
    expect(gait.step('a', -3, 5, 141 * MS).legs).toEqual({ left: { x: 0, z: 0, lift: 0 }, right: { x: 0, z: 0, lift: 0 } });
  });

  it('turns once for a clear change of side, closing before it opens, and ignores a twitch', () => {
    const gait = new CourtGait();
    let x = 0, at = 0;
    const go = (speed: number, ticks: number) => Array.from({ length: ticks }, () => gait.step('a', x += speed / 60, 0, at += MS, true));
    expect(new Set(go(3, 40).map(g => g.facing))).toEqual(new Set([0, 1]));
    expect(go(-3, 6).concat(go(3, 40)).every(g => g.facing === 1)).toBe(true);
    const back = go(-3, 60), swap = back.findIndex(g => g.facing === -1);
    expect(swap).toBeGreaterThan(0);
    expect(back[swap - 1]!.turning).toBeGreaterThan(.7);
    expect(back.at(-1)).toMatchObject({ facing: -1, turning: 0 });
    expect(go(0, 90).at(-1)!.facing).toBe(0);
  });

  it('shows no pose that runs the wrong way, and leaves strokes as painted', () => {
    const gait = new CourtGait();
    let shown = actor('run_left', 0);
    for (let i = 0; i < 40; i++) shown = gait.dress([actor('run_left', -i * .07)], i * MS)[0]!;
    expect(shown.action).toBe('ready');
    expect(shown.kinematics).toMatchObject({ leanRad: .02, shuffleStep: undefined, facing: -1 });
    const stroke = actor('forehand', -2.8);
    expect(gait.dress([stroke], 40 * MS)[0]).toBe(stroke);
  });
});
