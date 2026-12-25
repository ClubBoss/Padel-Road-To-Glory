import { describe, expect, it } from 'vitest';
import { PracticePoint, SCENARIOS } from '../livePractice/simulation';
import type { PresentationActorState } from '../integratedMatch/contract';
import { CourtGait, REACH, strokePose } from './courtGait';

const MS = 1000 / 60;
const actor = (action: string, x: number) => ({ id: 'alex', action, position: { mode: 'world-3d', x, z: 5, jumpY: 0 }, kinematics: { leanRad: .02, crouchPx: 0, isPlanted: false, shuffleStep: 2 } }) as unknown as PresentationActorState;
const SIDES = ['left', 'right'] as const;

describe('steps on the Career World court', () => {
  it('keeps the feet on their spots while the body only shifts its weight', () => {
    const gait = new CourtGait();
    gait.step('a', 0, 0, 0);
    for (let i = 1; i < 120; i++) {
      const x = .15 * Math.sin(i / 14), legs = gait.step('a', x, 0, i * MS);
      for (const side of SIDES) { expect(legs[side].lift).toBe(0); expect(x + legs[side].x).toBeCloseTo(0, 9); }
    }
  });

  it('steps at a human pace in played points, with little sliding and no leg beyond its reach', () => {
    let seconds = 0, steps = 0, slid = 0, ground = 0;
    for (const scenario of SCENARIOS) for (let seed = 1; seed <= 4; seed++) {
      const point = new PracticePoint(scenario, seed), gait = new CourtGait(), last = new Map<string, { air: boolean; x: number; z: number }>();
      while (!point.result && point.tick < 900) {
        point.step(null);
        for (const a of point.athletes) {
          const legs = gait.step(a.id, a.x, a.z, point.tick * MS);
          seconds += 1 / 60; ground += Math.hypot(a.vx, a.vz) / 60;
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
  });

  it('brings the feet back under the body after a stop and forgets an old place', () => {
    const gait = new CourtGait();
    for (let i = 0; i <= 30; i++) gait.step('a', i * .06, 0, i * MS);
    for (let i = 31; i < 140; i++) gait.step('a', 1.8, 0, i * MS);
    for (const side of SIDES) expect(Math.abs(gait.step('a', 1.8, 0, 140 * MS)[side].x)).toBeLessThan(.1);
    expect(gait.step('a', -3, 5, 141 * MS)).toEqual({ left: { x: 0, z: 0, lift: 0 }, right: { x: 0, z: 0, lift: 0 } });
  });

  it('goes through the turned stance into a stroke and out of it, and leaves serves and overhead finishes as painted', () => {
    const poses = (action: 'forehand' | 'smash' | 'serve', team: 'near' | 'far') => [5, 3, 2, 1, 0, -7, -8, -14].map(t => strokePose(action, team, t));
    expect(poses('forehand', 'near')).toEqual(['turned', 'turned', 'contact', 'contact', 'contact', 'contact', 'turned', 'turned']);
    expect(poses('forehand', 'far')).toEqual(['contact', 'contact', 'contact', 'contact', 'contact', 'contact', 'rest', 'rest']);
    expect(poses('smash', 'near')).toEqual(['turned', 'turned', 'contact', 'contact', 'contact', undefined, undefined, undefined]);
    expect(new Set(poses('serve', 'near'))).toEqual(new Set([undefined]));
  });

  it('stands on the painted feet at contact', () => {
    const gait = new CourtGait();
    let shown = actor('ready', 0);
    for (let i = 0; i < 40; i++) shown = gait.dress([{ ...actor('forehand', i * .06), team: 'near', strike: { x: 0, y: 1, z: 5, ticksToImpact: 39 - i, madeContact: i === 39 } } as PresentationActorState], i * MS)[0]!;
    const { left, right } = shown.kinematics!.legs!;
    for (const f of [left, right]) expect(Math.hypot(f.x, f.z, f.lift)).toBe(0);
  });

  it('shows no pose that runs the wrong way, and leaves strokes as painted', () => {
    const gait = new CourtGait();
    let shown = actor('run_left', 0);
    for (let i = 0; i < 40; i++) shown = gait.dress([actor('run_left', -i * .07)], i * MS)[0]!;
    expect(shown.action).toBe('ready');
    expect(shown.kinematics).toMatchObject({ leanRad: .02, shuffleStep: undefined });
    expect(shown.kinematics?.legs).toBeDefined();
    const stroke = actor('forehand', -2.8);
    expect(gait.dress([stroke], 40 * MS)[0]).toBe(stroke);
  });
});
