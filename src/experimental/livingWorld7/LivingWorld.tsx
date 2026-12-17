import { Check, ChevronDown, Crown, Flag, Lock, Swords, Trophy } from 'lucide-react';
import type { DeltaState } from '../w19/deltaEngine';
import { X3PairArt } from '../waveX3/X3PairArt';
import { DUET_CLUB_EMBLEMS } from '../duetVisualExcellence/careerArt';
import { CareerArtImg } from '../duetVisualExcellence/CareerArtImg';
import type { T } from '../waveX2/waveX2Model';
import { afterCrown, meeting, worldBook } from './worldModel';
import './livingWorld.css';

/** One line under the next matchup: the saved head-to-head with that pair. */
export function MeetingLine({ state, name, ru }: { state: DeltaState; name?: string; ru: boolean }) {
  const m = meeting(state, name, ru);
  if (!m) return null;
  return (
    <div className="lw-meeting" data-tone={m.tone} data-testid="lw-meeting">
      <Swords size={15} aria-hidden="true" />
      <div>
        <span>{m.label}</span>
        <strong>{m.text}</strong>
        {m.answer && <em data-testid="lw-meeting-answer">{m.answer}</em>}
      </div>
    </div>
  );
}

/** The circuit as a world: every club, its school, and the pairs the career has reached. */
export function WorldBook({ state, ru, t }: { state: DeltaState; ru: boolean; t: T }) {
  const clubs = worldBook(state, ru);
  const reached = clubs.flatMap(c => c.pairs);
  const met = reached.filter(p => p.record).length;
  return (
    <section className="x2-card lw-book" data-testid="lw-book" aria-label={t('Circuit rivals', 'Соперники круга')}>
      <header className="lw-book-head">
        <p className="x2-eyebrow">{t('Living world', 'Живой мир')}</p>
        <h3 className="x2-h3">{t('Circuit rivals', 'Соперники круга')}</h3>
        <p className="x2-small x2-num" data-testid="lw-book-count">
          {t(`Pairs with recorded sets: ${met} of ${reached.length} you have reached`,
            `Пары с учтёнными сетами: ${met} из ${reached.length} встреченных на пути`)}
        </p>
      </header>
      <ol className="lw-clubs">
        {clubs.map(club => (
          <li key={club.index} data-status={club.status} data-school={club.school.id} data-testid={`lw-club-${club.index}`}>
            <details open={club.status === 'current'}>
              <summary>
                <span className="lw-emblem" aria-hidden="true">
                  {club.status !== 'locked' && DUET_CLUB_EMBLEMS[club.index]
                    ? <CareerArtImg src={DUET_CLUB_EMBLEMS[club.index]!} alt="" width={36} height={36} fallback={<Flag size={18} />} />
                    : <Lock size={16} />}
                </span>
                <span className="lw-club-copy">
                  <strong>{club.venue}</strong>
                  <small>
                    <span className="lw-school">{club.school.name} · {club.school.focus}</span>
                    {' · '}
                    {club.status === 'won' ? t('Title won', 'Титул взят') : club.status === 'current' ? t('Current club', 'Текущий клуб') : t('Ahead', 'Впереди')}
                  </small>
                </span>
                {club.status === 'won' ? <Trophy size={16} aria-hidden="true" className="lw-state" /> : <ChevronDown size={16} aria-hidden="true" className="lw-state" />}
              </summary>
              {club.status === 'locked' ? (
                <p className="lw-unseen x2-small" data-testid={`lw-unseen-${club.index}`}>
                  {t('Three pairs wait here. You will meet them when your career reaches this club.',
                    'Здесь ждут три пары. Вы встретитесь с ними, когда карьера дойдёт до этого клуба.')}
                </p>
              ) : (
                <ul className="lw-pairs">
                  {club.pairs.map(pair => (
                    <li key={pair.name} data-champion={pair.champion || undefined} data-testid="lw-pair">
                      <span className="lw-portrait" aria-hidden="true"><X3PairArt name={pair.name} /></span>
                      <span className="lw-pair-copy">
                        <strong>{pair.name}{pair.champion && <Crown size={13} aria-label={t('Club champions', 'Чемпионы клуба')} className="lw-crown" />}</strong>
                        <small>{pair.champion ? t('Club champions', 'Чемпионы клуба') : pair.style}</small>
                      </span>
                      <span className="lw-record x2-num" data-tone={!pair.record ? 'none' : pair.record.won > pair.record.lost ? 'lead' : pair.record.won < pair.record.lost ? 'trail' : 'level'}>
                        {pair.record ? `${pair.record.won}–${pair.record.lost}` : '—'}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </details>
          </li>
        ))}
      </ol>
      <p className="x2-small lw-note">{t('Records count sets saved since tracking began. A dash means no recorded sets.',
        'Учитываются сеты, сохранённые с начала учёта. Прочерк — учтённых сетов нет.')}</p>
    </section>
  );
}

/** P06: after the Crown, optional goals taken only from the saved record. No new rewards. */
export function AfterCrown({ state, ru, t }: { state: DeltaState; ru: boolean; t: T }) {
  const items = afterCrown(state, ru);
  if (!items) return null;
  const open = items.filter(item => !item.done).length;
  return (
    <section className="x2-card lw-after" data-testid="lw-after-crown" aria-label={t('After the Crown', 'После Короны')}>
      <p className="x2-eyebrow">{t('Four club titles won', 'Четыре клубных титула взяты')}</p>
      <h3 className="x2-h3">{t('After the Crown', 'После Короны')}</h3>
      <p className="x2-small">{open
        ? t('Optional goals from your own record. They add no new rewards.', 'Цели по желанию из вашей собственной истории. Новых наград они не дают.')
        : t('Every goal in your record is complete.', 'Все цели из вашей истории выполнены.')}</p>
      <ul>
        {items.map(item => (
          <li key={item.id} data-kind={item.kind} data-done={item.done || undefined} data-testid="lw-after-item">
            <span className="lw-after-icon" aria-hidden="true">{item.done ? <Check size={15} /> : item.kind === 'rival' ? <Swords size={15} /> : <Flag size={15} />}</span>
            <span><strong>{item.title}</strong><small>{item.detail}</small></span>
          </li>
        ))}
      </ul>
    </section>
  );
}
