import { arenaCopy } from '../careerWorld/alphaArenaLabels';
import type { MatchPlan } from '../../core/match/rallyTrace';
import type { T } from './waveX2Model';
import { PLAN_LABELS } from './LivingPlans';
import type { LateJourney, lateJourneyObjective } from './lateCareerJourney';

type Objective = NonNullable<ReturnType<typeof lateJourneyObjective>>;
const labels = (plan:MatchPlan,ru:boolean)=>PLAN_LABELS[ru?'ru':'en'][plan];
const sideName = (side:'left'|'right'|undefined,t:T) => side==='left'
  ? t('receive left','приём слева') : side==='right' ? t('receive right','приём справа') : t('default receiving side','обычная сторона приёма');

export function LateCareerJourneyCard({journey,objective,development,previous,otherRecord,ready,ru,t,prepare,rematch}: {
  journey:LateJourney; objective:Objective; development:'earth' | 'movement' | 'played'; ready:boolean; ru:boolean; t:T;
  previous?:{won:boolean;score:string}; otherRecord?:{won:number;lost:number};
  prepare:(keyboard:boolean)=>void; rematch:(keyboard:boolean)=>void;
}) {
  const target=journey.followUp ?? objective.target;
  return <section className="x2-card" data-testid="late-journey-next-objective"
    data-rival={target.rival} data-plan={target.plan} data-side={target.side??'default'}>
    <p className="x2-eyebrow">{t(arenaCopy('After the Crown'),'После Короны')}</p>
    <h2 className="x2-h3">{t(`Try the next matchup: ${target.rival}`,`Следующая встреча: ${target.rival}`)}</h2>
    {development==='played' && previous && <p className="x2-small" data-testid="late-journey-played-result">
      {previous.won
        ? t(`Won ${previous.score} vs ${journey.origin.rival}`,`Победа ${previous.score} над ${journey.origin.rival}`)
        : t(`Lost ${previous.score} vs ${journey.origin.rival}`,`Поражение ${previous.score} от ${journey.origin.rival}`)}
      {' · '}{labels(journey.origin.plan,ru)}
    </p>}
    <p className="x2-small">{objective.reason==='trailing'
      ? t('Try to close the gap in your recorded head-to-head.', 'Попробуйте сократить отставание в личных встречах.')
      : objective.reason==='crown' ? t(arenaCopy('This pair has no winning opening saved on your Crown playbook yet.'),
        'Против этой пары пока нет победного плана в вашей записи Короны.')
      : t('A different pair gives you another sporting test for the same athlete.',
        'Другая пара поможет проверить подготовку того же атлета в иной игре.')}</p>
    {development==='played' && otherRecord && <p className="x2-small" data-testid="late-journey-other-record">
      {t(`Your record vs ${target.rival}: ${otherRecord.won} won · ${otherRecord.lost} lost.`,
        `Ваши результаты против ${target.rival}: побед ${otherRecord.won} · поражений ${otherRecord.lost}.`)}
    </p>}
    <p className="x2-small">
      {development==='earth'
        ? t('Completed Earth effort stays with your athlete.', 'Усилия за пройденную тренировку Земли остаются с атлетом.')
        : development==='movement' ? t('Your earned Agility training carries into either matchup.', 'Прогресс ловкости за тренировку сохраняется для любой встречи.')
          : t('Optional next setup:', 'Следующая подготовка по желанию:')}
      {' '}{labels(target.plan,ru)} · {sideName(target.side,t)}
    </p>
    <div className="x2-row" style={{flexWrap:'wrap'}}>
      <button type="button" className="x2-btn" style={{minHeight:44}} data-testid="late-journey-next-prepare"
        aria-label={t(`Review Live preparation vs ${target.rival}`,`К подготовке против ${target.rival}`)}
        onClick={event=>prepare(event.detail===0)}>
        {ready ? t('Review selected setup','К выбранной подготовке') : t('Prepare this Live set','Подготовить сет на корте')}
      </button>
      <button type="button" className="x2-btn is-quiet" style={{minHeight:44}} data-testid="late-journey-rematch"
        onClick={event=>rematch(event.detail===0)}>
        {t(`Keep rematch vs ${journey.origin.rival}`,`Оставить реванш: ${journey.origin.rival}`)}
      </button>
    </div>
  </section>;
}
