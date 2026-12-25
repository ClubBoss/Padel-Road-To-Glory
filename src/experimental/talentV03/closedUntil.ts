import type { DeltaState } from '../w19/deltaEngine';

/** Why points and techniques cannot be changed now, in the words of what has to end first. */
export const closedUntil = (delta: DeltaState): string | undefined => delta.draft ? 'After this set' : delta.tour?.active ? 'After the Arena tour'
  : delta.development?.home || delta.development?.coach || delta.training ? 'After training' : undefined;
