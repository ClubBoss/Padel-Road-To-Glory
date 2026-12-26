import { parkedCoachReceiptVisible, type DrillReceipt } from './drillProgress';
import type { DeltaState } from '../w19/deltaEngine';
import { AXIS, type T } from './waveX2Model';

export type TrainingMatchTarget = { rival: string; mode?: 'live' | 'quick'; /** The player picked this rival; it is not just the next one. */ chosen?: boolean; open: (keyboard: boolean) => void };

/** Present the committed drill credit. This is navigation to setup, not a match action. */
export type DrillContinuation = { remaining: number; open: (keyboard: boolean) => void };

export function TrainingMatchHandoff({ receipt, target, continuation, t, ru }: {
  receipt: DrillReceipt;
  target?: TrainingMatchTarget;
  continuation?: DrillContinuation;
  t: T;
  ru: boolean;
}) {
  const name = receipt.axis === 'endurance' ? t('Endurance', 'Выносливость') : AXIS[ru ? 'ru' : 'en'][receipt.axis];
  const effect = {
    power: t('Shot pace', 'Скорость удара'),
    agility: t('Court coverage', 'Движение по корту'),
    control: t('Shot placement', 'Точность удара'),
    endurance: undefined,
  }[receipt.axis];
  return (
    <section className="x2-card" data-testid="training-match-handoff" aria-label={t('After training', 'После тренировки')}>
      <p className="x2-small" role="status" data-testid="wx-training-receipt">
        {t(`Training complete · ${name}: +${receipt.effort} effort`, `Занятие завершено · ${name}: +${receipt.effort} усилий`)}
        {receipt.gain > 0 && t(` · rank +${receipt.gain}`, ` · ранг +${receipt.gain}`)}
      </p>
      <p className="x2-small">
        {receipt.gain > 0 ? receipt.axis === 'endurance'
          ? t('New permanent Endurance rank saved.', 'Новый постоянный ранг выносливости сохранён.')
          : target && target.mode !== 'quick'
          ? t(`${effect} · New base rank carries into Live.`, `${effect} · Новый базовый ранг действует в Live.`)
          : t(`${effect} · New base rank saved.`, `${effect} · Новый базовый ранг сохранён.`)
          : t('Effort saved. No rank change yet.', 'Усилия сохранены. Ранг пока не вырос.')}
      </p>
      {target && <div className="x2-row">
        <small>{t(`Next: ${target.rival}`, `Далее: ${target.rival}`)}</small>
        <button type="button" className="x2-btn is-small" style={{ minHeight: 44 }}
          data-testid="training-match-setup" onClick={event => target.open(event.detail === 0)}>
          {target.mode === 'quick' ? t('Quick set setup', 'Подготовка к быстрому сету') : t('Match setup', 'Подготовка к матчу')}
        </button>
      </div>}
      {continuation && <div className="x2-row" data-testid="training-drill-continuation">
        <small>{t(`${continuation.remaining} effort to next base rank`, `До следующего базового ранга: ${continuation.remaining} усилий`)}</small>
        <button type="button" className="x2-btn is-small is-quiet" style={{minHeight:44}}
          data-testid="training-review-axis" onClick={event => continuation.open(event.detail === 0)}>
          {t(`Review ${name} drills`, `К тренировкам: ${name}`)}
        </button>
      </div>}
    </section>
  );
}

export function ParkedCoachReceipt({state,receipt,t,ru}: {state:DeltaState;receipt?:DrillReceipt;t:T;ru:boolean}) {
  if (!receipt || receipt.axis==='endurance' || !parkedCoachReceiptVisible(state,receipt)) return null;
  const axis=AXIS[ru ? 'ru' : 'en'][receipt.axis];
  return <p className="x2-small" role="status" data-testid="wx-parked-coach-receipt">
    {t(`Coach complete · ${axis}: +${receipt.effort} effort`, `Тренер: занятие завершено · ${axis}: +${receipt.effort} усилий`)}
    {receipt.gain > 0 && t(` · rank +${receipt.gain}`, ` · ранг +${receipt.gain}`)}
  </p>;
}
