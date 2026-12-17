export interface VisibleCourtFrame {
  readonly point: object;
  readonly tick: number;
  readonly phase?: string;
  readonly locale: string;
  readonly reducedMotion: boolean;
}

/** Frozen sporting geometry can stay on the same point/tick while phase owns
 * a different visual cue. Cache those as distinct presentations. */
export function sameVisibleCourtFrame(previous: VisibleCourtFrame | null, next: VisibleCourtFrame) {
  return previous !== null && previous.point === next.point && previous.tick === next.tick &&
    previous.phase === next.phase && previous.locale === next.locale && previous.reducedMotion === next.reducedMotion;
}
