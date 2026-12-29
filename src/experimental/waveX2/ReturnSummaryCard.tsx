import { ChevronRight, Coins, Dumbbell, History, Play, RotateCcw, Users, X, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { formatCashCents } from '../../core/economy/ledger';
import '../careerWorld/careerWorld.css';
import type { HorizonGoal } from './careerHorizonPlan';
import { awayLabel, type ReturnLine } from './returnSummary';
import type { T } from './waveX2Model';

const TILE: Readonly<Record<string, readonly [LucideIcon, string, string]>> = { income: [Coins, 'income', 'доход'], drills: [Dumbbell, 'drills', 'тренировки'], fans: [Users, 'fans', 'фанаты'] };
/**
 * "While you were away" for the dedicated Unified career. It reports saved changes since the player last
 * looked, offers the existing Collect action and one route to the next goal. It never collects, trains or
 * starts a match by itself.
 */
export function ReturnSummaryCard({ awayMs, lines, collectable, onCollect, next, onNext, onPlay, onRepeat, onClose, t, ru, disabled = false, word, compact = false }: {
  /** Early World: Home itself already owns collect and the one Play button. */ compact?: boolean;
  /** Career World: the partner's first words after hours away. They lead back to the court, so the other goal steps aside. */ word?: ReactNode;
  awayMs: number; lines: readonly ReturnLine[]; collectable: number; onCollect?: () => void;
  next?: HorizonGoal; onNext?: (keyboard: boolean) => void; onPlay?: (keyboard: boolean) => void; onRepeat?: { label: string; run: () => void }; onClose: () => void; t: T; ru: boolean; disabled?: boolean;
}) {
  const [en, rus] = awayLabel(awayMs);
  if (compact) {
    // Prefer a saved sporting or developing achievement. Never imply a new
    // title after a loss; the original earned/session facts are the authority.
    const achievement = ['titles', 'medals', 'home', 'rank', 'training', 'points', 'level', 'partner', 'axis-power', 'axis-agility', 'axis-control', 'drills', 'sets', 'income', 'progress']
      .map(id => lines.find(line => line.id === id)).find(Boolean);
    if (!achievement) return null;
    const bankReady = collectable >= 100 && Boolean(onCollect);
    const nextAction = next && onNext && next.route !== 'match' ? next : undefined;
    const otherFacts = lines.filter(line => line !== achievement && line.id !== 'progress');
    return <section className="x2-card cw-return" data-return-compact="" data-bank-only={bankReady && !nextAction && !onRepeat || undefined} data-testid="return-summary" aria-label={t(`Welcome back · away ${en}`, `С возвращением · вас не было ${rus}`)}>
      <header>
        <p><History size={15} aria-hidden="true" /><span>Welcome back</span><small className="cw-return-away" data-testid="cw-return-away">· {en}</small></p>
        <button type="button" className="x2-btn is-small is-quiet" data-testid="return-summary-close" aria-label={t('Close summary', 'Закрыть сводку')} onClick={onClose}><X size={16} aria-hidden="true" /></button>
      </header>
      {word}
      <p className="cw-return-fact" data-testid={`return-line-${achievement.id}`}>{achievement.en}</p>
      {(bankReady || nextAction || onRepeat) && <div className="cw-return-actions">
        {bankReady && onCollect && <button type="button" className="cw-return-bank" data-testid="cw-return-bank-action" disabled={disabled} onClick={onCollect}>
          <Coins size={15} aria-hidden="true" /><span>Collect {formatCashCents(collectable)}</span>
        </button>}
        {nextAction && onNext && <button type="button" className="cw-return-next" data-testid="return-summary-go" disabled={disabled} onClick={event => onNext(event.detail === 0)}>
          <span>{ru ? nextAction.title[1] : nextAction.title[0]}</span><ChevronRight size={15} aria-hidden="true" />
        </button>}
        {!nextAction && onRepeat && <button type="button" className="cw-return-next" data-testid="return-summary-repeat" disabled={disabled} onClick={onRepeat.run}>
          <RotateCcw size={14} aria-hidden="true" /><span>{onRepeat.label}</span>
        </button>}
      </div>}
      {otherFacts.length > 0 && <details className="cw-return-more" data-testid="return-summary-more">
        <summary>{t('More while away','Ещё за время отсутствия')} <span aria-hidden="true">›</span></summary>
        <ul>{otherFacts.map(line=><li key={line.id} data-testid={`return-line-${line.id}`}>{line.en}</li>)}</ul>
      </details>}
    </section>;
  }
  const tiles = onPlay ? lines.filter(line => line.value && TILE[line.id]) : [], rest = lines.filter(line => !tiles.includes(line));
  // In Career World money and the way back to the court come first; the list of changes stands below them.
  const changes = rest.length > 0 && <ul className="x2-small" style={{ margin: 0, paddingLeft: 18, display: 'grid', gap: 2 }}>
    {rest.slice(0, 5).map(line => <li key={line.id} data-testid={`return-line-${line.id}`}>{ru ? line.ru : line.en}</li>)}
  </ul>;
  // Career World: one line of what happened and the way back to the court; the rest waits under the button.
  if (onPlay) return <section className="x2-card cw-return" data-testid="return-summary" aria-label={t('While you were away', 'Пока вас не было')}>
    <header>
      <p aria-label={t(`Welcome back · away ${en}`, `С возвращением · вас не было ${rus}`)}><History size={16} aria-hidden="true" />{ru ? rus : en}</p>
      {tiles.filter(line => !word || line.id !== 'income').map(line => { const Icon = TILE[line.id]![0]; return <span key={line.id} data-testid={`return-line-${line.id}`} role="img" aria-label={ru ? line.ru : line.en}><Icon size={18} aria-hidden="true" /><b className="x2-num">{line.value}</b></span>; })}
      <button type="button" className="x2-btn is-small is-quiet" data-testid="return-summary-close" aria-label={t('Close summary', 'Закрыть сводку')} onClick={onClose}><X size={16} aria-hidden="true" /></button>
    </header>
    {word}
    <button type="button" className="x2-cta is-block" data-testid="return-summary-play" disabled={disabled} onClick={event => onPlay(event.detail === 0)}>
      <Play size={18} aria-hidden="true" /> {t('Play', 'Играть')}
    </button>
    {onRepeat && <button type="button" className="x2-btn is-small is-quiet" data-testid="return-summary-repeat" disabled={disabled} onClick={onRepeat.run}>
      <RotateCcw size={14} aria-hidden="true" /> {t('Repeat', 'Повторить')}: {onRepeat.label}
    </button>}
    {!word && next && onNext && !(next.route === 'match' && !next.choice && !next.veteran) && <button type="button" className="x2-btn is-small is-quiet" data-testid="return-summary-go" disabled={disabled} onClick={event => onNext(event.detail === 0)}>
      {ru ? next.title[1] : next.title[0]}<ChevronRight size={16} aria-hidden="true" />
    </button>}
    {changes}
  </section>;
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
    {changes}
    {collectable >= 100 && onCollect && <button type="button" className="x2-btn is-small is-gold" style={{ minHeight: 44, justifySelf: 'start' }}
      data-testid="return-summary-collect" disabled={disabled} onClick={onCollect}>
      <Coins size={14} aria-hidden="true" /> {t(`Collect ${formatCashCents(collectable)} of passive income`, `Собрать ${formatCashCents(collectable)} пассивного дохода`)}
    </button>}
    {next && <p className="x2-small" style={{ margin: 0 }} data-testid="return-summary-next">
      {t('Next goal', 'Следующая цель')}: <b>{ru ? next.title[1] : next.title[0]}</b>
      {next.brings && <> · {ru ? next.brings[1] : next.brings[0]}</>}
    </p>}
    {onRepeat && <button type="button" className="x2-btn is-small is-quiet" style={{ minHeight: 44, justifySelf: 'start' }} data-testid="return-summary-repeat" disabled={disabled} onClick={onRepeat.run}>
      <RotateCcw size={14} aria-hidden="true" /> {t('Repeat', 'Повторить')}: {onRepeat.label}
    </button>}
    {next && onNext && <button type="button" className="x2-btn is-small" style={{ minHeight: 44, justifySelf: "start" }} data-testid="return-summary-go"
      disabled={disabled} onClick={event => onNext(event.detail === 0)}>
      <Play size={16} aria-hidden="true" /> {next.route === 'match' || next.choice ? t('To Matchday', 'К матчу') : t('Open', 'Открыть')}
    </button>}
  </section>;
}
