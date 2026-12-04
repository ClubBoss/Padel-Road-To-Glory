import type { AthleteState, PerkMastery } from '../types';
import { ACTIVITIES_CATALOG } from '../../content/catalogs/gameCatalog';
import { MASTERY_MAX, MASTERY_THRESHOLD } from './mastery';

export const LOB_PERK_ID = 'perk_precision_lob';
export const LOB_LEARNING_TARGET = 8;
export const LOB_HOME_LIMIT = 4;
export const HOME_CONTROL_DRILL = 'train_home_ball_control';
export const OVERHEAD_PERK_ID = 'perk_overhead_placement';
export const NET_PATTERN_DRILL = 'train_net_patterns';
export const COUNTER_PERK_ID = 'perk_low_ball_counter';
export const RETURN_PERK_ID = 'perk_return_placement';
export const GLASS_TRANSITION_DRILL = 'train_glass_transition';
export const RETURN_PATTERN_DRILL = 'train_return_patterns';

type Route = { id: string; multiplier: number; foundationLimit?: number; note: string };
type PracticeRecipe = { target: number; routes: readonly Route[] };
const recipes: Readonly<Record<string, PracticeRecipe>> = {
  [LOB_PERK_ID]: { target: LOB_LEARNING_TARGET, routes: [
    { id: HOME_CONTROL_DRILL, multiplier: 1, foundationLimit: LOB_HOME_LIMIT, note: 'Free foundations; cannot finish full-court learning.' },
    { id: 'train_wall_drills', multiplier: 1, note: 'Free court practice; repeat to build technique.' },
    { id: 'train_bandeja_clinic', multiplier: 2, note: 'Focused coaching; double targeted effort per completed unit.' },
  ] },
  [OVERHEAD_PERK_ID]: { target: 8, routes: [
    { id: 'train_strength_circuit', multiplier: 1, foundationLimit: 4, note: 'Free physical foundations; on-court placement still needed.' },
    { id: 'train_explosive_gym', multiplier: 2, foundationLimit: 4, note: 'Faster physical preparation; cannot replace court technique.' },
    { id: NET_PATTERN_DRILL, multiplier: 1, note: 'Free on-court placement; also improves learned Net Poach.' },
  ] },
  [COUNTER_PERK_ID]: { target: 8, routes: [
    { id: 'train_park_run', multiplier: 1, foundationLimit: 4, note: 'Free footwork foundations; court practice is still needed.' },
    { id: 'train_agility_ladder', multiplier: 2, note: 'Paid court footwork, double targeted effort.' },
    { id: GLASS_TRANSITION_DRILL, multiplier: 1, note: 'Free court recovery; also develops learned Double-Glass Rescue.' },
  ] },
  perk_glass_retriever: { target: 0, routes: [
    { id: GLASS_TRANSITION_DRILL, multiplier: 1, note: 'Builds mastery and prepares Low-Ball Counter.' },
  ] },
  [RETURN_PERK_ID]: { target: 8, routes: [
    { id: HOME_CONTROL_DRILL, multiplier: 1, foundationLimit: 4, note: 'Free touch foundations; actual returns need court practice.' },
    { id: RETURN_PATTERN_DRILL, multiplier: 1, note: 'Free return placement. Learn Precision Lob through its own drills.' },
  ] },
  perk_net_poach: { target: 0, routes: [
    { id: NET_PATTERN_DRILL, multiplier: 1, note: 'Free net-pattern practice also develops Overhead Placement.' },
  ] },
};

export function techniqueLearningTarget(perkId: string): number {
  return recipes[perkId]?.target ?? 0;
}

export function techniquePracticeProgress(state: AthleteState, perkId: string): number {
  const target = techniqueLearningTarget(perkId);
  const progress = state.perkMastery[perkId];
  return progress && progress.level >= 1 ? target
    : Math.max(0, Math.min(target, Number.isSafeInteger(progress?.xp) ? progress!.xp : 0));
}

export function lobPracticeProgress(state: AthleteState): number {
  return techniquePracticeProgress(state, LOB_PERK_ID);
}

export function settleOneTechnique(state: AthleteState, perkId: string, activityId: string, completedUnits: number): {
  perkMastery: AthleteState['perkMastery']; earned: number;
} {
  const same = { perkMastery: state.perkMastery, earned: 0 };
  const recipe = recipes[perkId];
  const route = recipe?.routes.find(r => r.id === activityId);
  if (!recipe || !route || !Number.isSafeInteger(completedUnits) || completedUnits <= 0) return same;
  const old = state.perkMastery[perkId];
  const effort = completedUnits * route.multiplier;
  let next: PerkMastery;
  let earned: number;
  if (!old || old.level === 0) {
    if (!recipe.target) return same;
    const before = techniquePracticeProgress(state, perkId);
    const after = Math.max(before, Math.min(route.foundationLimit ?? recipe.target, before + effort));
    earned = after - before;
    next = { level: 0, xp: after };
  } else {
    if (route.foundationLimit !== undefined || old.level >= MASTERY_MAX) return same;
    earned = Math.min(effort, (MASTERY_MAX - old.level) * MASTERY_THRESHOLD - old.xp);
    const xp = old.xp + earned;
    const level = Math.min(MASTERY_MAX, old.level + Math.floor(xp / MASTERY_THRESHOLD));
    next = { level, xp: level === MASTERY_MAX ? 0 : xp % MASTERY_THRESHOLD };
  }
  return earned > 0 ? { perkMastery: { ...state.perkMastery, [perkId]: next }, earned } : same;
}

export function settleLobPractice(state: AthleteState, activityId: string, completedUnits: number) {
  return settleOneTechnique(state, LOB_PERK_ID, activityId, completedUnits);
}

/** All targeted credits are computed only at existing activity settlement. */
export function settleTargetedPractice(state: AthleteState, activityId: string, completedUnits: number) {
  let perkMastery = state.perkMastery;
  const gains: Record<string, number> = {};
  for (const id of Object.keys(recipes)) {
    const result = settleOneTechnique({ ...state, perkMastery }, id, activityId, completedUnits);
    perkMastery = result.perkMastery;
    if (result.earned > 0) gains[id] = result.earned;
  }
  return { perkMastery, gains };
}

/** Exact credit at current progress; future queued state can differ. */
export function techniqueTrainingOptions(state: AthleteState, perkId: string) {
  return (recipes[perkId]?.routes ?? []).map(route => {
    const activity = ACTIVITIES_CATALOG[route.id]!;
    return { activity, note: route.note, earned: settleOneTechnique(state, perkId, route.id, activity.discreteUnits).earned };
  }).filter(option => option.earned > 0);
}

export function lobTrainingOptions(state: AthleteState) {
  return techniqueTrainingOptions(state, LOB_PERK_ID);
}
