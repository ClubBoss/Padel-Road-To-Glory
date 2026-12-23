import { COURT_WORLD } from '../integratedMatch/courtProjection';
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
const COURT_TURN_TICKS = 6;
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
  vx: number;
  vz: number;
  plant: number;
}

export interface Locomotion {
  action: AthleteActionKind;
  leanRad: number;
  stridePhase: number;
  moving: boolean;
  shufflePx?: number;
  plant?: number;
  shuffleStep?: -2 | -1 | 1 | 2;
}

export class LocomotionTracker {
  private readonly states = new Map<string, State>();
  private history: Array<{ x: number; y: number; z: number }> = [];
  private historyTick = -1;
  private observedTick = -1;

  constructor(private readonly premium = false, private readonly continuous = false, private readonly plantedFootwork = false) {}

  reset(): void {
    this.states.clear();
    this.history = [];
    this.historyTick = -1;
    this.observedTick = -1;
  }

  /** Record ball position on simulation ticks so trails stay smooth at 1x, 2x, and 3x. */
  recordBall(point: Readonly<PracticePoint>, maxSamples = 11): void {
    if (point.ready || (this.continuous && (point.result || (point.serve && point.hits === 0)))) {
      if (this.history.length) this.history = [];
      this.historyTick = point.tick;
      return;
    }
    if (point.tick < this.historyTick) {
      this.history = [];
      this.historyTick = -1;
      this.observedTick = -1;
    }
    if (this.continuous && point.tick > this.observedTick) {
      // The latest observed collision owns the new leg, even when one RAF runs
      // several ticks. The impact anchor can differ from the tick-end ball.
      for (let i = point.events.length - 1; i >= 0; i--) {
        const event = point.events[i]!;
        if (event.tick <= this.observedTick) break;
        if (event.kind === 'stroke' || event.kind === 'surface') {
          const y = event.kind === 'surface' && event.surface === 'floor' ? COURT_WORLD.BALL_RADIUS : event.y;
          this.history = [{ x: event.x, y, z: event.z }];
          this.historyTick = event.tick;
          break;
        }
      }
      this.observedTick = point.tick;
    }
    if (point.tick - this.historyTick >= 2 || this.historyTick < 0 || (this.continuous && !this.history.length)) {
      this.history.unshift({ x: point.ball.x, y: point.ball.y, z: point.ball.z });
      this.history.length = Math.min(this.history.length, maxSamples);
      this.historyTick = point.tick;
    }
  }

  /** Newest-first ball positions sampled every second tick, for a short readable trail. */
  ballTrail(point: Readonly<PracticePoint>, maxSamples = 9): ReadonlyArray<{ x: number; y: number; z: number }> {
    this.recordBall(point, maxSamples);
    if (!this.continuous || this.history.length === 0) return this.history;
    const { x, y, z } = point.ball;
    const newest = this.history[0]!;
    if (newest.x === x && newest.y === y && newest.z === z) return this.history;
    return [{ x, y, z }, ...this.history.slice(0, maxSamples - 1)];
  }

  resolve(actor: Athlete, tick: number): Locomotion {
    let s = this.states.get(actor.id);
    if (!s || tick < s.lastTick) {
      s = { running: false, moving: false, side: actor.vx < 0 ? -1 : 1, pendingSince: -1, poseSince: tick - POSE_DWELL_TICKS, lean: 0, phase: 0, lastTick: tick, vx: actor.vx, vz: actor.vz, plant: 0 };
      this.states.set(actor.id, s);
    }
    const dt = Math.max(0, tick - s.lastTick);
    s.lastTick = tick;
    const speed = Math.hypot(actor.vx, actor.vz);

    // Run-pose hysteresis. When entering a run from planted/idle stance, align
    // facing immediately with the true lateral direction so the athlete never
    // sprints backwards while waiting for the reversal dwell.
    if (this.continuous) {
      this.resolveCourtRun(s, actor, tick);
    } else if ((s.running ? speed < RUN_EXIT : speed > RUN_ENTER) && tick - s.poseSince >= POSE_DWELL_TICKS) {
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
    if (!this.continuous && lateral && wanted !== s.side) {
      if (s.pendingSince < 0) s.pendingSince = tick;
      if (tick - s.pendingSince >= FLIP_DWELL_TICKS) {
        s.side = wanted;
        s.pendingSince = -1;
      }
    } else if (!this.continuous) s.pendingSince = -1;

    // Smoothed athletic lean into lateral travel (damped when planted). Planted feet are never moved by lean.
    const targetLean = this.premium
      ? (s.moving ? Math.max(-0.045, Math.min(0.045, actor.vx * 0.009)) : 0)
      : Math.max(-0.07, Math.min(0.07, actor.vx * 0.012));
    const leanRate = this.premium ? (s.moving ? 0.1 : 0.16) : 0.12;
    s.lean += (targetLean - s.lean) * Math.min(1, leanRate * (this.continuous ? dt : Math.max(1, dt)));
    s.phase += (speed * dt / 60) / STRIDE_METERS * 2;

    if (this.plantedFootwork && dt > 0) {
      // Load the stance when velocity drops along the previous direction.
      // A change from forward travel into a lateral cut is a brake too.
      const previousSpeed = Math.hypot(s.vx, s.vz);
      const alongPrevious = previousSpeed > 0 ? (actor.vx * s.vx + actor.vz * s.vz) / previousSpeed : 0;
      const brake = previousSpeed > 1.1 ? Math.max(0, (previousSpeed - alongPrevious) / dt) : 0;
      s.plant = actor.stroke ? 0 : Math.max(s.plant * 0.78 ** dt, Math.min(1, brake / 0.65));
      s.vx = actor.vx;
      s.vz = actor.vz;
    }

    const action: AthleteActionKind = actor.stroke ? actor.stroke.action
      : s.running ? (s.side < 0 ? 'run_left' : 'run_right') : 'ready';
    const shufflePx = this.continuous && action === 'ready' && s.moving
      ? Math.min(1.6, speed * 0.58) * Math.abs(Math.sin(s.phase * Math.PI * 0.5)) : undefined;
    // The authored ready stance keeps the racket in front during short
    // adjustments. Alternate the lifted foot using the same stride phase.
    const lift = this.plantedFootwork && action === 'ready' && s.moving
      ? Math.sin(s.phase * Math.PI) * Math.min(1, speed / 2.4) : 0;
    const step = Math.round(lift * 2);
    const shuffleStep = step === -2 || step === -1 || step === 1 || step === 2 ? step : undefined;
    return { action, leanRad: s.lean, stridePhase: s.phase, moving: s.moving, shufflePx,
      plant: this.plantedFootwork ? s.plant : undefined, shuffleStep };
  }

  private resolveCourtRun(state: State, actor: Athlete, tick: number): void {
    const lateralSpeed = Math.abs(actor.vx);
    const side = actor.vx < 0 ? -1 : 1;
    // The authored run poses depict lateral travel. At a brake, turn or
    // forward/back adjustment, pass through the ready stance instead.
    const reversing = side !== state.side;
    if (state.running && (reversing || lateralSpeed < RUN_EXIT || lateralSpeed < Math.abs(actor.vz) * 0.6)) {
      state.running = false;
      state.pendingSince = -1;
    }
    if (state.running) return;
    if (lateralSpeed < RUN_ENTER || lateralSpeed < Math.abs(actor.vz) * 0.8) {
      state.pendingSince = -1;
      return;
    }
    if (state.pendingSince < 0 || reversing) {
      state.pendingSince = tick;
      state.side = side;
    }
    if (tick - state.pendingSince >= COURT_TURN_TICKS) {
      state.running = true;
      state.pendingSince = -1;
    }
  }
}

export function resolveAll(tracker: LocomotionTracker, point: Readonly<PracticePoint>): Map<string, Locomotion> {
  return new Map(point.athletes.map(a => [a.id, tracker.resolve(a, point.tick)]));
}
