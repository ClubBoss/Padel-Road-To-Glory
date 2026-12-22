import { ArrowUpRight, Flag, Mountain } from 'lucide-react';
import type { HorizonGoal, HorizonRoute } from './careerHorizonPlan';
import type { T } from './waveX2Model';

export type HorizonRoutes = Partial<Record<HorizonRoute, (keyboard: boolean) => void>>;
const ACTION: Record<HorizonRoute, readonly [string, string]> = {
  match: ['Matchday', 'К матчу'], athlete: ['Athlete', 'Атлет'], home: ['Home gym', 'Домашний зал'],
  gear: ['Gear', 'Экипировка'], career: ['Career', 'Карьера'],
};

/**
 * Unified Closed Alpha: one compact horizon on Home. "This season" names the next sporting, home and outfit
 * milestones and what each truthfully brings; "Long term" names the far goals. Display and navigation only.
 */
export function CareerHorizonCard({ goals, routes, t, ru, disabled = false }: {
  goals: readonly HorizonGoal[]; routes: HorizonRoutes; t: T; ru: boolean; disabled?: boolean;
}) {
  if (!goals.length) return null;
  const l = (pair: readonly [string, string]) => ru ? pair[1] : pair[0];
  const group = (term: HorizonGoal['term'], heading: string, Icon: typeof Flag) => {
    const list = goals.filter(goal => goal.term === term).slice(0, term === 'season' ? 3 : 2);
    if (!list.length) return null;
    return <div data-testid={`career-horizon-${term}`}>
      <p className="x2-eyebrow" style={{ display: 'flex', alignItems: 'center', gap: 6 }}><Icon size={14} aria-hidden="true" />{heading}</p>
      <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 10 }}>
        {list.map(goal => {
          const run = routes[goal.route];
          const from = goal.from ?? 0, pct = Math.max(0, Math.min(100, Math.round((goal.have - from) / Math.max(1, goal.need - from) * 100)));
          return <li key={goal.id} data-testid={`career-horizon-${goal.id}`} style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) auto', gap: '2px 8px', alignItems: 'center' }}>
            <b style={{ minWidth: 0 }}>{l(goal.title)}</b>
            {run ? <button type="button" className="x2-btn is-small is-quiet" style={{ minHeight: 44, minWidth: 44, gridRow: 'span 3' }}
              data-testid={`career-horizon-go-${goal.id}`} disabled={disabled} aria-label={`${l(ACTION[goal.route])}: ${l(goal.title)}`}
              onClick={event => run(event.detail === 0)}>
              <ArrowUpRight size={16} aria-hidden="true" />
            </button> : <span style={{ gridRow: 'span 3' }} />}
            <progress value={pct} max={100} aria-hidden="true" style={{ width: '100%', height: 4 }} />
            {goal.brings ? <small className="x2-small">{l(goal.brings)}</small> : <span />}
          </li>;
        })}
      </ul>
    </div>;
  };
  return <section className="x2-card" data-testid="career-horizon" aria-label={t('Your career horizon', 'Горизонт карьеры')}
    style={{ display: 'grid', gap: 14 }}>
    {group('season', t('This season', 'Этот сезон'), Flag)}
    {group('career', t('Long term', 'Долгая цель'), Mountain)}
    <small className="x2-small">{t('From your saved career. Every goal uses actions you already have; nothing here costs or schedules anything.',
      'По сохранённой карьере. Все цели достигаются уже доступными действиями; здесь ничего не стоит и ничего не назначается.')}</small>
  </section>;
}
