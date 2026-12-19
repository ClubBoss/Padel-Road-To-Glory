import type { MatchPlan } from '../../core/match/rallyTrace';
import { PLAN_LABELS } from '../waveX2/LivingPlans';
import type { T } from '../waveX2/waveX2Model';
import { CROWN_SERIES_RIVALS } from './postCrownSeries';
import { suggestedCrownPlan, type CrownMastery } from './crownMastery';

const preparationCue = (rival: string, t: T) => rival === CROWN_SERIES_RIVALS[0]
  ? t('Bruno looks for overhead finishes; Alba attacks short volleys.',
    'Бруно ищет шанс завершить розыгрыш сверху, Альба атакует короткими ударами с лёта.')
  : t('Santi varies placement and height; Clara looks for overhead finishes.',
    'Санти меняет направление и высоту ударов, Клара ищет шанс завершить розыгрыш сверху.');

export function CrownMasteryCard({ book, available, ru, t, start, prepare }: {
  book?: CrownMastery; available: boolean; ru: boolean; t: T; start: () => void;
  prepare: (rival: string, plan: MatchPlan, side: 'left' | 'right' | undefined, keyboard: boolean) => void;
}) {
  const tactic = (plan: MatchPlan) => PLAN_LABELS[ru ? 'ru' : 'en'][plan];
  const complete = book?.rounds.length === 2;
  return <section className="x2-card" data-testid="crown-mastery" aria-labelledby="crown-mastery-title">
    <p className="x2-eyebrow">{t('Optional · after four club titles', 'По желанию · после четырёх клубных титулов')}</p>
    <h3 id="crown-mastery-title" className="x2-h3">{t('Crown Mastery', 'Мастерство после Короны')}</h3>
    <p className="x2-small">{complete
      ? t('Two rivals, two different plans. Reuse either winning setup in another Live set.',
        'Две пары, два плана. Любой победный план можно использовать в новом сете на корте.')
      : t('Beat both pairs on court, using a different opening plan for each. Each win saves its plan and receiving side. No extra rewards or tournament entry.',
        'Обыграйте обе пары на корте, начав с разными планами. Победа сохранит план и сторону приёма. Без дополнительных наград и допуска к турниру.')}</p>
    {book ? <>
      <p className="x2-small" role="status" data-testid="crown-mastery-progress">
        {t(`${book.rounds.length}/2 winning setups`, `Победные планы: ${book.rounds.length}/2`)}
      </p>
      <ul className="grid gap-3">
        {CROWN_SERIES_RIVALS.map(rival => {
          const won = book.rounds.find(round => round.rival === rival);
          const plan = won?.plan ?? suggestedCrownPlan(rival,book.rounds[0]?.plan);
          return <li key={rival} className="x2-inset">
            <strong>{rival}</strong>
            <p className="x2-small">{won
              ? t(`Won with ${tactic(plan)} · ${won.side ? 'received ' + won.side : 'default side'}`,
                `Победный план: ${tactic(plan)} · ${won.side ? 'приём ' + (won.side === 'left' ? 'слева' : 'справа') : 'обычная сторона'}`)
              : preparationCue(rival,t)}</p>
            {won && (won.angle > 0 || won.rush > 0) && <p className="x2-small">
              {t('Equipped for that set:', 'Оснащено в том сете:')}{' '}
              {[won.angle ? t(`Soft Angle ${won.angle}`, `Мягкий угол ${won.angle}`) : '',
                won.rush ? t(`Net Rush ${won.rush}`, `Рывок к сетке ${won.rush}`) : ''].filter(Boolean).join(' · ')}
            </p>}
            <button type="button" className="x2-btn" style={{minHeight:44}}
              data-testid="crown-mastery-prepare" data-rival={rival} disabled={!available}
              onClick={event => prepare(rival, plan, won?.side, event.detail === 0)}>
              {won ? (won.side ? t('Recall plan and side', 'Вернуть план и сторону') : t('Recall opening plan', 'Вернуть стартовый план'))
                : t(`Prepare · ${tactic(plan)}`, `Подготовка · ${tactic(plan)}`)}
            </button>
          </li>;
        })}
      </ul>
    </> : <button type="button" className="x2-btn" style={{minHeight:44}} data-testid="crown-mastery-start"
      disabled={!available} onClick={start}>{t('Take on the challenge', 'Принять вызов')}</button>}
    {!available && <p className="x2-small">{t('Finish your current activity to prepare another set.',
      'Закончите текущее занятие, чтобы подготовить новый сет.')}</p>}
  </section>;
}
