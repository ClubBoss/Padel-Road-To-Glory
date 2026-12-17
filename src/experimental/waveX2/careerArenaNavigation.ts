import type { DeltaState } from '../w19/deltaEngine';
import { activeTourBrief } from './activeTourBrief';
import { livingArenaAvailable, type NextMatch } from './waveX2Model';

/** Does the existing Career action mean “open the selector,” not “play the selected set”? */
export function careerArenaDrawer(state: DeltaState, intent: NextMatch | null | undefined, hasPreparation: boolean) {
  if (hasPreparation || !livingArenaAvailable(state)) return false;
  if (state.tour?.active) return Boolean(activeTourBrief(state, intent?.arenaEvent)?.next);
  return !intent?.arenaEvent;
}
