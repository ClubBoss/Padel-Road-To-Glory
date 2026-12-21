import {
  angleAccess, availableSp, canTrainElementAtCap, ELEMENT_TRAINING_EFFORT_CAP, effortRank, level, netRushAccess, nextTierRank, permanentRank, techniqueAxis, techniqueTier,
  remainingSp, thresholds, type RpgState, type TechniqueId, type ElementTrainingAxis,
} from '../../lib/legacies/progression';
import { EARTH_EFFORT } from '../liveSettlement/candidateCareer';
import { AXES, DEVELOPMENT_CAP, effortProgress, homeCredit, type EffortCurve } from '../v10c/development';
import type { DeltaState } from '../w19/deltaEngine';
import { earthTrainingGoal } from './earthTrainingProgress';
import type { PrimaryAxisId } from '../../core/types';

/**
 * Athlete goals that remain after the career's title path, read from the saved athlete only.
 * Read-only: nothing here grants, unlocks, prices or spends. Every goal names the existing lawful
 * route (Talents for development points and techniques, Training for drills and Earth sessions).
 * A goal that the current rules cannot reach is returned as `blocked` with its exact reason, so the
 * player is never sent to an action that cannot change it.
 */
type ReadOnlyRankGap=Readonly<{rankNeeded:number;freeNow:number;futurePoints:number;freeTrainingRanks:number}>;

type ElementRoute = { elementAxis?: ElementTrainingAxis; elementSessions?: number };
export type AthleteGoal = Readonly<
  | { kind: 'technique'; technique: TechniqueId; tier: 1 | 2; needRank: number; haveRank: number;
      route?: 'talents' | 'element'; blocked?: 'points-invested' | 'no-rank' | 'rank-unreachable';
      rankGap?:ReadOnlyRankGap } & ElementRoute
  | { kind: 'learn'; technique: TechniqueId; route?: 'talents' | 'element'; blocked?: 'points-invested' | 'no-rank' | 'rank-unreachable' } & ElementRoute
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
  const points = availableSp(rpg);
  const free = points > 0;
  const elementAtCap = Boolean(opts.elementTraining && canTrainElementAtCap(rpg));
  const techniques: TechniqueId[] = opts.integrated ? ['angle', 'rush'] : ['angle'];
  for (const technique of techniques) {
    const axis=techniqueAxis[technique] as ElementTrainingAxis;
    const rank = permanentRank(rpg,axis);
    const trainingRank=effortRank(rpg,axis);
    const canAdd=elementAtCap ? 2-trainingRank : 0;
    function elementRoute(ranksNeeded:number) {
      const threshold=ranksNeeded === 1 ? earthTrainingGoal(rpg.effort[axis]) : ELEMENT_TRAINING_EFFORT_CAP;
      return {route:'element' as const,elementAxis:axis,
        elementSessions:threshold===undefined ? undefined : Math.ceil((threshold-rpg.effort[axis])/EARTH_EFFORT)};
    }
    if (learned(rpg, technique)) {
      const next = nextTierRank(rpg, technique);
      if (next === undefined) continue;
      const tier = techniqueTier(rpg, technique) as 1 | 2;
      const need = next - rank;
      // This opt-in level-cap path can reach a technique tier without allocating a point.
      // A single spare point is not a full route when the next tier is two ranks away.
      const route = canAdd >= need ? elementRoute(need)
        : points >= need ? {route:'talents' as const}
        : {blocked:elementAtCap ? 'rank-unreachable' as const :
          pointsInvested(rpg) ? 'points-invested' as const : 'no-rank' as const,
          rankGap:{rankNeeded:need,freeNow:points,futurePoints:remainingSp(rpg),freeTrainingRanks:Math.max(0,canAdd)}};
      goals.push({kind:'technique',technique,tier,needRank:next,haveRank:rank,...route});
    } else if (rpg.sets > 0) {
      goals.push({ kind: 'learn', technique,
        ...(access(rpg, technique) ? {route:'talents' as const} : canAdd > 0 ? elementRoute(1)
          : free ? {route:'talents' as const} : pointsInvested(rpg) ? {blocked:'points-invested' as const} : {blocked:'no-rank' as const}) });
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
