import type { AthleteActionKind } from '../integratedMatch/contract';
import type { Athlete, PracticePoint } from './simulation';

/**
 * Presentation-only locomotion. Simulation positions and velocities are never altered.
 * It separates travel direction from the sprite's sporting posture:
 *  - slow or mostly forward/back movement keeps the padel-ready stance with lean and bob;
 *  - the run pose is entered only at real running speed and keeps a latched side until the
 *    athlete has clearly and durably reversed;
 *  - stride phase is continuous and slow enough that interleaved ready/recovery frames read as steps.
 */
export const RUN_ENTER = 3.4;
export const RUN_EXIT = 1.3;
export const FLIP_SPEED = 2.0;
export const FLIP_DWELL_TICKS = 30;
export const POSE_DWELL_TICKS = 30;
const STRIDE_METERS = 1.05;

interface State {
  running: boolean;
  moving: boolean;
  side: 1 | -1;
  pendingSince: number;
  poseSince: number;
  lean: number;
  phase: number;
  lastTick: number;
}

export interface Locomotion {
  action: AthleteActionKind;
  leanRad: number;
  stridePhase: number;
  moving: boolean;
}

export class LocomotionTracker {
  private readonly states = new Map<string, State>();
  private history: Array<{ x: number; y: number; z: number }> = [];
  private historyTick = -1;

  constructor(private readonly premium = false) {}

  reset(): void {
    this.states.clear();
    this.history = [];
    this.historyTick = -1;
  }

  /** Record ball position on simulation ticks so trails stay smooth at 1x, 2x, and 3x. */
  recordBall(point: PracticePoint, maxSamples = 11): void {
    if (point.ready) {
      if (this.history.length) this.history = [];
      this.historyTick = point.tick;
      return;
    }
    if (point.tick < this.historyTick) this.history = [];
    if (point.tick - this.historyTick >= 2 || this.historyTick < 0) {
      this.history.unshift({ x: point.ball.x, y: point.ball.y, z: point.ball.z });
      this.history.length = Math.min(this.history.length, maxSamples);
      this.historyTick = point.tick;
    }
  }

  /** Newest-first ball positions sampled every second tick, for a short readable trail. */
  ballTrail(point: PracticePoint, maxSamples = 9): ReadonlyArray<{ x: number; y: number; z: number }> {
    this.recordBall(point, maxSamples);
    return point.ready ? [] : this.history;
  }

  resolve(actor: Athlete, tick: number): Locomotion {
    let s = this.states.get(actor.id);
    if (!s || tick < s.lastTick) {
      s = { running: false, moving: false, side: actor.vx < 0 ? -1 : 1, pendingSince: -1, poseSince: tick - POSE_DWELL_TICKS, lean: 0, phase: 0, lastTick: tick };
      this.states.set(actor.id, s);
    }
    const dt = Math.max(0, tick - s.lastTick);
    s.lastTick = tick;
    const speed = Math.hypot(actor.vx, actor.vz);

    // Run-pose hysteresis. When entering a run from planted/idle stance, align
    // facing immediately with the true lateral direction so the athlete never
    // sprints backwards while waiting for the reversal dwell.
    if ((s.running ? speed < RUN_EXIT : speed > RUN_ENTER) && tick - s.poseSince >= POSE_DWELL_TICKS) {
      s.running = !s.running;
      s.poseSince = tick;
      if (this.premium && s.running && Math.abs(actor.vx) > 0.6) {
        s.side = actor.vx < 0 ? -1 : 1;
        s.pendingSince = -1;
      }
    }

    // Planted vs moving hysteresis prevents rapid ready/preparation flicker around low speeds.
    s.moving = this.premium ? (s.moving ? speed > 0.25 : speed > 0.55) : speed > 0.35;

    // Side hysteresis: while already running, only a clear lateral reversal held past a dwell flips the sprite side.
    const lateral = Math.abs(actor.vx) > FLIP_SPEED && Math.abs(actor.vx) > Math.abs(actor.vz) * 0.6;
    const wanted = actor.vx < 0 ? -1 : 1;
    if (lateral && wanted !== s.side) {
      if (s.pendingSince < 0) s.pendingSince = tick;
      if (tick - s.pendingSince >= FLIP_DWELL_TICKS) {
        s.side = wanted;
        s.pendingSince = -1;
      }
    } else s.pendingSince = -1;

    // Smoothed athletic lean into lateral travel (damped when planted). Planted feet are never moved by lean.
    const targetLean = this.premium
      ? (s.moving ? Math.max(-0.045, Math.min(0.045, actor.vx * 0.009)) : 0)
      : Math.max(-0.07, Math.min(0.07, actor.vx * 0.012));
    const leanRate = this.premium ? (s.moving ? 0.1 : 0.16) : 0.12;
    s.lean += (targetLean - s.lean) * Math.min(1, leanRate * Math.max(1, dt));
    s.phase += (speed * dt / 60) / STRIDE_METERS * 2;

    const action: AthleteActionKind = actor.stroke ? actor.stroke.action
      : s.running ? (s.side < 0 ? 'run_left' : 'run_right') : 'ready';
    return { action, leanRad: s.lean, stridePhase: s.phase, moving: s.moving };
  }
}

export function resolveAll(tracker: LocomotionTracker, point: PracticePoint): Map<string, Locomotion> {
  return new Map(point.athletes.map(a => [a.id, tracker.resolve(a, point.tick)]));
}
