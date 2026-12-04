import type { AthleteState, PerkMastery } from '../types';
import { MASTERY_MAX, MASTERY_THRESHOLD } from './mastery';

export const LOB_PERK_ID = 'perk_precision_lob';
export const LOB_LEARNING_TARGET = 8;
export const LOB_HOME_LIMIT = 4;
export const HOME_CONTROL_DRILL = 'train_home_ball_control';

export function lobPracticeProgress(state: AthleteState): number {
  const progress = state.perkMastery[LOB_PERK_ID];
  return progress && progress.level >= 1 ? LOB_LEARNING_TARGET
    : Math.max(0, Math.min(LOB_LEARNING_TARGET, Number.isSafeInteger(progress?.xp) ? progress!.xp : 0));
}

/** Earn effort only from completed discrete activity units, never from a replay or timer alone. */
export function settleLobPractice(state: AthleteState, activityId: string, completedUnits: number): {
  perkMastery: AthleteState['perkMastery']; earned: number;
} {
  const same = { perkMastery: state.perkMastery, earned: 0 };
  if (!Number.isSafeInteger(completedUnits) || completedUnits <= 0) return same;
  const home = activityId === HOME_CONTROL_DRILL;
  const court = activityId === 'train_wall_drills' || activityId === 'train_bandeja_clinic';
  if (!home && !court) return same;
  const old = state.perkMastery[LOB_PERK_ID];
  let next: PerkMastery;
  let earned: number;
  if (!old || old.level === 0) {
    const before = lobPracticeProgress(state);
    const after = Math.max(before, Math.min(home ? LOB_HOME_LIMIT : LOB_LEARNING_TARGET, before + completedUnits));
    earned = after - before;
    next = { level: 0, xp: after };
  } else {
    // Home ball control cannot replace court technique at advanced ranks.
    if (home || old.level >= MASTERY_MAX) return same;
    earned = completedUnits;
    const xp = old.xp + earned;
    const level = Math.min(MASTERY_MAX, old.level + Math.floor(xp / MASTERY_THRESHOLD));
    next = { level, xp: level === MASTERY_MAX ? 0 : xp % MASTERY_THRESHOLD };
  }
  return earned > 0 ? { perkMastery: { ...state.perkMastery, [LOB_PERK_ID]: next }, earned } : same;
}
