import { describe, expect, it } from 'vitest';
import { readyFollowThrough } from './readyFollowThrough';

const finish = { rotation: 1.2, readyRotation: -0.25, progress: 1, contactProgress: 0.46,
  ticksToImpact: -12, madeContact: true, reachWeight: 0 };

describe('authoritative racket follow-through', () => {
  it('preserves the exact impact and bounded registration on a valid stroke', () => {
    expect(readyFollowThrough({ ...finish, progress: 0.46, ticksToImpact:0 })).toBe(finish.rotation);
    expect(readyFollowThrough({ ...finish, reachWeight:0.02 })).toBe(finish.rotation);
    expect(readyFollowThrough({ ...finish, progress:0.60 })).toBe(finish.rotation);
  });

  it('does not animate an anticipation, unreachable ball or invalid phase as a completed strike', () => {
    expect(readyFollowThrough({ ...finish, madeContact:false })).toBe(finish.rotation);
    expect(readyFollowThrough({ ...finish, ticksToImpact:2 })).toBe(finish.rotation);
    expect(readyFollowThrough({ ...finish, progress:NaN })).toBe(finish.rotation);
  });

  it('smoothly returns the racket toward the authored ready angle by the final frame', () => {
    const middle = readyFollowThrough({ ...finish, progress:.84 });
    expect(middle).toBeGreaterThan(finish.readyRotation);
    expect(middle).toBeLessThan(finish.rotation);
    expect(readyFollowThrough(finish)).toBeCloseTo(finish.readyRotation);
    // Mirrored backhand and forehand angles straddling pi take the short arc.
    expect(readyFollowThrough({ ...finish, rotation:3.1, readyRotation:-3.1 })).toBeCloseTo(3.183185);
  });
});
