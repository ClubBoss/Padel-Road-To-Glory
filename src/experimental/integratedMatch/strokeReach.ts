/**
 * Shared, bounded stroke registration for the 2.5D athlete sprites.
 *
 * The kernel decides where the ball is struck; the sprite only decides how the
 * athlete is drawn. Authored poses place the hand at a fixed offset from the
 * feet, so a contact that is lateral, low, in front or overhead is often out of
 * the racket's reach on screen. This solver closes that gap with three bounded,
 * presentation-only degrees of freedom, in the order a player would use them:
 *
 *  1. step: move the drawn feet on the court floor so the hand sits at racket
 *     length from the contact, never past the contact's floor point, never onto
 *     the ball for strokes below the head and never into an over-long stretch;
 *  2. lean: rotate the whole sprite around the planted feet;
 *  3. wrist: rotate the racket around the drawn hand.
 *
 * The ball, the kernel and the athlete's recorded position are never changed.
 * Whatever distance is left after the bounds is reported as an honest residual.
 */

export interface ReachVec {
  readonly x: number;
  readonly y: number;
}

export interface ReachProjectedFoot extends ReachVec {
  readonly scale: number;
}

export interface StrokeReachBounds {
  /** Maximum extra lean around the feet, radians. */
  readonly leanRad: number;
  /** Maximum floor step, metres. */
  readonly stepM: number;
  /** Maximum extra racket rotation around the hand, radians. */
  readonly wristRad: number;
  /** The hand's own limits instead of the symmetrical one. */
  readonly wrist?: { readonly min: number; readonly max: number };
  /** Minimum floor distance kept between the drawn feet and a low contact, metres. */
  readonly bodyClearanceM: number;
  /** Largest floor distance a step may leave between the feet and the contact, metres. */
  readonly maxFloorGapM: number;
}

export interface StrokeReachInput {
  /** Recorded athlete floor position (world metres). */
  readonly athlete: { readonly x: number; readonly z: number };
  /** Kernel strike target (world metres). */
  readonly target: { readonly x: number; readonly y: number; readonly z: number };
  /** Screen position of the target. */
  readonly targetScreen: ReachVec;
  /** Projects a floor point (world metres) to the stage. */
  readonly projectFloor: (x: number, z: number) => ReachProjectedFoot;
  /** Hand offset from the feet in stage pixels at the recorded position, before any solved lean. */
  readonly handOffset: ReachVec;
  /** Feet scale the hand offset and racket were measured at. */
  readonly baseScale: number;
  /** Racket rotation before the solve (radians, stage space). */
  readonly racketRotation: number;
  /** Sweet spot offset from the hand in racket-local pixels at baseScale. */
  readonly sweetLocal: ReachVec;
  /** True for overhead families, which may step under the ball. */
  readonly overhead: boolean;
  readonly bounds: StrokeReachBounds;
  /**
   * The solution used for this stroke on the previous frame. Near-equal reach
   * solutions on either side of the body otherwise swap from frame to frame as
   * the athlete and the forecast move, which reads as the feet jumping. Staying
   * close to the previous solution is preferred unless another one is clearly better.
   */
  readonly prior?: { readonly stepX: number; readonly stepZ: number; readonly leanDelta: number };
}

export interface StrokeReachSolution {
  readonly leanDelta: number;
  readonly stepX: number;
  readonly stepZ: number;
  readonly wristDelta: number;
  /** Sweet spot to target distance after the full-strength solve, stage pixels. */
  readonly residualPx: number;
}

export const DEFAULT_REACH_BOUNDS: StrokeReachBounds = {
  leanRad: 0.22,
  stepM: 0.4,
  wristRad: 1.5,
  bodyClearanceM: 0.3,
  maxFloorGapM: 1.0,
};

/** Screen pixels of reach a step must buy per metre before it is preferred to standing still. */
const STEP_PREFERENCE_PX_PER_M = 4;
/** Screen pixels of reach a full radian of lean must buy before it is preferred to standing upright. */
const LEAN_PREFERENCE_PX_PER_RAD = 6;
/** Screen pixels a new solution must gain per metre it moves away from the previous frame's step. */
const PRIOR_STICK_PX_PER_M = 4;
/** Screen pixels a new solution must gain per radian it moves away from the previous frame's lean. */
const PRIOR_STICK_PX_PER_RAD = 3;

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export function normalizeAngle(delta: number): number {
  let d = delta;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

function rotate(v: ReachVec, a: number): ReachVec {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return { x: v.x * c - v.y * s, y: v.x * s + v.y * c };
}

export function solveStrokeReach(input: StrokeReachInput): StrokeReachSolution {
  const { athlete, target, targetScreen: t, bounds } = input;

  let lean = 0;
  let stepX = 0;
  let stepZ = 0;

  const handAt = (f: ReachProjectedFoot, a: number): ReachVec => {
    const k = f.scale / Math.max(1e-6, input.baseScale);
    const r = rotate({ x: input.handOffset.x * k, y: input.handOffset.y * k }, a);
    return { x: f.x + r.x, y: f.y + r.y };
  };

  // Floor step limits: never past the contact's floor point, never onto the ball
  // for strokes below the head, and never farther than a long stretch away.
  const gx = target.x - athlete.x;
  const gz = target.z - athlete.z;
  const floorGap = Math.hypot(gx, gz);
  const clearance = input.overhead ? 0 : Math.min(floorGap, bounds.bodyClearanceM);
  const maxFloorGap = Math.max(floorGap, bounds.maxFloorGapM);
  const allowed = (sx: number, sz: number) => {
    const rx = target.x - (athlete.x + sx);
    const rz = target.z - (athlete.z + sz);
    const d = Math.hypot(rx, rz);
    const along = floorGap > 1e-6 ? (sx * gx + sz * gz) / floorGap : 0;
    return Math.hypot(sx, sz) <= bounds.stepM + 1e-9 && along <= floorGap + 1e-9 &&
      d >= clearance - 1e-9 && d <= maxFloorGap + 1e-9;
  };
  // Candidate floor steps: a fixed polar grid inside the step disc, filtered by the limits.
  const candidates: Array<[number, number]> = [[0, 0]];
  const prior = input.prior;
  if (prior && allowed(prior.stepX, prior.stepZ)) candidates.push([prior.stepX, prior.stepZ]);
  for (let r = 1; r <= 5; r += 1) {
    for (let i = 0; i < 24; i += 1) {
      const a = (i / 24) * Math.PI * 2;
      const m = (bounds.stepM * r) / 5;
      const c: [number, number] = [Math.cos(a) * m, Math.sin(a) * m];
      if (allowed(c[0], c[1])) candidates.push(c);
    }
  }

  const sweetAngle = Math.atan2(input.sweetLocal.y, input.sweetLocal.x);
  // Sweet spot to target after the bounded wrist, at a step and lean (stage pixels).
  const evaluate = (sx: number, sz: number, a: number) => {
    const f = input.projectFloor(athlete.x + sx, athlete.z + sz);
    const k = f.scale / Math.max(1e-6, input.baseScale);
    const hand = handAt(f, a);
    const base = input.racketRotation + a;
    const wanted = Math.atan2(t.y - hand.y, t.x - hand.x) - sweetAngle;
    const wrist = clamp(normalizeAngle(wanted - base), bounds.wrist?.min ?? -bounds.wristRad, bounds.wrist?.max ?? bounds.wristRad);
    const tip = rotate({ x: input.sweetLocal.x * k, y: input.sweetLocal.y * k }, base + wrist);
    const residual = Math.hypot(hand.x + tip.x - t.x, hand.y + tip.y - t.y);
    return { f, hand, wrist, residual };
  };
  // Prefer the smallest movement that buys a visible improvement.
  const cost = (sx: number, sz: number, a: number) =>
    evaluate(sx, sz, a).residual +
    Math.hypot(sx, sz) * STEP_PREFERENCE_PX_PER_M +
    Math.abs(a) * LEAN_PREFERENCE_PX_PER_RAD +
    (prior
      ? Math.hypot(sx - prior.stepX, sz - prior.stepZ) * PRIOR_STICK_PX_PER_M +
        Math.abs(a - prior.leanDelta) * PRIOR_STICK_PX_PER_RAD
      : 0);

  const leans: number[] = [];
  for (let i = -4; i <= 4; i += 1) leans.push((bounds.leanRad * i) / 4);
  if (prior) leans.push(clamp(prior.leanDelta, -bounds.leanRad, bounds.leanRad));
  let best = cost(0, 0, 0);
  for (const [sx, sz] of candidates) {
    for (const a of leans) {
      const c = cost(sx, sz, a);
      if (c < best - 1e-6) {
        best = c;
        stepX = sx;
        stepZ = sz;
        lean = a;
      }
    }
  }

  // Continuous refinement from the best grid point, so a smoothly moving athlete
  // or target produces a smoothly moving solution instead of grid jumps.
  let ds = bounds.stepM / 10;
  let dl = bounds.leanRad / 8;
  for (let i = 0; i < 8; i += 1) {
    let improved = true;
    while (improved) {
      improved = false;
      for (const [ex, ez, el] of [[ds, 0, 0], [-ds, 0, 0], [0, ds, 0], [0, -ds, 0], [0, 0, dl], [0, 0, -dl]] as const) {
        const nx = stepX + ex;
        const nz = stepZ + ez;
        const nl = clamp(lean + el, -bounds.leanRad, bounds.leanRad);
        if ((ex !== 0 || ez !== 0) && !allowed(nx, nz)) continue;
        const c = cost(nx, nz, nl);
        if (c < best - 1e-4) {
          best = c;
          stepX = nx;
          stepZ = nz;
          lean = nl;
          improved = true;
        }
      }
    }
    ds /= 2;
    dl /= 2;
  }

  const solved = evaluate(stepX, stepZ, lean);
  return { leanDelta: lean, stepX, stepZ, wristDelta: solved.wrist, residualPx: solved.residual };
}

/**
 * Strength of the solved reach over a stroke, from the ticks until impact.
 * It rises through the short kernel wind-up, holds at contact and releases
 * through the follow-through. The racket lets go sooner than the body so the
 * follow-through stays the authored one.
 */
export function strokeReachWeights(ticksToImpact: number, madeContact: boolean): { body: number; racket: number } {
  const smooth = (v: number) => {
    const x = clamp(v, 0, 1);
    return x * x * (3 - 2 * x);
  };
  if (ticksToImpact > 0) {
    const w = smooth(1 - ticksToImpact / 6);
    return { body: w, racket: w };
  }
  if (!madeContact) return { body: 0, racket: 0 };
  const after = -ticksToImpact;
  return { body: 1 - smooth((after - 2) / 13), racket: 1 - smooth((after - 1) / 5) };
}
