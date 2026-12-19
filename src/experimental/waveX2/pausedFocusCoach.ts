import type { PrimaryAxisId } from '../../core/types';
import { FOCUSED_HOME_MS, startCoach } from '../v10c/development';
import type { DeltaState } from '../w19/deltaEngine';
import { preparationChoice, sameOrdinaryLivePreparation, type PreparationTarget } from './rematchPreparation';

/** Reuse the exclusive clock: manual pause stays set, even after the coach ends. */
function projectCoach(state: DeltaState, axis: PrimaryAxisId): DeltaState {
  const home = state.development?.home;
  if (state.archive?.mode !== 'sport-stable' || !state.world?.functional ||
      state.trialPartner || state.tour?.active || !home?.paused || home.drillId !== undefined ||
      home.durationMs !== FOCUSED_HOME_MS || home.axis === axis) return state;
  return startCoach(state, axis);
}

export function pausedFocusCoachQuote(state: DeltaState, axis: PrimaryAxisId) {
  const projected = projectCoach(state, axis);
  return projected !== state ? projected.development?.coach : undefined;
}

/** Recheck the existing paused Focus and live setup at the actual authority write. */
export function startReviewedPausedFocusCoach(current: DeltaState, reviewed: DeltaState, axis: PrimaryAxisId,
  target: PreparationTarget, currentTarget: PreparationTarget | undefined): DeltaState {
  const home = current.development?.home, before = reviewed.development?.home;
  if (!home || !before?.paused || home.axis !== before.axis || home.remainingMs !== before.remainingMs ||
      home.durationMs !== before.durationMs || home.effort !== before.effort || home.drillId !== before.drillId ||
      current.development?.appointments !== reviewed.development?.appointments ||
      !sameOrdinaryLivePreparation(target, currentTarget) ||
      !preparationChoice(reviewed, target, true) || !preparationChoice(current, target, true)) return current;
  return projectCoach(current, axis);
}
