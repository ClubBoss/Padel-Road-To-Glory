import { describe, expect, it } from 'vitest';
import { PracticePoint, RACKET_COORDINATION_V1 } from '../livePractice/simulation';
import { CourtWindup } from './courtWindup';

const rally = (seed: number, server: 'alex' | 'mia') => new PracticePoint('serve', seed, undefined, undefined, 'near', { server, attempt: 1, deuce: true }, RACKET_COORDINATION_V1);

describe('turning before a stroke', () => {
  it('turns the player who will hit, in time to be seen, and seldom for nothing', () => {
    let strokes = 0, early = 0, idle = 0;
    for (const server of ['alex', 'mia'] as const) for (let seed = 1; seed <= 12; seed++) {
      const point = rally(seed, server), windup = new CourtWindup(), since = new Map<string, number>(), hitting = new Set<string>();
      while (!point.result && point.tick < 1500) {
        point.step(null); windup.advance(point);
        for (const a of point.athletes) {
          if (a.stroke && !hitting.has(a.id)) {
            hitting.add(a.id);
            if (point.hits > 0) { strokes++; if (point.tick - (since.get(a.id) ?? point.tick) >= 9) early++; }
            since.delete(a.id);
          } else if (!a.stroke) {
            hitting.delete(a.id);
            if (windup.side(a.id)) since.set(a.id, since.get(a.id) ?? point.tick); else if (since.delete(a.id)) idle++;
          }
        }
      }
    }
    expect(strokes).toBeGreaterThan(100);
    expect(early / strokes).toBeGreaterThan(.9);
    expect(idle / strokes).toBeLessThan(.08);
  });

  it('never changes the point it looks at', () => {
    const watched = rally(3, 'mia'), alone = rally(3, 'mia'), windup = new CourtWindup();
    for (let i = 0; i < 500; i++) { watched.step(null); windup.advance(watched); alone.step(null); }
    expect(watched.athletes).toEqual(alone.athletes); expect(watched.ball).toEqual(alone.ball); expect(watched.events).toEqual(alone.events);
  });
});
