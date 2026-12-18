import type { LoadedSetup } from './careerSetup';
import type { LiveSet } from './liveSet';
import { PracticePoint, RACKET_CONVERGENCE_V1 } from './simulation';

/** The normal convergence kernel on the existing detached LiveSet. No recorder, save or reward. */
export function clubExhibitionRally(loaded: LoadedSetup, set: LiveSet, attemptIndex: number): PracticePoint {
  const serve = set.next();
  return new PracticePoint('serve', 16 + attemptIndex * 7, loaded.setup.styles, loaded.builds, 'near',
    { server: serve.server, attempt: serve.attempt, deuce: serve.deuce }, RACKET_CONVERGENCE_V1);
}
