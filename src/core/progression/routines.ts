import { ACTIVITIES_CATALOG } from '../../content/catalogs/gameCatalog';
import { canStartActivity, enqueueActivity, startActivity } from '../engine';
import type { AthleteState } from '../types';

export const ROUTINES = [
  { id: 'technical', name: 'Technique routine', activities: ['rest_bed_recovery', 'eat_pantry_bowl', 'train_wall_drills'] },
  { id: 'power', name: 'Power routine', activities: ['rest_bed_recovery', 'eat_pantry_bowl', 'train_strength_circuit'] },
  { id: 'agility', name: 'Agility routine', activities: ['rest_bed_recovery', 'eat_pantry_bowl', 'train_park_run'] },
] as const;
export type RoutineId = typeof ROUTINES[number]['id'];
export function routinesUnlocked(state: AthleteState): boolean {
  return state.careerStarted && state.league.totalPlayed >= 3;
}
/** Explicit, finite schedule. Subsequent activities use the existing queue revalidation at start. */
export function startRoutine(state: AthleteState, id: RoutineId, nowMs: number): { state: AthleteState; error?: string } {
  const routine = ROUTINES.find(r => r.id === id);
  if (!routine || !routinesUnlocked(state)) return { state, error: 'Finish the first season to unlock routines.' };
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
