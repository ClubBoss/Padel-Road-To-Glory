import { Coins, History, Play, X } from 'lucide-react';
import { formatCashCents } from '../../core/economy/ledger';
import type { HorizonGoal } from './careerHorizonPlan';
import { awayLabel, type ReturnLine } from './returnSummary';
import type { T } from './waveX2Model';

/**
 * "While you were away" for the dedicated Unified career. It reports saved changes since the player last
 * looked, offers the existing Collect action and one route to the next goal. It never collects, trains or
 * starts a match by itself.
 */
export function ReturnSummaryCard({ awayMs, lines, collectable, onCollect, next, onNext, onClose, t, ru, disabled = false }: {
  awayMs: number; lines: readonly ReturnLine[]; collectable: number; onCollect?: () => void;
  next?: HorizonGoal; onNext?: (keyboard: boolean) => void; onClose: () => void; t: T; ru: boolean; disabled?: boolean;
}) {
  const [en, rus] = awayLabel(awayMs);
  return <section className="x2-card" data-testid="return-summary" aria-label={t('While you were away', 'Пока вас не было')}
    style={{ display: 'grid', gap: 8 }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
      <p className="x2-eyebrow" style={{ display: 'flex', alignItems: 'center', gap: 6, margin: 0 }}>
        <History size={14} aria-hidden="true" />{t(`Welcome back · away ${en}`, `С возвращением · вас не было ${rus}`)}
      </p>
      <button type="button" className="x2-btn is-small is-quiet" style={{ minHeight: 44, minWidth: 44 }} data-testid="return-summary-close"
        aria-label={t('Close summary', 'Закрыть сводку')} onClick={onClose}><X size={16} aria-hidden="true" /></button>
    </div>
    {lines.length > 0 && <p className="x2-small" style={{ margin: 0 }}>{t('Since your last session', 'С прошлой сессии')}</p>}
    {lines.length > 0 && <ul className="x2-small" style={{ margin: 0, paddingLeft: 18, display: 'grid', gap: 2 }}>
      {lines.slice(0, 5).map(line => <li key={line.id} data-testid={`return-line-${line.id}`}>{ru ? line.ru : line.en}</li>)}
    </ul>}
    {collectable >= 100 && onCollect && <button type="button" className="x2-btn is-small is-gold" style={{ minHeight: 44, justifySelf: 'start' }}
      data-testid="return-summary-collect" disabled={disabled} onClick={onCollect}>
      <Coins size={14} aria-hidden="true" /> {t(`Collect ${formatCashCents(collectable)} of passive income`, `Собрать ${formatCashCents(collectable)} пассивного дохода`)}
    </button>}
    {next && <p className="x2-small" style={{ margin: 0 }} data-testid="return-summary-next">
      {t('Next goal', 'Следующая цель')}: <b>{ru ? next.title[1] : next.title[0]}</b>
      {next.brings && <> · {ru ? next.brings[1] : next.brings[0]}</>}
    </p>}
    {next && onNext && <button type="button" className="x2-btn is-small" style={{ minHeight: 44, justifySelf: "start" }} data-testid="return-summary-go"
      disabled={disabled} onClick={event => onNext(event.detail === 0)}>
      <Play size={16} aria-hidden="true" /> {next.route === 'match' || next.choice ? t('To Matchday', 'К матчу') : t('Open', 'Открыть')}
    </button>}
  </section>;
}
