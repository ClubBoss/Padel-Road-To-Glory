import type { LoadedSetup } from './careerSetup';
import type { LiveSet } from './liveSet';
import { PracticePoint, RACKET_CONVERGENCE_V1 } from './simulation';

/** The normal convergence kernel on the existing detached LiveSet. No recorder, save or reward. */
export function clubExhibitionRally(loaded: LoadedSetup, set: LiveSet, attemptIndex: number, rivalChoices = false): PracticePoint {
  const serve = set.next();
  const lift = rivalChoices && loaded.source === 'career' && !loaded.setup.champion &&
    !loaded.setup.bo3Leg && loaded.setup.rivalStyleKind === 'glass_retrievers' ? 'lift' : undefined;
  return new PracticePoint('serve', 16 + attemptIndex * 7, loaded.setup.styles, loaded.builds, 'near',
    { server: serve.server, attempt: serve.attempt, deuce: serve.deuce }, RACKET_CONVERGENCE_V1, lift);
}
