import { ArrowUpRight, Award, ChevronDown, Flag, Mountain } from 'lucide-react';
import type { HorizonGoal, HorizonRoute } from './careerHorizonPlan';
import { hasGoalProgress } from './goalProgress';
import type { MatchChoice, T } from './waveX2Model';

export type HorizonRoutes = Partial<Record<HorizonRoute, (keyboard: boolean) => void>> & {
  /** Open Matchday with this exact opponent or cup selected. It never starts the match. */
  choose?: (choice: MatchChoice, keyboard: boolean) => void;
  /** Home gym, at the button that buys this. Nothing is bought until it is pressed. */
  buy?: (id: 'trainer' | 'home' | 'wing', track: string | undefined, keyboard: boolean) => void;
  veteran?: (pair: {club:number; rival:string}, keyboard:boolean) => void;
  /** Home, scrolled to one of its own cards. */
  panel?: (panel: 'drill' | 'spend', keyboard: boolean) => void;
  arena?: (mode: NonNullable<HorizonGoal['arena']>, keyboard:boolean)=>void;
  earnedCase?: (keyboard:boolean)=>void;
  gearSlot?: (slot: NonNullable<HorizonGoal['gearSlot']>, keyboard:boolean)=>void;
  /** Career, on the entry of one ranked event. It never enters the event. */
  tier?: (tier: NonNullable<HorizonGoal['tier']>, keyboard: boolean) => void;
};
/** Opens the screen a goal names. It never starts a match. */
export function followGoal(goal: HorizonGoal, routes: HorizonRoutes, keyboard: boolean) {
  if (goal.earnedCase && routes.earnedCase) routes.earnedCase(keyboard);
  else if (goal.arena && routes.arena) routes.arena(goal.arena,keyboard);
  else if (goal.gearSlot && routes.gearSlot) routes.gearSlot(goal.gearSlot,keyboard);
  else if (goal.panel && routes.panel) routes.panel(goal.panel, keyboard);
  else if (goal.veteran) routes.veteran?.(goal.veteran, keyboard);
  else if (goal.route === 'cup' && goal.tier && routes.tier) routes.tier(goal.tier, keyboard);
  else if (goal.choice && routes.choose) routes.choose(goal.choice, keyboard);
  else routes[goal.route]?.(keyboard);
}
const ACTION: Record<HorizonRoute, readonly [string, string]> = {
  match: ['Matchday', 'К матчу'], athlete: ['Athlete', 'Атлет'], home: ['Home gym', 'Домашний зал'],
  gear: ['Gear', 'Экипировка'], career: ['Career', 'Карьера'], partner: ['Partners', 'Партнёры'],
  cup: ['Ranked cups', 'Рейтинговые кубки'],
};

/**
 * One next goal on Home. Keep the complete season/career horizon one tap away.
 * Goals and routes remain presentation-only projections of the same saved state.
 */
export function CareerHorizonCard({ goals, routes, t, ru, disabled = false }: {
  goals: readonly HorizonGoal[]; routes: HorizonRoutes; t: T; ru: boolean; disabled?: boolean;
}) {
  if (!goals.length) return null;
  const l = (pair: readonly [string, string]) => ru ? pair[1] : pair[0];
  const [next,...later] = [
    ...goals.filter(goal => goal.term === 'season').slice(0,3),
    ...goals.filter(goal => goal.term === 'career').slice(0,2),
    ...goals.filter(goal => goal.term === 'legacy').slice(0,3),
  ];
  const group = (section: HorizonGoal['term'] | 'next', list: readonly HorizonGoal[], heading: string, Icon: typeof Flag) => {
    if (!list.length) return null;
    return <div data-testid={`career-horizon-${section}`}>
      <p className="x2-eyebrow" style={{ display: 'flex', alignItems: 'center', gap: 6 }}><Icon size={14} aria-hidden="true" />{heading}</p>
      <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 10 }}>
        {list.map(goal => {
          const { choose, veteran } = routes, { choice, veteran: pair } = goal;
          const { panel } = goal, open = routes.panel;
          const run = panel && open ? (keyboard: boolean) => open(panel, keyboard) : pair ? veteran && ((keyboard:boolean) => veteran(pair, keyboard))
            : choice && choose ? (keyboard: boolean) => choose(choice, keyboard) : routes[goal.route];
          const from = goal.from ?? 0, pct = Math.max(0, Math.min(100, Math.round((goal.have - from) / Math.max(1, goal.need - from) * 100)));
          return <li key={goal.id} data-testid={`career-horizon-${goal.id}`} style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) auto', gap: '2px 8px', alignItems: 'center' }}>
            <b style={{ minWidth: 0 }}>{l(goal.title)}</b>
            {run ? <button type="button" className="x2-btn is-small is-quiet" style={{ minHeight: 44, minWidth: 44, gridRow: 'span 3' }}
              data-testid={`career-horizon-go-${goal.id}`} disabled={disabled} aria-label={`${l(ACTION[choice && choose ? 'match' : goal.route])}: ${l(goal.title)}`}
              onClick={event => run(event.detail === 0)}>
              <ArrowUpRight size={16} aria-hidden="true" />
            </button> : <span style={{ gridRow: 'span 3' }} />}
            {hasGoalProgress(goal) && <progress value={pct} max={100} aria-hidden="true" style={{ width: '100%', height: 4 }} />}
            {goal.brings ? <small className="x2-small">{l(goal.brings)}</small> : <span />}
          </li>;
        })}
      </ul>
    </div>;
  };
  return <section className="x2-card" data-testid="career-horizon" aria-label={t('Your career horizon', 'Горизонт карьеры')}
    style={{ display: 'grid', gap: 8 }}>
    {next && group('next', [next], next.mine ? t('My goal', 'Моя цель') : t('Next goal', 'Следующая цель'), Flag)}
    {!!later.length && <details className="x2-details" data-testid="career-horizon-more">
      <summary style={{minHeight:44,display:'flex',alignItems:'center',justifyContent:'space-between'}}>
        {t('More career goals','Другие цели карьеры')}<ChevronDown size={14} aria-hidden="true" />
      </summary>
      <div style={{display:'grid',gap:14}}>
        {group('season',later.filter(goal=>goal.term==='season'),t('This season','Этот сезон'),Flag)}
        {group('career',later.filter(goal=>goal.term==='career'),t('Long term','Долгая цель'),Mountain)}
        {group('legacy',later.filter(goal=>goal.term==='legacy'),t('Legacy','Наследие'),Award)}
      </div>
    </details>}
  </section>;
}
