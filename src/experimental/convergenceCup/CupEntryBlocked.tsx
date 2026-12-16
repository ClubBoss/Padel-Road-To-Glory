import type { CupEntryBlock } from './legaciesCup';
import type { T } from '../waveX2/waveX2Model';

/** Explanation only: no new qualification, cancellation, or Cup action. */
export function CupEntryBlocked({ reason, t }: { reason?: CupEntryBlock; t: T }) {
  if (!reason || reason === 'club-road') return null;
  const detail = {
    'career-set': t('Resolve your saved career set before entering.', 'Сначала завершите сохранённый сет карьеры.'),
    'career-result': t('Recover your saved career result before entering.', 'Сначала восстановите сохранённый результат карьеры.'),
    'arena-tour': t('Finish the active Arena tour before entering.', 'Сначала завершите текущий тур Арены.'),
    unverified: t('This career’s Cup entry could not be verified.', 'Не удалось подтвердить допуск этой карьеры к кубку.'),
  }[reason];
  return <section className="x2-card" aria-label={t('Legacies Cup exhibition', 'Выставочный Кубок наследия')} data-testid="convergence-cup-blocked">
    <strong>{t('Legacies Cup · Entry unavailable', 'Кубок наследия · Допуск недоступен')}</strong>
    <p className="x2-small">{detail}</p>
  </section>;
}
