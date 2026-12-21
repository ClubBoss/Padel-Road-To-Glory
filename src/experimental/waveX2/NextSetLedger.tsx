import type { MatchPlan } from '../../core/match/rallyTrace';
import type { PrimaryAxisId } from '../../core/types';
import { permanentRank, type RpgState } from '../../lib/legacies/progression';
import { archiveBonus } from '../bplus/archive';
import type { DeltaState } from '../w19/deltaEngine';
import { effortProgress, type EffortCurve } from '../v10c/development';
import { PLAN_LABELS } from './LivingPlans';
import type { T } from './waveX2Model';

const AXES: readonly PrimaryAxisId[] = ['power', 'agility', 'control'];
const AXIS: Record<PrimaryAxisId, [string, string]> = { power: ['Power', 'Сила'], agility: ['Agility', 'Ловкость'], control: ['Control', 'Контроль'] };
const fmt = (n: number) => (Math.round(n * 100) / 100).toFixed(2).replace(/\.?0+$/, '');

export type NextSetLedgerRows = Readonly<{
  oneSet: { plan: MatchPlan; side?: 'left' | 'right' };
  base: Record<PrimaryAxisId, number>;
  kit: Record<PrimaryAxisId, number>;
  ranks: { power: number; agility: number; control: number; endurance: number } | undefined;
  training?: { kind: 'home' | 'coach'; axis: PrimaryAxisId; remainingMs: number; paused: boolean; adds: number; effort: number; goal: number };
}>;

/** Read-only: what the next ordinary Live set will freeze, grouped by how long each part lasts. */
export function nextSetLedger(state: DeltaState, rpg: RpgState | undefined, plan: MatchPlan, side?: 'left' | 'right',
  curve?: EffortCurve): NextSetLedgerRows {
  const program = state.development?.home ?? state.development?.coach;
  const kind = state.development?.home ? 'home' : 'coach';
  return {
    oneSet: { plan, ...(side ? { side } : {}) },
    base: { ...state.athlete.axes },
    kit: archiveBonus(state.archive?.equipped ?? {}),
    ranks: rpg ? { power: permanentRank(rpg, 'power'), agility: permanentRank(rpg, 'agility'), control: permanentRank(rpg, 'control'),
      endurance: permanentRank(rpg, 'endurance') } : undefined,
    ...(program ? { training: { kind, axis: program.axis as PrimaryAxisId, remainingMs: program.remainingMs, paused: Boolean(program.paused),
      adds: program.effort, ...effortProgress(state, program.axis as PrimaryAxisId, curve) } } : {}),
  };
}

export function NextSetLedger({ rows, ru, t }: { rows: NextSetLedgerRows; ru: boolean; t: T }) {
  const l = (pair: [string, string]) => t(pair[0], pair[1]);
  const side = rows.oneSet.side === 'left' ? t('receive left', 'приём слева') : rows.oneSet.side === 'right' ? t('receive right', 'приём справа')
    : t('default side', 'обычная сторона');
  const kit = AXES.filter(axis => rows.kit[axis] > 0).map(axis => `${l(AXIS[axis])} +${fmt(rows.kit[axis])}`).join(' · ');
  const base = AXES.map(axis => `${l(AXIS[axis])} ${fmt(rows.base[axis])}`).join(' · ');
  const r = rows.ranks;
  const seconds = rows.training ? Math.ceil(rows.training.remainingMs / 1000) : 0;
  return <section className="x2-inset" data-testid="next-set-ledger" aria-label={t('What this set uses', 'Что войдёт в этот сет')}>
    <p className="x2-eyebrow">{t('What this Live set uses', 'Что войдёт в этот сет')}</p>
    <ul className="x2-small x2-num">
      <li data-testid="next-set-one">{t('Only this set: ', 'Только этот сет: ')}{PLAN_LABELS[ru ? 'ru' : 'en'][rows.oneSet.plan]} · {side}</li>
      <li data-testid="next-set-kit">{t('Base bonuses from worn gear: ', 'Базовые бонусы надетой экипировки: ')}
        {kit || t('no bonuses', 'без бонусов')}. {t('Active racket tuning is shown separately.', 'Действующая настройка ракетки показана отдельно.')}</li>
      <li data-testid="next-set-base">{t('Base attributes, permanent: ', 'Базовые характеристики, навсегда: ')}{base}</li>
      {r && <li data-testid="next-set-ranks">{t('Development ranks, permanent: ', 'Ранги развития, навсегда: ')}
        {t(`Power ${r.power} · Agility ${r.agility} · Control ${r.control} · Endurance ${r.endurance}`,
          `Сила ${r.power} · Ловкость ${r.agility} · Контроль ${r.control} · Выносливость ${r.endurance}`)}</li>}
      <li data-testid="next-set-training">{rows.training
        ? t(`${rows.training.kind === 'coach' ? 'Coach session' : 'Home drill'} for ${l(AXIS[rows.training.axis])}: ${rows.training.paused ? 'paused' : `${seconds}s left`}, then +${rows.training.adds} effort (now ${rows.training.effort}/${rows.training.goal}). The base point rises only when effort reaches the goal. Training pauses during a set, so only a rise before you start counts here.`,
          `${rows.training.kind === 'coach' ? 'Занятие с тренером' : 'Домашняя тренировка'}: ${l(AXIS[rows.training.axis])}, ${rows.training.paused ? 'на паузе' : `осталось ${seconds} с`}, затем +${rows.training.adds} усилия (сейчас ${rows.training.effort}/${rows.training.goal}). Базовое очко растёт, только когда усилие достигнет цели. Во время сета тренировка стоит на паузе, поэтому здесь учтётся только рост до начала.`)
        : t('No training running. A free Home drill adds effort toward the next permanent base point.',
          'Тренировка не идёт. Бесплатная домашняя тренировка добавляет усилие к следующему постоянному базовому очку.')}</li>
    </ul>
  </section>;
}
