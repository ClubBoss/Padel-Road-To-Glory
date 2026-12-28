import { expect, it } from 'vitest';
import { LiveSet } from '../livePractice/liveSet';
import { liveSetStatus } from '../livePractice/goldenPoint';
import type { RehearsalAimRisk } from '../livePractice/simulation';
import { aimAdvice, gameCount } from './courtWords';

const won = { winner: 'near', reason: 'double_bounce' } as unknown as Parameters<LiveSet['record']>[0];

const shot = (x: number, z: number) => ({ tick: 1, family: 'pressure', timingBand: 'timed', aim: { x, z }, lateralHalfSpan: 1, depthHalfSpan: 1, miss: 0,
  overlapsSideWall: Math.abs(x) > 3.9, overlapsRearWall: Math.abs(z) > 8.9 }) as unknown as RehearsalAimRisk;
it('advises on aim only after a shot that really risked going out', () => {
  expect(aimAdvice(shot(4, -6))).toBeUndefined();
  expect(aimAdvice(shot(4.7, -6))).toBe('Aim further from the side');
  expect(aimAdvice(shot(0, -9.7))).toBe('Aim shorter');
  expect(aimAdvice(undefined)).toBeUndefined();
});
it('shows the actual short-game winning target only at a zero score before the first serve', () => {
  for (const [format, target] of [['games1', 'One game wins'], ['games2', 'First to 2 games'], ['games3', 'First to 3 games']] as const) {
    const set = new LiveSet('near', format);
    expect(gameCount(liveSetStatus(set))).toBe(target);
    set.record(won);
    expect(gameCount(liveSetStatus(set))).toBeUndefined();
  }
  for (const format of ['points3', 'set'] as const) expect(gameCount(liveSetStatus(new LiveSet('near', format)))).toBeUndefined();
});
