import {
  angleAccess, availableSp, canTrainElementAtCap, effortRank, level, netRushAccess, nextTierRank, permanentRank, techniqueAxis, techniqueTier,
  thresholds, type RpgState, type TechniqueId,
} from '../../lib/legacies/progression';
import { EARTH_EFFORT } from '../liveSettlement/candidateCareer';
import { AXES, DEVELOPMENT_CAP, effortProgress, homeCredit, type EffortCurve } from '../v10c/development';
import type { DeltaState } from '../w19/deltaEngine';
import type { PrimaryAxisId } from '../../core/types';

/**
 * Athlete goals that remain after the career's title path, read from the saved athlete only.
 * Read-only: nothing here grants, unlocks, prices or spends. Every goal names the existing lawful
 * route (Talents for development points and techniques, Training for drills and Earth sessions).
 * A goal that the current rules cannot reach is returned as `blocked` with its exact reason, so the
 * player is never sent to an action that cannot change it.
 */
export type AthleteGoal = Readonly<
  | { kind: 'technique'; technique: TechniqueId; tier: 1 | 2; needRank: number; haveRank: number;
      route?: 'talents' | 'element'; blocked?: 'points-invested' | 'no-rank' }
  | { kind: 'learn'; technique: TechniqueId; route?: 'talents' | 'element'; blocked?: 'points-invested' | 'no-rank' }
  | { kind: 'endurance'; rank: 0 | 1; effort: number; goal: 30 | 90; sessions: number; route: 'training' }
  | { kind: 'base'; axis: PrimaryAxisId; rank: number; drills?: number; route: 'training' }
>;

export const ENDURANCE_RANK_EFFORT = [30, 90] as const;
const learned = (rpg: RpgState, technique: TechniqueId) =>
  technique === 'angle' ? rpg.learnedAngle : rpg.learnedNetRush === true;
const access = (rpg: RpgState, technique: TechniqueId) =>
  technique === 'angle' ? angleAccess(rpg) : netRushAccess(rpg);

/** True when every development point the athlete can ever earn has been earned and none is free. */
export function pointsInvested(rpg: RpgState) {
  return level(rpg) >= thresholds.length && availableSp(rpg) <= 0;
}

export function athleteHorizon(state: DeltaState, rpg: RpgState, opts: Readonly<{ integrated?: boolean; curve?: EffortCurve; elementTraining?:boolean }> = {}): AthleteGoal[] {
  const goals: AthleteGoal[] = [];
  const free = availableSp(rpg) > 0;
  const techniques: TechniqueId[] = opts.integrated ? ['angle', 'rush'] : ['angle'];
  for (const technique of techniques) {
    const axis=techniqueAxis[technique];
    const rank = permanentRank(rpg,axis);
    const canAdd=opts.elementTraining && canTrainElementAtCap(rpg) ? 2-effortRank(rpg,axis) : 0;
    if (learned(rpg, technique)) {
      const next = nextTierRank(rpg, technique);
      if (next === undefined) continue;
      const tier = techniqueTier(rpg, technique) as 1 | 2;
      // Only development points raise Control / Agility element ranks; drills raise the base attribute.
      goals.push({ kind: 'technique', technique, tier, needRank: next, haveRank: rank,
        ...(free ? { route: 'talents' as const } : rank+canAdd >= next ? {route:'element' as const} : { blocked: pointsInvested(rpg) ? 'points-invested' as const : 'no-rank' as const }) });
    } else if (rpg.sets > 0) {
      goals.push({ kind: 'learn', technique,
        ...(access(rpg, technique) || free ? { route: 'talents' as const }
          : canAdd > 0 ? {route:'element' as const} : pointsInvested(rpg) ? { blocked: 'points-invested' as const } : { blocked: 'no-rank' as const }) });
    }
  }
  const endurance = effortRank(rpg, 'endurance');
  if (endurance < 2) {
    const goal = ENDURANCE_RANK_EFFORT[endurance]!;
    goals.push({ kind: 'endurance', rank: endurance as 0 | 1, effort: rpg.effort.endurance, goal,
      sessions: Math.ceil(Math.max(0, goal - rpg.effort.endurance) / EARTH_EFFORT), route: 'training' });
  }
  if (state.development) {
    // The two most informative base directions: deepen the strongest, or lift the weakest.
    const open = AXES.filter(axis => state.athlete.axes[axis] < DEVELOPMENT_CAP)
      .map(axis => ({ axis, rank: state.athlete.axes[axis] }));
    const ordered = [...open].sort((a, b) => b.rank - a.rank || AXES.indexOf(a.axis) - AXES.indexOf(b.axis));
    const picks = [ordered[0], ordered.at(-1)].filter((row, i, all): row is NonNullable<typeof row> =>
      row !== undefined && all.findIndex(other => other?.axis === row.axis) === i);
    for (const { axis, rank } of picks) {
      const { effort, goal } = effortProgress(state, axis, opts.curve);
      const base = homeCredit(state, axis, false, opts.curve);
      const drills = goal > effort && base > 0 ? Math.ceil((goal - effort) / base) : undefined;
      goals.push({ kind: 'base', axis, rank, ...(drills ? { drills } : {}), route: 'training' });
    }
  }
  return goals;
}

/** Goals the player can advance with an existing action today. */
export const reachableGoals = (goals: readonly AthleteGoal[]) => goals.filter(goal => goal.route !== undefined);
