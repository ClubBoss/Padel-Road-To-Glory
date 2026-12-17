import { describe, expect, it } from 'vitest';
import { LocomotionTracker } from './locomotion';
import { receiverLoad } from './practiceFrame';
import { PracticePoint, SCENARIOS, STYLES } from './simulation';

/** The pre-tracker binding: sprite chosen straight from the sign of horizontal velocity. */
function legacyAction(vx: number, vz: number, stroke: boolean) {
  return stroke ? 'stroke' : Math.hypot(vx, vz) > 0.35 ? (vx < 0 ? 'run_left' : 'run_right') : 'ready';
}

export function poseChanges(scenario: typeof SCENARIOS[number], seed: number, mode: 'legacy' | 'tracked') {
  const point = new PracticePoint(scenario, seed);
  const tracker = new LocomotionTracker();
  const last = new Map<string, string>();
  let changes = 0;
  let ticks = 0;
  while (!point.result && point.tick < 1800) {
    point.step(null);
    for (const a of point.athletes) {
      const resolved = tracker.resolve(a, point.tick).action;
      const now = mode === 'legacy' ? legacyAction(a.vx, a.vz, a.stroke !== null) : a.stroke ? 'stroke' : resolved;
      if (last.has(a.id) && last.get(a.id) !== now) changes += 1;
      last.set(a.id, now);
    }
    ticks += 1;
  }
  return { changes, seconds: ticks / 60 };
}

describe('athlete locomotion presentation', () => {
  it('changes pose far less often than binding sprites to the sign of velocity', () => {
    let legacy = 0;
    let tracked = 0;
    let seconds = 0;
    for (const scenario of SCENARIOS) for (let seed = 1; seed <= 12; seed += 1) {
      legacy += poseChanges(scenario, seed, 'legacy').changes;
      const t = poseChanges(scenario, seed, 'tracked');
      tracked += t.changes;
      seconds += t.seconds;
    }
    expect(tracked).toBeLessThan(legacy * 0.72);
  });

  it('never alters simulation state', () => {
    const a = new PracticePoint('reach', 3);
    const b = new PracticePoint('reach', 3);
    const tracker = new LocomotionTracker();
    for (let i = 0; i < 300; i += 1) {
      a.step(null);
      b.step(null);
      for (const athlete of b.athletes) tracker.resolve(athlete, b.tick);
      tracker.ballTrail(b);
    }
    expect(b.athletes).toEqual(a.athletes);
    expect(b.ball).toEqual(a.ball);
  });

  it('plants between opposite runs and uses shuffle footwork for forward travel', () => {
    const tracker = new LocomotionTracker(true, true);
    const actor = new PracticePoint('reach', 3).athletes[0]!;
    Object.assign(actor, { vx: 5, vz: 0 });
    expect(tracker.resolve(actor, 1).action).toBe('ready');
    expect(tracker.resolve(actor, 7).action).toBe('run_right');
    actor.vx = -5;
    expect(tracker.resolve(actor, 8).action).toBe('ready');
    expect(tracker.resolve(actor, 13).action).toBe('ready');
    expect(tracker.resolve(actor, 14).action).toBe('run_left');
    Object.assign(actor, { vx: 0, vz: -5 });
    expect(tracker.resolve(actor, 15)).toMatchObject({ action: 'ready', shufflePx: expect.any(Number) });
    Object.assign(actor, { vx: 0, vz: 0 });
    expect(tracker.resolve(actor, 16)).toMatchObject({ action: 'ready', moving: false });
  });

  it('loads a real direction cut once, then releases while stationary', () => {
    const tracker = new LocomotionTracker(true, true, true);
    const actor = new PracticePoint('reach', 3).athletes[0]!;
    Object.assign(actor, { vx: 0, vz: -4 });
    expect(tracker.resolve(actor, 1).plant).toBe(0);
    Object.assign(actor, { vx: 2, vz: 0 });
    const cut = tracker.resolve(actor, 2);
    expect(cut).toMatchObject({ action: 'ready', plant: 1 });
    expect(tracker.resolve(actor, 2)).toEqual(cut);
    expect(tracker.resolve(actor, 3).plant).toBeLessThan(1);
    Object.assign(actor, { vx: 0, vz: 0 });
    tracker.resolve(actor, 4);
    expect(tracker.resolve(actor, 24).plant).toBeLessThan(0.01);
    tracker.reset();
    expect(tracker.resolve(actor, 1).plant).toBe(0);
  });

  it('keeps the receiving load bounded to the observed contact beat', () => {
    expect([-1, 0, 3, 10, 11].map(receiverLoad)).toEqual([0, 0, 1, 0, 0]);
    expect(receiverLoad(6)).toBeLessThan(receiverLoad(3));
  });

  it('alternates the lifted foot during depth travel without switching into a lateral run', () => {
    const tracker = new LocomotionTracker(true, true, true);
    const actor = new PracticePoint('reach', 3).athletes[0]!;
    Object.assign(actor, { vx: 0, vz: -2.8 });
    const travel = Array.from({ length: 60 }, (_, tick) => tracker.resolve(actor, tick));
    expect(travel.every(frame => frame.action === 'ready')).toBe(true);
    expect(travel.some(frame => frame.shuffleStep === -2)).toBe(true);
    expect(travel.some(frame => frame.shuffleStep === 2)).toBe(true);
    actor.vz = 0;
    expect(tracker.resolve(actor, 61).shuffleStep).toBeUndefined();
  });

  it('keeps a latched side through a brief reversal and flips after a sustained one', () => {
    const tracker = new LocomotionTracker();
    const actor = { id: 'alex', vx: 5, vz: 0, stroke: null } as never;
    expect(tracker.resolve(actor, 1).action).toBe('run_right');
    (actor as { vx: number }).vx = -5;
    expect(tracker.resolve(actor, 2).action).toBe('run_right');
    expect(tracker.resolve(actor, 40).action).toBe('run_left');
  });
});

describe('tactical styles', () => {
  it('are deterministic, replayable and recognizably different', () => {
    const stats = Object.fromEntries(STYLES.map(style => {
      let depth = 0; let n = 0; let lobs = 0;
      for (const scenario of SCENARIOS) for (let seed = 1; seed <= 15; seed += 1) {
        const p = new PracticePoint(scenario, seed, { near: style, far: 'balanced' });
        while (!p.result && p.tick < 1800) {
          p.step(null);
          if (p.tick > 80) { depth += Math.abs(p.athletes[1].z); n += 1; }
        }
        lobs += p.events.filter(e => e.kind === 'stroke' && e.actor !== 'mia' && e.actor !== 'leo' && e.action === 'lob').length;
        expect(p.replayData().styles).toEqual({ near: style, far: 'balanced' });
      }
      return [style, { depth: depth / n, lobs }];
    }));
    expect(stats.attacking.depth).toBeLessThan(stats.balanced.depth);
    expect(stats.defensive.depth).toBeGreaterThan(stats.balanced.depth);
    expect(stats.defensive.lobs).toBeGreaterThan(stats.attacking.lobs);
  });
});
