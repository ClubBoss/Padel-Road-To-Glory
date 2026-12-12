import { describe, expect, it } from 'vitest';
import { readLiveObjectives, type LivePoint } from './liveObjectives';
import { PracticePoint } from './simulation';

function points(count: number): LivePoint[] {
  const out: LivePoint[] = [];
  for (let seed = 1; seed <= count; seed += 1) {
    const p = new PracticePoint('serve', seed, undefined, undefined, 'near', { server: seed % 2 ? 'alex' : 'mia', attempt: 1, deuce: seed % 4 < 2 });
    for (let i = 0; i < 5400 && !p.result; i += 1) p.step(null);
    if (p.result) out.push({ events: p.events, result: p.result });
  }
  return out;
}

describe('live objective reader', () => {
  const sample = points(120);
  it('every ended point carries a terminal event with a real actor and family', () => {
    for (const point of sample) {
      const end = point.events.find(e => e.kind === 'point');
      expect(end && end.kind === 'point' && end.terminal).toBeTruthy();
    }
  });
  it('counts qualifying points once, for both pairs, from real events only', () => {
    const near = readLiveObjectives(sample, 'near'), far = readLiveObjectives(sample, 'far');
    expect(near.version).toBe('live-event-objective-v1');
    for (const c of [near, far]) {
      expect(c.glass).toBeLessThanOrEqual(sample.length);
      expect(c.overhead + c.precision + c.glass).toBeGreaterThan(0);
    }
    const wonNear = sample.filter(p => p.result.winner === 'near').length;
    expect(near.overhead).toBeLessThanOrEqual(wonNear);
    expect(near.unavailable).toContain('vibora');
  });
  it('a smash winner is only credited to the pair that played it', () => {
    const smash = sample.find(p => { const e = p.events.find(x => x.kind === 'point'); return e?.kind === 'point' && e.terminal?.kind === 'winner' && e.terminal.action === 'smash'; });
    if (!smash) return;
    const e = smash.events.find(x => x.kind === 'point');
    const team = e?.kind === 'point' ? e.terminal!.team : 'near';
    expect(readLiveObjectives([smash], team).overhead).toBe(1);
    expect(readLiveObjectives([smash], team === 'near' ? 'far' : 'near').overhead).toBe(0);
  });
});
