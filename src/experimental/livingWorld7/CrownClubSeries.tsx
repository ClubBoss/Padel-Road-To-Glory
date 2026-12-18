import {useState} from 'react';
import type { MatchPlan } from '../../core/match/rallyTrace';
import {DELTA_PLANS,type DeltaState} from '../w19/deltaEngine';
import {PLAN_LABELS} from '../waveX2/LivingPlans';
import type {T} from '../waveX2/waveX2Model';
import {canUseCrownSeries,CROWN_SERIES_RIVALS,nextCrownSeriesPair,type CrownSeries} from './postCrownSeries';
import './crownClubSeries.css';

export type CrownSeriesControls = {
  book?: CrownSeries;
  start: (first:string)=>void;
  play: (id:number,rival:string,plan:MatchPlan)=>void;
  cancel: (id:number)=>void;
  preparation?: {
    plan?: MatchPlan;
    open: (tab:'training' | 'equipment',plan:MatchPlan,keyboard:boolean)=>void;
  };
};

export function CrownClubSeries({state,controls,t,ru,busy}:{
  state:DeltaState;controls:CrownSeriesControls;t:T;ru:boolean;busy:boolean;
}) {
  const [plan,setPlan]=useState<MatchPlan>(controls.preparation?.plan ?? 'balanced');
  const {active,latest}=controls.book ?? {};
  const next=nextCrownSeriesPair(controls.book);
  const usable=canUseCrownSeries(state) && !busy;
  const labels=PLAN_LABELS[ru?'ru':'en'];
  return <section className="x2-card crown-club-series" data-testid="wx-crown-series" aria-label={t('Crown Club Series','Клубная серия после Короны')}>
    <h3 className="x2-h3">{t('Crown Club Series','Клубная серия после Короны')}</h3>
    <p className="x2-small">{t('Two different opponents in ordinary Quick sets. Each result counts, including a loss. Standard match rewards only; no new entry rights.',
      'Две разные пары в обычных быстрых сетах. Считается каждый результат, в том числе поражение. Только обычные награды за матч; новых допусков нет.')}</p>
    {active ? <>
      {active.rounds.length>0 && <ol className="crown-club-series-scores">
        {active.rounds.map(round=><li key={round.seq}>{round.rival} · {round.gamesFor}–{round.gamesAgainst}</li>)}
      </ol>}
      {next && <>
        <strong data-testid="wx-crown-series-next">{t(`Next: ${next}`,`Далее: ${next}`)}</strong>
        <label className="crown-club-series-plan">{t('Game plan','План на игру')}
          <select data-testid="wx-crown-series-plan" value={plan} disabled={!usable}
            onChange={e=>setPlan(DELTA_PLANS.find(p=>p===e.target.value) ?? 'balanced')}>
            {DELTA_PLANS.map(p=><option key={p} value={p}>{labels[p]}</option>)}
          </select>
        </label>
        {controls.preparation && <div className="x2-row">
          <button type="button" className="x2-btn is-quiet" disabled={!usable} data-testid="wx-crown-series-training"
            onClick={event=>controls.preparation?.open('training',plan,event.detail===0)}>{t('Review training','Открыть тренировку')}</button>
          <button type="button" className="x2-btn is-quiet" disabled={!usable} data-testid="wx-crown-series-equipment"
            onClick={event=>controls.preparation?.open('equipment',plan,event.detail===0)}>{t('Review equipment','Открыть экипировку')}</button>
        </div>}
        <button className="x2-btn" type="button" data-testid="wx-crown-series-play" disabled={!usable}
          onClick={()=>controls.play(active.id,next,plan)}>{t(`Play Quick set vs ${next}`,`Быстрый сет против ${next}`)}</button>
      </>}
      <button className="x2-btn is-quiet" type="button" disabled={!usable} data-testid="wx-crown-series-cancel"
        onClick={()=>controls.cancel(active.id)}>{t('Leave series · keep played results','Выйти из серии · сохранить сыгранное')}</button>
    </> : <div className="crown-club-series-start">
      {CROWN_SERIES_RIVALS.map((rival,index)=><button key={rival} className="x2-btn is-quiet" type="button" disabled={!usable}
        data-testid={`wx-crown-series-start-${index}`} onClick={()=>controls.start(rival)}>
        {t(`Start with ${rival}`,`Начать с ${rival}`)}
      </button>)}
    </div>}
    {!usable && !busy && <p className="x2-small">{t('Finish the current match, Tour or partner trial first.','Сначала завершите текущий матч, тур или пробный сет.')}</p>}
    {latest && <div data-testid="wx-crown-series-terminal">
      <strong>{t('Last completed series','Последняя завершённая серия')}</strong>
      <ol className="crown-club-series-scores">
        {latest.rounds.map(round=><li key={round.seq}>{round.rival} · {round.gamesFor}–{round.gamesAgainst}</li>)}
      </ol>
      <p className="x2-small">{t(`Sets won: ${latest.rounds.filter(r=>r.won).length} of ${latest.rounds.length}.`,
        `Побед: ${latest.rounds.filter(r=>r.won).length} из ${latest.rounds.length}.`)}</p>
    </div>}
  </section>;
}
