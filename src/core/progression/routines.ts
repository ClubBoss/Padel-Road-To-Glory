import { ACTIVITIES_CATALOG } from '../../content/catalogs/gameCatalog';
import { canStartActivity, enqueueActivity, startActivity } from '../engine';
import type { AthleteState } from '../types';

export const ROUTINES = [
  { id: 'technical', name: 'Technique routine', activities: ['rest_bed_recovery', 'eat_pantry_bowl', 'train_wall_drills'] },
  { id: 'power', name: 'Power routine', activities: ['rest_bed_recovery', 'eat_pantry_bowl', 'train_strength_circuit'] },
  { id: 'agility', name: 'Agility routine', activities: ['rest_bed_recovery', 'eat_pantry_bowl', 'train_park_run'] },
] as const;
const WORKDAY = { id: 'workday', name: 'Workday routine', activities: ['rest_bed_recovery', 'eat_pantry_bowl', 'work_cafe_shift'] } as const;
export type RoutineId = typeof ROUTINES[number]['id'] | typeof WORKDAY.id;
export function routinesUnlocked(state: AthleteState): boolean {
  const equippedPracticeSpace = state.equippedItems.desk === 'desk_tactics_board' || state.equippedItems.training_gear === 'gear_mobility_kit';
  return state.careerStarted && (state.league.totalPlayed >= 3 || (state.story.completedTrainingSessions >= 4 && equippedPracticeSpace));
}
export function availableRoutines(state: AthleteState) {
  return [
    ...(routinesUnlocked(state) ? ROUTINES : []),
    ...(state.careerStarted && state.story.completedWorkShifts >= 4 ? [WORKDAY] : []),
  ];
}

/** Explicit, finite schedule. Subsequent activities use the existing queue revalidation at start. */
export function startRoutine(state: AthleteState, id: RoutineId, nowMs: number): { state: AthleteState; error?: string } {
  const routine = availableRoutines(state).find(r => r.id === id);
  if (!routine) return { state, error: id === 'workday' ? 'Complete four shifts to earn the workday routine.' : 'Finish one season, or complete four training sessions and equip a tactics bench or mobility kit.' };
  if (state.activeActivity || state.activityQueue.length) return { state, error: 'Finish or clear your current schedule first.' };
  if (!routine.activities.every(a => ACTIVITIES_CATALOG[a]?.costCents === 0)) return { state, error: 'Routine must be free.' };
  const first = routine.activities[0];
  if (!canStartActivity(state, first).allowed) return { state, error: 'Recovery is not available right now.' };
  let result = startActivity(state, first, nowMs);
  if (result.error) return { state, error: result.error };
  for (const id of routine.activities.slice(1)) {
    result = enqueueActivity(result.state, id, nowMs);
    if (result.error) return { state, error: result.error };
  }
  return result;
}
