import type { DeltaTourState } from '../w19/deltaEngine';
import { completedTourEntries } from '../w19/tourJournal';
import { PLAN_LABELS } from './LivingPlans';
import { ARENA_NAMES, type T } from './waveX2Model';

export function CompletedTourJournal({tour, lang, t}: {tour?:DeltaTourState;lang:'en'|'ru';t:T}) {
  const rows = completedTourEntries(tour);
  if (!rows.length) return null;
  return <details className="clubhouse-career-practice" data-testid="wx-completed-tour-journal">
    <summary><span>{t('Last recorded tours', 'Последние записанные туры')}</span></summary>
    <div className="x2-details-body">
      <p className="x2-small">{t('Rounds that counted, in the order you won them.',
        'Зачтённые раунды в порядке побед.')}</p>
      {rows.map(row=><section key={`${row.tier}:${row.format}`} data-testid={`wx-tour-record-${row.tier}-${row.format}`}>
        <h4 className="x2-h3">
          {row.tier === 'regular' ? t('Regular', 'Обычный') : t('Elite', 'Элитный')} {' · '}
          {row.format === 'styles' ? t('Styles', 'Тактика') : t('Mastery', 'Мастерство')}
        </h4>
        <ol>
          {row.rounds.map(round=><li key={round.seq}>
            {ARENA_NAMES[lang][round.event]} {' · '} {PLAN_LABELS[lang][round.tactic]}
          </li>)}
        </ol>
      </section>)}
    </div>
  </details>;
}
