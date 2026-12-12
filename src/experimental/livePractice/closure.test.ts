import { describe, expect, it } from 'vitest';
import { HOLDOUT_SCENARIOS, PointClosure, PracticePoint, replayPoint, SCENARIOS, CLOSURE_TICKS } from './simulation';

function finish(scenario: typeof SCENARIOS[number] | typeof HOLDOUT_SCENARIOS[number], seed: number, receiver: 'near' | 'far' = 'near') {
  const p = new PracticePoint(scenario, seed, undefined, {}, receiver);
  while (!p.result && p.tick < 3600) p.step(null);
  return p;
}

describe('natural point closure', () => {
  it('continues the ball and settles the athletes without touching the scored point', () => {
    for (const sc of SCENARIOS) {
      const p = finish(sc, 3);
      expect(p.result).toBeDefined();
      const before = JSON.stringify({ r: p.result, e: p.events, a: p.athletes, b: p.ball, t: p.tick });
      const c = new PointClosure(p);
      const start = { ...c.ball };
      while (!c.done) c.step();
      expect(c.tick).toBe(p.tick + CLOSURE_TICKS);
      expect(JSON.stringify({ r: p.result, e: p.events, a: p.athletes, b: p.ball, t: p.tick })).toBe(before);
      expect(p.events.filter(e => e.kind === 'point')).toHaveLength(1);
      expect(Math.hypot(c.ball.x - start.x, c.ball.z - start.z)).toBeGreaterThan(-1);
      for (const a of c.athletes) expect(Math.hypot(a.vx, a.vz)).toBeLessThan(0.2);
      expect(c.ball.y).toBeGreaterThanOrEqual(0);
    }
  });

  it('exposes the closure to the renderer as the same point record with later positions', () => {
    const p = finish('reach', 2);
    const c = new PointClosure(p);
    for (let i = 0; i < 30; i += 1) c.step();
    const view = c.view();
    expect(view.result).toBe(p.result);
    expect(view.tick).toBe(p.tick + 30);
    expect(view.ball).toBe(c.ball);
  });
});

describe('alternating feeds', () => {
  it('lets the far pair receive and replays exactly', () => {
    for (const sc of [...SCENARIOS, ...HOLDOUT_SCENARIOS]) {
      const p = finish(sc, 5, 'far');
      expect(p.result).toBeDefined();
      const first = p.events.find(e => e.kind === 'stroke');
      expect(first && first.kind === 'stroke' && ['mia', 'leo'].includes(first.actor)).toBe(true);
      const again = replayPoint(JSON.parse(JSON.stringify(p.replayData())));
      expect(again.replayData()).toEqual(p.replayData());
      expect(again.athletes).toEqual(p.athletes);
    }
  });
});
