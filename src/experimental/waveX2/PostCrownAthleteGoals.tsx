import { Dumbbell, Lock, Sparkles } from 'lucide-react';
import type { PrimaryAxisId } from '../../core/types';
import type { TechniqueId, ElementTrainingAxis } from '../../lib/legacies/progression';
import type { AthleteGoal } from './athleteHorizon';
import { tierReach } from './techniqueMastery';
import type { T } from './waveX2Model';
import type { ObjectiveCandidate } from '../livingWorld7/nextObjective';

const AXIS: Record<PrimaryAxisId, [string, string]> = {
  power: ['Power', 'Сила'], agility: ['Agility', 'Ловкость'], control: ['Control', 'Контроль'],
};
const NAME: Record<TechniqueId, [string, string]> = {
  angle: ['Soft Angle', 'Мягкий угол'], rush: ['Net Rush', 'Атака у сетки'],
};
const ELEMENT: Record<TechniqueId, [string, string]> = {
  angle: ['Water rank', 'ранг Воды'], rush: ['Air rank', 'ранг Воздуха'],
};
const ELEMENT_NAME: Record<TechniqueId, [string, string]> = {
  angle: ['Water', 'Воды'], rush: ['Air', 'Воздуха'],
};
const TECHNIQUE_AXIS: Record<TechniqueId, PrimaryAxisId> = { angle: 'control', rush: 'agility' };

export type AthleteGoalRoutes = Readonly<{
  element?: (axis:ElementTrainingAxis, keyboard:boolean) => void;
  talents?: (keyboard: boolean) => void;
  train?: (axis: PrimaryAxisId | 'endurance', keyboard: boolean) => void;
}>;

type GoalView = { id: string; title: string; detail: string; action: string; run?: (keyboard: boolean) => void;
  blocked?: 'points-invested' | 'no-rank' | 'rank-unreachable' };

function athleteGoalView(goal: AthleteGoal, routes: AthleteGoalRoutes, t: T): GoalView {
  const l = (pair: readonly [string, string]) => t(pair[0], pair[1]);
  const id = goal.kind === 'base' ? `base:${goal.axis}` : goal.kind === 'endurance' ? 'endurance' : `${goal.kind}:${goal.technique}`;
  const blocked = 'blocked' in goal ? goal.blocked : undefined;
  let title: string, detail: string, action: string, run: ((keyboard: boolean) => void) | undefined;
  if (goal.kind === 'technique') {
    const element = l(ELEMENT[goal.technique]);
    title = t(`${l(NAME[goal.technique])} mastery ${goal.tier + 1}/3`, `Мастерство «${l(NAME[goal.technique])}» ${goal.tier + 1}/3`);
    detail = t(`${element} ${goal.haveRank} → ${goal.needRank}: ${tierReach(goal.technique, (goal.tier + 1) as 2 | 3, t)}`,
      `${element} ${goal.haveRank} → ${goal.needRank}: ${tierReach(goal.technique, (goal.tier + 1) as 2 | 3, t)}`);
    action = t('Review techniques', 'К приёмам');
    run = routes.talents;
  } else if (goal.kind === 'learn') {
    title = t(`Learn ${l(NAME[goal.technique])}`, `Изучить приём: ${l(NAME[goal.technique])}`);
    detail = blocked ? '' : t('Free to learn once its rank is reached. Equipping uses one development point.',
        'Изучение бесплатное после нужного ранга. Оснащение занимает одно очко развития.');
    action = t('Review techniques', 'К приёмам');
    run = routes.talents;
  } else if (goal.kind === 'endurance') {
    title = t(`Endurance rank ${goal.rank + 1}`, `Ранг Выносливости ${goal.rank + 1}`);
    detail = t(`${goal.effort}/${goal.goal} effort from Earth sessions · about ${goal.sessions} more`,
      `${goal.effort}/${goal.goal} усилия от занятий Земли · ещё примерно ${goal.sessions}`);
    action = t('Open Endurance training', 'К тренировке Выносливости');
    run = routes.train && (keyboard => routes.train?.('endurance', keyboard));
  } else {
    title = t(`Base ${l(AXIS[goal.axis])} ${goal.rank} → ${goal.rank + 1}`, `База: ${l(AXIS[goal.axis])} ${goal.rank} → ${goal.rank + 1}`);
    detail = goal.drills ? t(`About ${goal.drills} free Home drills at the current yield`, `Бесплатных домашних тренировок: около ${goal.drills} при текущем приросте`)
      : t('Free Home drills and optional Coach sessions', 'Бесплатные домашние тренировки и тренер по желанию');
    action = t(`Review ${l(AXIS[goal.axis])} drills`, `Тренировки: ${l(AXIS[goal.axis])}`);
    run = routes.train && (keyboard => routes.train?.(goal.axis, keyboard));
  }
  if ((goal.kind==='technique' || goal.kind==='learn') && goal.route==='element' && goal.elementAxis) {
    const axis=goal.elementAxis, count=goal.elementSessions;
    if (count) detail += ' · ' + t(count===1 ? '1 free session' : `${count} free sessions`,
      count===1 ? '1 бесплатное занятие' : `Бесплатных занятий: ${count}`);
    action=t(`Review free ${l(ELEMENT_NAME[goal.technique])} training`, `К бесплатной тренировке ${l(ELEMENT_NAME[goal.technique])}`);
    run=routes.element && (keyboard=>routes.element?.(axis,keyboard));
  }
  if (goal.kind==='technique' && blocked && goal.rankGap) {
    const {rankNeeded,freeNow,futurePoints,freeTrainingRanks}=goal.rankGap;
    const count=(n:number)=>String(n);
    const need=t(`Ranks still needed: ${count(rankNeeded)}. Development points free now: ${count(freeNow)}.`,
      `Ещё нужно рангов: ${count(rankNeeded)}. Свободных очков развития: ${count(freeNow)}.`);
    const possible=Math.max(0,freeNow)+futurePoints+freeTrainingRanks;
    const next=possible<rankNeeded ? t('This build cannot reach that tier with its remaining development now.',
      'Оставшегося развития этой сборки недостаточно для этой ступени.')
      : futurePoints>0 ? t('More career development is needed. No need to spend a point now.',
        'Сначала нужно дальнейшее развитие в карьере. Сейчас тратить очко не нужно.')
      : t(`Training ranks still available: ${count(freeTrainingRanks)}. Neither route alone reaches this tier.`,
        `Доступно рангов от тренировок: ${count(freeTrainingRanks)}. По отдельности этих путей недостаточно.`);
    detail += ' · '+need+' '+next;
  } else if (blocked === 'rank-unreachable') {
    detail += ' · ' + t('Neither available route reaches this tier on its own.', 'Ни один доступный путь сам по себе не даёт эту ступень.');
  } else if (blocked === 'points-invested') {
    const axis = goal.kind === 'technique' || goal.kind === 'learn' ? l(AXIS[TECHNIQUE_AXIS[goal.technique]]) : '';
    detail = [detail, t(`Needs a development point in ${axis}; all 8 are already invested in this build.`,
      `Нужно очко развития в характеристике «${axis}»; все 8 очков этой сборки уже вложены.`)].filter(Boolean).join(' · ');
  } else if (blocked === 'no-rank') {
    const axis = goal.kind === 'learn' || goal.kind === 'technique' ? l(AXIS[TECHNIQUE_AXIS[goal.technique]]) : '';
    detail = t(`Your next development point from career sets can open it through ${axis}.`,
      `Следующее очко развития из сетов карьеры может открыть его через характеристику «${axis}».`);
  }
  return { id, title, detail, action, run, blocked };
}

/** The first athlete goal the player can act on now, for the single After the Crown suggestion. */
export function athleteObjective(goals: readonly AthleteGoal[], routes: AthleteGoalRoutes, t: T, disabled = false): ObjectiveCandidate | undefined {
  if (disabled) return undefined;
  const view = goals.map(goal => athleteGoalView(goal, routes, t)).find(v => !v.blocked && v.run);
  return view && { id: 'athlete:' + view.id, kind: 'athlete', title: view.title, detail: view.detail, label: view.action, act: view.run };
}

/** Athlete rows for the existing "After the Crown" list. Presentation of `athleteHorizon` only. */
export function PostCrownAthleteGoals({ goals, routes, t, disabled = false }: {
  goals: readonly AthleteGoal[]; routes: AthleteGoalRoutes; t: T; disabled?: boolean;
}) {
  if (!goals.length) return null;
  return <>{goals.map(goal => {
    const { id, title, detail, action, run, blocked } = athleteGoalView(goal, routes, t);
    const canAct = !disabled && !blocked && run;
    return <li key={id} data-kind="athlete" data-goal={goal.kind} data-blocked={blocked} data-testid="lw-after-athlete">
      <span className="lw-after-icon" aria-hidden="true">
        {blocked ? <Lock size={15} /> : goal.kind === 'technique' || goal.kind === 'learn' ? <Sparkles size={15} /> : <Dumbbell size={15} />}
      </span>
      <span className="lw-after-copy">
        <strong>{title}</strong>
        <small className="x2-num">{detail}</small>
        {canAct && <button type="button" className="x2-btn is-small is-quiet lw-after-btn" style={{ minHeight: 44 }}
          data-testid={`lw-after-athlete-${id.replace(':', '-')}`} onClick={event => run!(event.detail === 0)}>{action}</button>}
      </span>
    </li>;
  })}</>;
}
