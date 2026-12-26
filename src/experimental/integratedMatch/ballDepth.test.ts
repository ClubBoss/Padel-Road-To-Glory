import { describe, expect, it } from 'vitest';
import { ballRadius, ballRim, ballShadow } from './ballDepth';
import { projectCourtToStage } from './courtProjection';

const stage = { x: 0, y: 0, width: 390, height: 700 };
const at = (z: number, y = 0, width = 390) => ballRadius({ width }, projectCourtToStage(0, y, z, { ...stage, width }, 'Cplus').scale, y);

describe('how far away the ball looks', () => {
  it('grows all the way from the far glass to the near one, about twice in size, and a far ball stays visible', () => {
    for (let z = -9; z < 9; z += 1) expect(at(z + 1)).toBeGreaterThanOrEqual(at(z));
    expect(at(9) / at(-9)).toBeGreaterThan(1.9);
    expect(at(0) / at(-9)).toBeGreaterThan(1.25);
    for (const width of [320, 375, 393]) expect(at(-10, 0, width) + ballRim(at(-10, 0, width))).toBeGreaterThan(3.3);
  });

  it('shows height by the shadow: wider and paler, never gone', () => {
    const low = ballShadow(stage, .8, .1), high = ballShadow(stage, .8, 4);
    expect(high.rx).toBeGreaterThan(low.rx); expect(high.alpha).toBeLessThan(low.alpha); expect(ballShadow(stage, .8, 20).alpha).toBeGreaterThan(.3);
  });
});
