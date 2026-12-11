import {clamp01, easeOutCubic, lerp, segment} from './easing';

/**
 * Natural point closure: the beats between the deciding contact and the next serve.
 * Goal: the ball and bodies finish the point physically/emotionally BEFORE the scoreboard changes,
 * so points do not "snap" shut. Presentation timing only; the engine still decides the outcome.
 */
export type PointEnding =
  | 'winner_floor' // ball bounces past opponent, hits back glass/fence
  | 'winner_glass' // glass first, opponent cannot recover
  | 'error_net' // ball dies in the net
  | 'error_out' // out before bounce / over glass
  | 'double_bounce' // second bounce, opponent late
  | 'smash_winner';

export interface ClosureBeat {
  readonly id: 'contact_hold' | 'flight' | 'settle' | 'reaction' | 'score' | 'reset';
  readonly start: number; // seconds from deciding contact
  readonly end: number;
}
export interface ClosurePlan {
  readonly ending: PointEnding;
  readonly beats: ReadonlyArray<ClosureBeat>;
  readonly total: number;
  /** Time (s) at which the scoreboard may change. Never before the ball is dead. */
  readonly scoreAt: number;
  /** Peak camera push-in 0..1 (reduced motion → 0). */
  readonly cameraPush: number;
  readonly slowMin: number; // lowest time scale reached
}

const BASE: Record<PointEnding, {flight: number; settle: number; reaction: number; push: number; slow: number}> = {
  winner_floor: {flight: 0.55, settle: 0.7, reaction: 1.4, push: 0.2, slow: 0.8},
  winner_glass: {flight: 0.75, settle: 0.7, reaction: 1.4, push: 0.3, slow: 0.72},
  smash_winner: {flight: 0.4, settle: 0.8, reaction: 1.5, push: 0.45, slow: 0.6},
  error_net: {flight: 0.35, settle: 0.5, reaction: 0.9, push: 0.0, slow: 0.9},
  error_out: {flight: 0.6, settle: 0.45, reaction: 0.9, push: 0.0, slow: 0.9},
  double_bounce: {flight: 0.5, settle: 0.6, reaction: 1.0, push: 0.1, slow: 0.85},
};

export function planClosure(ending: PointEnding, opts: {matchPoint?: boolean; reduced?: boolean; hitStopMs?: number} = {}): ClosurePlan {
  const b = BASE[ending];
  const hold = (opts.hitStopMs ?? 0) / 1000;
  const mp = opts.matchPoint ? 1.35 : 1;
  const t0 = hold;
  const flightEnd = t0 + b.flight;
  const settleEnd = flightEnd + b.settle;
  const reactEnd = settleEnd + b.reaction * mp;
  const scoreAt = settleEnd + 0.12; // ball dead + small beat, reaction already underway
  const resetEnd = Math.max(reactEnd, scoreAt + 0.6) + 0.35;
  return {
    ending,
    beats: [
      {id: 'contact_hold', start: 0, end: t0},
      {id: 'flight', start: t0, end: flightEnd},
      {id: 'settle', start: flightEnd, end: settleEnd},
      {id: 'reaction', start: settleEnd - 0.2, end: reactEnd},
      {id: 'score', start: scoreAt, end: scoreAt + 0.6},
      {id: 'reset', start: reactEnd, end: resetEnd},
    ],
    total: resetEnd,
    scoreAt,
    cameraPush: opts.reduced ? 0 : b.push,
    slowMin: opts.reduced ? 1 : b.slow,
  };
}

/** Gentle ease-in/out slow-down centred on the decisive flight; bounded, never below `slowMin`. */
export function timeScaleAt(plan: ClosurePlan, t: number): number {
  const f = plan.beats.find((x) => x.id === 'flight')!;
  if (t < f.start || t > f.end + 0.25) return 1;
  const u = segment(t, f.start, f.end + 0.25);
  const dip = Math.sin(Math.PI * u); // 0 → 1 → 0
  return lerp(1, plan.slowMin, dip);
}

/** Camera push-in factor (0..cameraPush) following the closure beats; releases after reaction. */
export function cameraPushAt(plan: ClosurePlan, t: number): number {
  const react = plan.beats.find((x) => x.id === 'reaction')!;
  const up = easeOutCubic(segment(t, 0, plan.beats[2].end));
  const down = 1 - easeOutCubic(segment(t, react.end - 0.5, plan.total));
  return plan.cameraPush * up * down;
}

export interface SettleState {
  /** extra horizontal drift in court-px along the travel direction */
  readonly roll: number;
  /** height above ground in court-px */
  readonly height: number;
  readonly squash: number; // <1 flatten at impact
  readonly dead: boolean;
  readonly bounces: number;
}

/**
 * After the last real contact with the court, the ball does not stop instantly:
 * decaying bounces (restitution ~0.55–0.6, as for a depressurised padel ball) then a short roll.
 * Pure function of time since landing; `speed` is the horizontal ground speed in px/s on landing,
 * `drop` the first rebound apex in px.
 */
export function ballSettle(sinceLanding: number, speed: number, drop = 22, restitution = 0.56, gravity = 520): SettleState {
  let apex = drop;
  let t = sinceLanding;
  let travelled = 0;
  let vx = speed;
  for (let n = 0; n < 6; n++) {
    const air = 2 * Math.sqrt((2 * apex) / gravity);
    if (apex < 0.8) break;
    if (t < air) {
      const u = t / air;
      const h = 4 * apex * u * (1 - u);
      const sq = u < 0.08 || u > 0.92 ? 0.82 : 1;
      return {roll: travelled + vx * t, height: h, squash: sq, dead: false, bounces: n};
    }
    t -= air;
    travelled += vx * air;
    vx *= 0.82;
    apex *= restitution * restitution;
  }
  // rolling out with friction
  const decel = 90;
  const stopT = vx / decel;
  const tt = Math.min(t, stopT);
  const roll = travelled + vx * tt - 0.5 * decel * tt * tt;
  return {roll, height: 0, squash: 1, dead: t >= stopT, bounces: 6};
}

/** Where along the 0..1 reaction timeline the loser's acknowledgement starts (never simultaneous with winner pop). */
export const LOSER_DELAY = 0.25;
export const clampPlan = clamp01;
