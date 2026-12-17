import type { CupEntryBlock } from './legaciesCup';
import { cupEntryUnavailableCopy } from './cupReceiptCopy';
import type { T } from '../waveX2/waveX2Model';

/** Explanation only: no new qualification, cancellation, or Cup action. */
export function CupEntryBlocked({ reason, t }: { reason?: CupEntryBlock; t: T }) {
  if (!reason || reason === 'club-road') return null;
  const {detail} = cupEntryUnavailableCopy(t, reason);
  return <section className="x2-card" aria-label={t('Legacies Cup exhibition', 'Выставочный Кубок наследия')} data-testid="convergence-cup-blocked">
    <strong>{t('Legacies Cup · Entry unavailable', 'Кубок наследия · Допуск недоступен')}</strong>
    <p className="x2-small">{detail}</p>
  </section>;
}
