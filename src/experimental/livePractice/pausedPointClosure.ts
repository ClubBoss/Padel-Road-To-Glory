import { COURT_WORLD } from '../integratedMatch/courtProjection';
import type { PointClosure } from './simulation';

/** Preserve the ordinary rendered closure snapshot without advancing it. */
export function closureFrame<T>(point: T, closure: { view(): T } | null, phase: string, pausePreserved = true): T {
  return closure && (phase === 'ended' || (pausePreserved && phase === 'paused')) ? closure.view() : point;
}

/** doneAt and pause timestamps share the monotonic animation clock. A zero
 * doneAt means the closure is still settling and has no delay to preserve. */
export function resumeClosureDoneAt(doneAt: number, pausedAt: number | undefined, resumedAt: number): number {
  if (!doneAt || pausedAt === undefined || resumedAt < pausedAt) return doneAt;
  return doneAt + (resumedAt - pausedAt);
}

/** Settings must never allow a new rally to start behind its inert court. */
export const pauseForCourtSettings = (phase: string, canPauseBetween: boolean) =>
  phase === 'ready' || phase === 'live' || (phase === 'ended' && canPauseBetween);

/** Ordinary Clubhouse scores are already displayed throughout the dead-ball follow-through. */
export function settledPointHoldMs(clubhouse: boolean, fault: boolean, gameWon: boolean): number {
  return clubhouse && !fault && !gameWon ? 0 : 700;
}

interface ClosurePresentationContext {
  ordinaryUnified: boolean;
  manual: boolean;
  fault: boolean;
  game: boolean;
  final: boolean;
  changeover: boolean;
  pendingSave: boolean;
}

/** The existing fixed closure is the fallback. Only an uninterrupted ordinary
 * Auto point may omit its now-inactive tail; the scored point/recorder is not
 * touched. Retain at least one second of natural follow-through and never cut
 * a moving athlete or visible airborne/fast-rolling ball. */
export function closurePresentationComplete(closure: PointClosure, context:ClosurePresentationContext) {
  if (closure.done) return true;
  if (!context.ordinaryUnified || context.manual || context.fault || context.game ||
      context.final || context.changeover || context.pendingSave || closure.tick - closure.point.tick < 60) return false;
  const {ball,athletes} = closure;
  return ball.y <= COURT_WORLD.BALL_RADIUS + 1e-6 && ball.vy === 0 &&
    Math.hypot(ball.vx,ball.vz) < .5 &&
    athletes.every(a => Math.hypot(a.vx,a.vz) < .2);
}
