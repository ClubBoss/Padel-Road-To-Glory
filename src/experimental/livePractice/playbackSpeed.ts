import { STEP } from './simulation';

/**
 * Wave VI.A match pacing (H46): wall-clock scheduling only.
 *
 * The sporting simulation always advances in whole fixed STEP ticks. Playback speed only decides how many
 * of those ticks are due for one animation frame, so the same resolved tick inputs and seed give the same
 * point at 1x, 2x and 3x. Fast-forward is an Auto convenience: deliberate player input restores 1x before
 * any input is sampled or any tick advances, release never re-accelerates, and only an explicit selection
 * while nothing manual is pending can accelerate again.
 */
export const PLAYBACK_SPEEDS = [1, 2, 3] as const;
export type PlaybackSpeed = typeof PLAYBACK_SPEEDS[number];

/** Pressed pointers, unsampled gestures and unresolved manual commitments (held racket, buffered aim, explicit swing). */
export interface ManualState { input: boolean; commitment: boolean }
const isManual = (manual: ManualState) => manual.input || manual.commitment;

export class MatchPlayback {
  private current: PlaybackSpeed = 1;
  private extra = 1;
  /** Simulated seconds owed to the fixed-step loop. Always below one STEP after a completed drain. */
  accumulator = 0;

  get speed(): PlaybackSpeed { return this.current; }
  /** Further multiplier over the chosen speed, for passages the player asked to pass over. Still whole ticks; any other choice or a touch ends it. */
  get rushing(): boolean { return this.extra > 1; }
  rush(factor: number): void { this.extra = this.current > 1 ? factor : 1; }

  /** Explicit player choice. Acceleration is refused while manual input or a manual commitment is unresolved. */
  select(speed: PlaybackSpeed, manual: ManualState): PlaybackSpeed {
    this.current = speed > 1 && isManual(manual) ? 1 : speed;
    this.extra = 1;
    return this.current;
  }

  /** Next speed for a compact cycling control, or null when acceleration is currently refused. */
  next(manual: ManualState): PlaybackSpeed | null {
    const index = PLAYBACK_SPEEDS.indexOf(this.current);
    const next = PLAYBACK_SPEEDS[(index + 1) % PLAYBACK_SPEEDS.length];
    return next > 1 && isManual(manual) ? null : next;
  }

  /**
   * Call once per animation frame before input is sampled and before the frame's time is added.
   * Returns true when deliberate input has just restored 1x. Leftover sub-STEP time is kept: no tick is skipped.
   */
  takeover(manual: ManualState): boolean {
    if (this.current === 1 || !isManual(manual)) return false;
    this.current = 1;
    this.extra = 1;
    return true;
  }

  /** Pause, lifecycle cancellation and a new point drop owed time; the chosen speed is kept. */
  reset(): void { this.accumulator = 0; }

  /**
   * Adds one frame of already-bounded wall-clock time and runs every whole tick that is due.
   * `ready` is checked before each tick; `step` returns false to stop the frame (for example a recording limit).
   * At 1x this is exactly the PR93 loop: accumulator += elapsed * pace; while (accumulator >= STEP) { step; -= STEP }.
   */
  run(elapsedSec: number, pace: number, ready: () => boolean, step: () => boolean): number {
    this.accumulator += elapsedSec * pace * this.current * this.extra; // x * 1 is exact: 1x is bit-identical to PR93
    let ticks = 0;
    while (this.accumulator >= STEP && ready()) {
      const keepGoing = step();
      ticks += 1;
      if (!keepGoing) return ticks;
      this.accumulator -= STEP;
    }
    return ticks;
  }

  /** Real-time presentation delays (between points) shrink with the chosen speed; sporting time does not. */
  delay(ms: number): number { return ms / (this.current * this.extra); }
}

/** Accept only an explicit plain court press while a non-terminal ordinary
 * point is settling. The controls remain disabled; this changes pace only. */
export function slowAutoBetweenPoints(playback:MatchPlayback,state:{
  ordinary:boolean;phase:string;ongoing:boolean;changeover:boolean;
},event:Pick<PointerEvent,'button'|'target'>):boolean {
  if (!state.ordinary || state.phase!=='ended' || !state.ongoing || state.changeover || event.button!==0 ||
      (event.target as Element|null)?.closest?.('button, a, input, select, textarea, summary, [role="button"]')) return false;
  return playback.takeover({input:true,commitment:false});
}
