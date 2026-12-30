import type { PrimaryAxisId } from '../../core/types';
import { permanentRank, type RpgState } from '../../lib/legacies/progression';
import { formOf, ordinaryAthlete } from '../careerWorld/courtNumbers';
import { courtValue } from '../careerWorld/CourtEffect';
import { lessonNeeds } from '../careerWorld/coach';
import { lessonById } from '../careerWorld/lessons';
import type { WorldBlock } from '../careerWorld/model';
import { clubMentor } from '../livingWorld7/boardModel';
import { AXES, COACH_RECHARGE_MS, creditEffort, effortProgress, homeCredit, startCoach, type EffortCurve } from '../v10c/development';
import type { DeltaState } from '../w19/deltaEngine';
import type { DrillReceipt } from './drillProgress';
import { earthTrainingGoal } from './earthTrainingProgress';
import { pausedFocusCoachQuote } from './pausedFocusCoach';
import { trainingRankRoutes } from './trainingRankRoutes';

/** Read-only projections for the training screens. Every number comes from the functions that credit the real session. */
export type TrainingKind = 'coach' | 'home' | 'focus';
export type TrainingOption = Readonly<{ kind: TrainingKind; effort: number; /** Rank shown on the attribute tile: base plus development. */ from: number; to: number; left: number; goal: number; off?: string; lesson?: string }>;

/** The mentor of the club the player is in now gives the short coach session. */
export const clubCoach = (state: DeltaState) => clubMentor(Math.min(3, state.cleared), false)!.face;

/** The active mentor lesson that still waits for a home drill of one attribute. A coach session does not count for it. */
export function lessonDrill(state: DeltaState, world: WorldBlock | undefined): { axis: PrimaryAxisId; mentor: string } | undefined {
  const lesson = world?.active && lessonById(world.active.id);
  if (!world || !lesson) return;
  const fix = lessonNeeds(lesson.id, state, world).find(n => n.id === 'drill' && !n.ok)?.fix;
  return fix?.do === 'drill' ? { axis: fix.axis, mentor: clubMentor(lesson.mentor, false)!.face.name } : undefined;
}

/** Open training on what is already under way: the lesson's drill, then the attribute closest to its next rank. */
export function trainingAxis(state: DeltaState, curve: EffortCurve | undefined, world?: WorldBlock): PrimaryAxisId | undefined {
  const lesson = lessonDrill(state, world);
  if (lesson) return lesson.axis;
  if (!state.development) return;
  const part = (axis: PrimaryAxisId) => { const { effort, goal } = effortProgress(state, axis, curve); return goal ? effort / goal : 0; };
  const best = AXES.filter(a => state.athlete.axes[a] < 30).sort((a, b) => part(b) - part(a))[0];
  return best && part(best) > 0 ? best : undefined;
}

export function trainingOptions(state: DeltaState, axis: PrimaryAxisId, curve: EffortCurve | undefined, developed: number, world?: WorldBlock, pausedCoach = false): { options: TrainingOption[]; best: TrainingKind } {
  const paused = pausedCoach ? pausedFocusCoachQuote(state, axis) : undefined;
  const session = paused ?? startCoach(state, axis).development?.coach;
  const lesson = lessonDrill(state, world), counts = lesson?.axis === axis ? lesson.mentor : undefined;
  const base = state.athlete.axes[axis];
  const option = (kind: TrainingKind, effort: number, more?: Pick<TrainingOption, 'off' | 'lesson'>): TrainingOption => {
    const after = creditEffort(state, axis, effort, curve), next = effortProgress(after, axis, curve);
    return { kind, effort, from: base + developed, to: after.athlete.axes[axis] + developed, left: next.effort, goal: next.goal, ...more };
  };
  const wait = Math.max(1, Math.ceil((COACH_RECHARGE_MS - (state.development?.rechargeMs ?? 0)) / 60000));
  const coachEffort = session ? session.effort + Math.max(0, Math.floor(curve?.bonus(session, 'coach') ?? 0)) : 0;
  const coach = option('coach', coachEffort, session ? undefined : { off: `Back in ${wait} min` });
  if (paused) return { options: [coach], best: 'coach' };
  const more = counts ? { lesson: counts } : undefined;
  return {
    options: [coach, option('home', homeCredit(state, axis, false, curve), more), option('focus', homeCredit(state, axis, true, curve), more)],
    best: session && !counts && curve && trainingRankRoutes(state, axis, curve, true)?.oneVisit ? 'coach' : 'home',
  };
}

const COURT = { power: ['shot', 'Drive', 'm/s'], agility: ['run', 'Movement', 'm/s'], control: ['spread', 'Accuracy', 'cm'] } as const;
/** The same court reference as Gear and Matchday, `from` and `to` ranks away from today. Undefined when nothing on court moves. */
export function courtChange(state: DeltaState, rpg: RpgState | undefined, axis: PrimaryAxisId, from: number, to: number): string | undefined {
  const me = ordinaryAthlete(state, rpg), [row, name, unit] = COURT[axis];
  const a = formOf(me, { [axis]: from })[row], b = formOf(me, { [axis]: to })[row];
  return Math.abs(a - b) > 1e-9 ? `${name} ${courtValue(row, a, false, b)} → ${courtValue(row, b, false, a)} ${unit}` : undefined;
}

export type DrillResult = Readonly<{ rank: number; effort: number; goal: number; court?: string }>;
/** Where the attribute stands after the credited session. */
export function drillResult(state: DeltaState, rpg: RpgState | undefined, curve: EffortCurve | undefined, receipt: DrillReceipt): DrillResult | undefined {
  const axis = receipt.axis;
  if (axis === 'endurance') return rpg && { rank: permanentRank(rpg, axis), effort: rpg.effort.endurance, goal: earthTrainingGoal(rpg.effort.endurance) ?? 0 };
  if (!state.development) return;
  const court = receipt.gain > 0 ? courtChange(state, rpg, axis, -receipt.gain, 0) : undefined;
  return { rank: state.athlete.axes[axis] + (rpg ? permanentRank(rpg, axis) : 0), ...effortProgress(state, axis, curve), ...(court ? { court } : {}) };
}
