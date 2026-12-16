import type { DrillReceipt } from './drillProgress';
import { AXIS, type T } from './waveX2Model';

export type TrainingMatchTarget = { rival: string; mode?: 'live' | 'quick'; open: (keyboard: boolean) => void };

/** Present the committed drill credit. This is navigation to setup, not a match action. */
export function TrainingMatchHandoff({ receipt, target, t, ru }: {
  receipt: DrillReceipt;
  target: TrainingMatchTarget;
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
          : target.mode === 'quick'
          ? t(`${effect} · New base rank saved.`, `${effect} · Новый базовый ранг сохранён.`)
          : t(`${effect} · New base rank carries into Live.`, `${effect} · Новый базовый ранг действует в Live.`)
          : t('Effort saved. No rank change yet.', 'Усилия сохранены. Ранг пока не вырос.')}
      </p>
      <div className="x2-row">
        <small>{t(`Next: ${target.rival}`, `Далее: ${target.rival}`)}</small>
        <button type="button" className="x2-btn is-small" style={{ minHeight: 44 }}
          data-testid="training-match-setup" onClick={event => target.open(event.detail === 0)}>
          {target.mode === 'quick' ? t('Quick set setup', 'Подготовка к быстрому сету') : t('Match setup', 'Подготовка к матчу')}
        </button>
      </div>
    </section>
  );
}
