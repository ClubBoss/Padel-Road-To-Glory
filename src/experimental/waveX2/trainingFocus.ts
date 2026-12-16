import type { PrimaryAxisId } from '../../core/types';
import type { DeltaState } from '../w19/deltaEngine';

export type TrainingFocusRequest = { axis: PrimaryAxisId | 'endurance'; keyboard: boolean };

/** Route to an existing active lesson before exposing another axis's controls. */
export function requestedTrainingAxis(request: TrainingFocusRequest | undefined, state: DeltaState, earthActive: boolean) {
  if (!request) return;
  if (earthActive) return 'endurance' as const;
  return state.development?.coach?.axis ?? state.development?.home?.axis ?? state.training?.axis ?? request.axis;
}
