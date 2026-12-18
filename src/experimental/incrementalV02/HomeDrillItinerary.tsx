import type { PreparationTarget } from '../waveX2/rematchPreparation';
import { useRef, useState } from 'react';
import type { PrimaryAxisId } from '../../core/types';
import { AXES, DEVELOPMENT_CAP } from '../v10c/development';
import type { DeltaState } from '../w19/deltaEngine';
import { persistDrillPlan, phaseOf, readDrillPlan, type DrillPlan } from './twoDrillPlan';

export type DrillPlanTarget = {
  namespace: string; key: string; rival: string; setup: PreparationTarget;
  start: (plan: DrillPlan, leg: 0 | 1) => Promise<boolean>;
};
type Translate = (en: string, ru: string) => string;

export function TwoDrillPlan({ target, state, disabled, t }: {
  target: DrillPlanTarget; state: DeltaState; disabled: boolean; t: Translate;
}) {
  const [saved, save] = useState(() => readDrillPlan(target.namespace));
  const [first, chooseFirst] = useState<PrimaryAxisId>('power');
  const [second, chooseSecond] = useState<PrimaryAxisId>('control');
  const [notice, setNotice] = useState('');
  const inFlight = useRef(false);
  const names = { power: t('Power', 'Сила'), control: t('Control', 'Контроль'), agility: t('Agility', 'Ловкость') };
  const plan = saved?.target === target.key ? saved : undefined;
  const phase = plan ? phaseOf(plan, state) : 'invalid';
  const available = (axis: PrimaryAxisId) => state.athlete.axes[axis] < DEVELOPMENT_CAP;
  const idle = !disabled && !state.training && !state.development?.home && !state.development?.coach;
  const leg: 0 | 1 = phase === 'second' ? 1 : 0;
  const unverified = plan && ((plan.attempted === 0 && phase === 'first') || (plan.attempted === 1 && phase === 'second') ||
    (plan.attempted === 1 && phase === 'first'));
  const active = phase === 'first-active' || phase === 'second-active';
  const newPlan = phase === 'invalid' || phase === 'done';
  const options = (testId: string, title: string, selected: PrimaryAxisId, choose: (axis: PrimaryAxisId) => void) =>
    <label>{title}<select className="x2-btn" style={{ minHeight: 44 }} data-testid={testId} value={selected} disabled={!idle}
      onChange={e => choose(e.target.value as PrimaryAxisId)}>
      {AXES.map(axis => <option key={axis} value={axis} disabled={!available(axis)}>{names[axis]}</option>)}
    </select></label>;
  const start = async () => {
    if (!idle || inFlight.current || unverified || active || (!plan && !newPlan)) return;
    inFlight.current = true;
    setNotice(t('Starting…', 'Запуск…'));
    try {
      const chosen = newPlan ? {
        id: crypto.randomUUID(), career: state.athlete.createdAtMs, seq: state.matchSeq, axes: [first, second] as const, target: target.key, setup: target.setup,
      } : plan;
      if (!chosen || !available(chosen.axes[leg]) || (newPlan && (first === second || !available(second)))) {
        setNotice('');
        return;
      }
      const pending = { ...chosen, attempted: leg };
      if (!persistDrillPlan(target.namespace, pending, saved)) {
        setNotice(t('Plan could not be saved in this tab.', 'В этой вкладке не удалось сохранить план.'));
        return;
      }
      save(pending);
      setNotice(await target.start(pending, leg) ? '' : t('Drill did not start.', 'Тренировка не началась.'));
    } catch {
      setNotice(t('Drill did not start.', 'Тренировка не началась.'));
    } finally {
      inFlight.current = false;
    }
  };
  return <details data-testid="inc2-two-drills" className="inc2" open={plan ? true : undefined}>
    <summary className="x2-btn" style={{ minHeight: 44 }}>{t('Two-drill plan', 'План из двух тренировок')}</summary>
    <p>{t(`Two free 60-second drills before ${target.rival}. Start each yourself.`,
      `Две бесплатные тренировки по 60 секунд перед матчем с ${target.rival}. Запускайте каждую отдельно.`)}</p>
    {phase === 'done' && <p role="status">{t('Both drills complete.', 'Обе тренировки завершены.')}</p>}
    {newPlan ? <div>
      {options('inc2-two-drills-first', t('First', 'Первая'), first, chooseFirst)}
      {options('inc2-two-drills-second', t('Second', 'Вторая'), second, chooseSecond)}
    </div> : plan && <p>{names[plan.axes[0]]} → {names[plan.axes[1]]}{phase === 'second' &&
      t(' · First drill complete', ' · Первая тренировка завершена')}</p>}
    {unverified ? <p role="status">{t('Completion not confirmed. Clear this plan or keep your match setup.',
      'Завершение не подтверждено. Удалите план или сохраните подготовку к матчу.')}</p> : active ? <p>{t('Drill in progress. Use the usual training controls to pause or stop.', 'Тренировка идёт. Пауза и остановка доступны в обычном меню.')}</p> :
      <button type="button" className="x2-btn" style={{ minHeight: 44 }} data-testid="inc2-two-drills-start" onClick={() => void start()}
        disabled={!idle || inFlight.current || (newPlan ? first === second || !available(first) || !available(second) : !plan || !available(plan.axes[leg]))}>
        {leg === 0 ? t('Start first drill', 'Начать первую тренировку') : t('Start second drill', 'Начать вторую тренировку')}
      </button>}
    {plan && <button type="button" className="x2-btn" style={{ minHeight: 44 }} data-testid="inc2-two-drills-clear" disabled={inFlight.current}
      onClick={() => { if (persistDrillPlan(target.namespace, undefined, saved)) {save(undefined); setNotice('');} }}>
      {t('Clear plan', 'Удалить план')}
    </button>}
    {notice && <small role="status">{notice}</small>}
  </details>;
}
