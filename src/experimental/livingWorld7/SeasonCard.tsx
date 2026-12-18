import { Check, Crosshair, Sparkles, Swords, Trophy, Users } from 'lucide-react';
import type { DeltaState } from '../w19/deltaEngine';
import type { MatchChoice, T } from '../waveX2/waveX2Model';
import { seasonView, type GoalId } from './seasonModel';

const ICON: Record<GoalId, typeof Trophy> = { meet: Users, beat: Swords, answer: Crosshair };
const key = (pick: MatchChoice) => pick.kind === 'ordinary' ? `o:${pick.name}` : pick.kind;

/**
 * The current club as a season: optional goals from the saved record, the sporting
 * step that opens the next Journal chapter, and the pair you play with. Every
 * button goes through the same live preparation the World Book already uses.
 */
export function SeasonCard({ state, ru, t, onPreparePair, disabled = false, followSweep, following = false }: {
  state: DeltaState; ru: boolean; t: T;
  onPreparePair?: (choice: MatchChoice, keyboard: boolean) => void;
  disabled?: boolean;
  followSweep?: () => void;
  following?: boolean;
}) {
  const view = seasonView(state, ru);
  if (!view) return null;
  const canAct = !disabled && Boolean(onPreparePair);
  const shown = new Set<string>();
  // If two optional goals lead to the same set, the followed goal owns the
  // single preparation action. Never duplicate the route.
  const followedPick = following ? view.goals.find(goal => goal.id === 'beat')?.pick : undefined;
  return (
    <section className="lw-season" data-testid="lw-season" aria-label={t(`Season at ${view.venue}`, `Сезон: ${view.venue}`)}>
      <header className="lw-season-head">
        <div>
          <p className="x2-eyebrow">{t('This season', 'Этот сезон')} · {view.venue}</p>
          <h4 className="lw-season-title">{t('Your goals here', 'Ваши цели здесь')}</h4>
          <small>{t('Optional, no extra rewards', 'По желанию, без доп. наград')}</small>
        </div>
      </header>

      {view.twist && <p className="lw-season-twist" data-kind={view.twist.kind} data-testid="lw-season-twist">
        <Sparkles size={15} aria-hidden="true" /> <span><b>{t('Last set', 'Последний сет')}</b> {view.twist.text}</span>
      </p>}

      <ul className="lw-season-goals">
        {view.goals.map(goal => {
          const Icon = goal.done ? Check : ICON[goal.id];
          const pick = canAct && !goal.done && goal.pick && !shown.has(key(goal.pick)) &&
            (goal.id === 'beat' || !followedPick || key(followedPick) !== key(goal.pick)) ? goal.pick : undefined;
          if (pick) shown.add(key(pick));
          return (
            <li key={goal.id} data-goal={goal.id} data-done={goal.done || undefined} data-testid="lw-season-goal">
              <span className="lw-season-icon" aria-hidden="true"><Icon size={15} /></span>
              <span className="lw-season-copy">
                <strong>{goal.title}</strong>
                <small className="x2-num">{goal.detail}</small>
                {goal.progress && !goal.done && <span className="lw-season-bar" aria-hidden="true">
                  <span style={{ width: `${Math.round(100 * goal.progress.value / Math.max(1, goal.progress.max))}%` }} />
                </span>}
                {goal.id === 'beat' && followSweep && (following || !goal.done) && <button type="button"
                  className="x2-btn is-small lw-action-btn" data-testid="lw-follow-sweep" aria-pressed={following}
                  onClick={followSweep}>
                  {following ? t('Stop following club goal', 'Перестать следить за целью') : t('Follow club goal', 'Следить за целью клуба')}
                </button>}
                {pick && onPreparePair && <button type="button" className="x2-btn is-small lw-action-btn"
                  data-testid={`lw-season-prepare-${goal.id}`} onClick={event => onPreparePair(pick, event.detail === 0)}>
                  {pick.kind === 'title' ? <Trophy size={15} aria-hidden="true" /> : <Swords size={15} aria-hidden="true" />}
                  {pick.kind === 'title' ? t('Prepare title set', 'Подготовка к титульному сету')
                    : t(`Prepare match vs ${goal.pickName}`, `Подготовка: ${goal.pickName}`)}
                </button>}
              </span>
            </li>
          );
        })}
      </ul>

    </section>
  );
}
