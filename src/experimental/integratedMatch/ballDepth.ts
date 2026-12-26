import type { StageRect } from './courtProjection';

/**
 * How far away the ball is, told by the ball itself (Career World). Drawing only: the flight, the bounce and the contact are untouched.
 * A real ball would be two pixels wide, so sizes are enlarged; the difference between near and far is a little stronger than in life,
 * because nothing else on a small screen shows it. `scale` is that of the court at the ball: about .55 at the far glass, .71 at the net, 1 at the near glass.
 */
const NEAR = 6.1, FAR = 2.9, POWER = 1.32;
export function ballRadius(stage: Pick<StageRect, 'width'>, scale: number, height: number): number {
  // The camera is above the court, so a high ball is nearer to it.
  const up = 1 + .03 * Math.max(0, Math.min(5, height));
  return Math.max(FAR, NEAR * Math.max(0, scale) ** POWER * up) * Math.max(.82, Math.min(1.25, stage.width / 390));
}
/** The dark edge thins with the ball, or a far ball would be mostly edge. */
export const ballRim = (radius: number): number => .7 + radius * .15;

/** The shadow is the ball's place on the floor: dark and tight under a low ball, wide and pale under a high one, never gone. */
export function ballShadow(stage: Pick<StageRect, 'width'>, scale: number, height: number): { readonly rx: number; readonly alpha: number } {
  const up = Math.max(0, Math.min(1, height / 4));
  return { rx: ballRadius(stage, scale, 0) * (1.05 + .6 * up), alpha: .72 - .36 * up };
}
