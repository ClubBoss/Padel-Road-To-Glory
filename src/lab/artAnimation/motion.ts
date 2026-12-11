import {clamp01, dampedOscillation, easeInCubic, easeInOutSine, easeOutCubic, segment} from './easing';

/**
 * Procedural body motion layered over EXISTING cut-out sprite frames.
 * Presentation-only: never alters rally outcome, ball path or contact timing;
 * it consumes the engine's normalized stroke progress (0..1, contact at CONTACT_AT[kind]).
 * Sprites are anchored at the feet, so every transform pivots around the foot contact point.
 */
export type StrokeKind = 'forehand' | 'backhand' | 'serve' | 'volley' | 'lob' | 'bandeja' | 'smash' | 'glass_recover';

export interface PoseTransform {
  /** px, +x right, applied in sprite space before projection scale */
  readonly dx: number;
  /** px, +y DOWN (crouch positive, jump negative) */
  readonly dy: number;
  /** radians around the feet anchor (+ = clockwise on screen) */
  readonly rot: number;
  readonly scaleX: number;
  readonly scaleY: number;
  /** ground shadow multiplier (shrinks while airborne) */
  readonly shadow: number;
}

export const IDENTITY_POSE: PoseTransform = {dx: 0, dy: 0, rot: 0, scaleX: 1, scaleY: 1, shadow: 1};

/** Where the racket meets ball in the 0..1 stroke window (matches contract `contactProgress`). */
export const CONTACT_AT: Record<StrokeKind, number> = {
  forehand: 0.46, backhand: 0.46, serve: 0.5, volley: 0.38, lob: 0.5, bandeja: 0.48, smash: 0.52, glass_recover: 0.5,
};

interface StrokeProfile {
  /** crouch/load depth px */ load: number;
  /** lean (rad) into the shot at contact; sign flipped for backhand */ lean: number;
  /** wind-up counter-rotation (rad) */ wind: number;
  /** vertical leap px at contact (negative dy) */ jump: number;
  /** extra stretch at contact */ stretch: number;
  /** forward lunge px */ lunge: number;
}
const PROFILES: Record<StrokeKind, StrokeProfile> = {
  forehand: {load: 3, lean: 0.07, wind: -0.05, jump: 0, stretch: 0.02, lunge: 3},
  backhand: {load: 3, lean: -0.07, wind: 0.05, jump: 0, stretch: 0.02, lunge: 3},
  serve: {load: 2, lean: 0.03, wind: -0.03, jump: 4, stretch: 0.05, lunge: 1},
  volley: {load: 2, lean: 0.04, wind: -0.02, jump: 0, stretch: 0.01, lunge: 2},
  lob: {load: 4, lean: -0.05, wind: -0.04, jump: 1, stretch: 0.03, lunge: 0},
  bandeja: {load: 2, lean: 0.06, wind: -0.05, jump: 3, stretch: 0.04, lunge: 1},
  smash: {load: 3, lean: 0.1, wind: -0.07, jump: 9, stretch: 0.07, lunge: 2},
  glass_recover: {load: 5, lean: -0.1, wind: 0.04, jump: 0, stretch: 0.0, lunge: 4},
};

/**
 * Four-beat stroke: load (anticipation) → strike (fast, eased-in) → follow-through → recover.
 * `t` is normalized stroke progress. `side` mirrors lateral lean (+1 viewer-right, -1 left).
 */
export function strokePose(kind: StrokeKind, t: number, side: 1 | -1 = 1): PoseTransform {
  const p = PROFILES[kind];
  const c = CONTACT_AT[kind];
  const u = clamp01(t);
  const load = easeInOutSine(segment(u, 0, c * 0.7)) * (1 - segment(u, c * 0.7, c));
  const strike = easeInCubic(segment(u, c * 0.55, c)); // accelerates into contact
  const follow = easeOutCubic(segment(u, c, c + 0.3));
  const recover = easeInOutSine(segment(u, c + 0.3, 1));
  const lean = p.lean * side * (strike * (1 - follow * 0.4) * (1 - recover) );
  const rot = lean + p.wind * side * load;
  // Jump arcs peak a few % after contact so the hit is made at the rise's top.
  const air = Math.sin(Math.PI * segment(u, c - 0.18, c + 0.22));
  const dy = p.load * load - p.jump * Math.max(0, air) ;
  const stretch = p.stretch * Math.max(0, air) * (1 - recover);
  return {
    dx: p.lunge * side * strike * (1 - recover),
    dy,
    rot,
    scaleX: 1 - stretch * 0.5 + 0.015 * load,
    scaleY: 1 + stretch - 0.02 * load,
    shadow: 1 - Math.min(0.35, Math.max(0, p.jump * Math.max(0, air)) / 26),
  };
}

/** Brief global freeze at impact. Selective: only decisive contacts. Reduced motion → 0. */
export function hitStopMs(kind: StrokeKind, opts: {decisive?: boolean; reduced?: boolean} = {}): number {
  if (opts.reduced) return 0;
  if (kind === 'smash') return opts.decisive ? 70 : 45;
  if (opts.decisive) return 40;
  return 0;
}

/** Run cycle bob: two footfalls per stride cycle, small vertical + roll. `speed` 0..1. */
export function runCycle(stridePhase: number, speed: number): PoseTransform {
  const s = clamp01(speed);
  const ph = stridePhase * Math.PI * 2;
  const bounce = Math.abs(Math.sin(ph)); // 0 at footfall, 1 mid-stride
  return {
    dx: 0,
    dy: -bounce * 3.2 * s,
    rot: Math.sin(ph) * 0.035 * s,
    scaleX: 1 + (1 - bounce) * 0.015 * s,
    scaleY: 1 - (1 - bounce) * 0.02 * s,
    shadow: 1 - bounce * 0.12 * s,
  };
}

/** Split-step: small hop and landing as the opponent strikes. t 0..1. */
export function splitStep(t: number): PoseTransform {
  const u = clamp01(t);
  const hop = Math.sin(Math.PI * segment(u, 0, 0.5));
  const land = dampedOscillation(segment(u, 0.5, 1), 2.5, 4.5) * (u > 0.5 ? 1 : 0);
  return {dx: 0, dy: -3.5 * hop + 2.2 * land, rot: 0, scaleX: 1 + 0.03 * land, scaleY: 1 - 0.04 * land, shadow: 1 - 0.18 * hop};
}

/** Idle breathing so held poses never read as frozen. `time` seconds. */
export function idleBreath(time: number, seed = 0): PoseTransform {
  const ph = time * 1.7 + seed * 2.1;
  return {dx: Math.sin(ph * 0.5) * 0.4, dy: Math.sin(ph) * 0.6, rot: Math.sin(ph * 0.5) * 0.008, scaleX: 1, scaleY: 1 + Math.sin(ph) * 0.006, shadow: 1};
}

/** Combine pose layers (additive offsets, multiplicative scale). */
export function composePose(...layers: PoseTransform[]): PoseTransform {
  return layers.reduce<PoseTransform>((a, b) => ({
    dx: a.dx + b.dx, dy: a.dy + b.dy, rot: a.rot + b.rot,
    scaleX: a.scaleX * b.scaleX, scaleY: a.scaleY * b.scaleY, shadow: a.shadow * b.shadow,
  }), IDENTITY_POSE);
}

/**
 * Which existing sprite frame to show. Reuses the accepted C+ hybrid-art frames
 * (ready / runA / runB / forehand / backhand / celebrate); no new bitmap required.
 */
export type SpriteFrame = 'ready' | 'runA' | 'runB' | 'forehand' | 'backhand' | 'celebrate';
export function frameFor(opts: {moving: boolean; stridePhase: number; stroke?: StrokeKind; strokeT?: number; celebrate?: boolean}): SpriteFrame {
  if (opts.celebrate) return 'celebrate';
  if (opts.stroke && opts.strokeT !== undefined && opts.strokeT > 0.12 && opts.strokeT < 0.9) {
    return opts.stroke === 'backhand' || opts.stroke === 'glass_recover' ? 'backhand' : 'forehand';
  }
  if (opts.moving) return (opts.stridePhase % 1) < 0.5 ? 'runA' : 'runB';
  return 'ready';
}
