import { normalizeAngle } from './strokeReach';

type Side = 'near' | 'far';

/** Existing scored-game authority, projected only during the same dead ball.
 * A first or double service fault doesn't prompt an on-court salute. */
export function settledGameForCourt(input:{
  eligible:boolean; held:boolean; pointWinner?:Side; gameWinner?:Side; serviceFault:boolean; age:number;
}):{side:Side;age:number}|undefined {
  if (!input.eligible || !input.held || input.serviceFault || !input.gameWinner ||
      input.gameWinner!==input.pointWinner || !Number.isFinite(input.age) || input.age<0) return;
  return {side:input.gameWinner,age:input.age};
}

/** A one-way wrist acknowledgment on the athlete's own side of the body.
 * The original hand, body, identity and equipped racket remain unchanged.
 * Reduced motion keeps a single held position for the whole dead ball. */
export function winningPairGesture(rotation:number, age:number, reducedMotion:boolean) {
  const t = reducedMotion ? 1 : Math.min(1, Math.max(0,(age-3)/17));
  const target = rotation<0 ? -.42 : .42;
  return rotation + normalizeAngle(target-rotation)*t*t*(3-2*t);
}
