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
