import { arenaCopy } from '../careerWorld/alphaArenaLabels';
import {useState} from 'react';
import type { MatchPlan } from '../../core/match/rallyTrace';
import {DELTA_PLANS,type DeltaState} from '../w19/deltaEngine';
import {PLAN_LABELS} from '../waveX2/LivingPlans';
import type {T} from '../waveX2/waveX2Model';
import {recordedSets} from './worldModel';
import {canUseCrownSeries,CROWN_SERIES_RIVALS,nextCrownSeriesPair,readCrownSeries,type CrownSeries} from './postCrownSeries';
import './crownClubSeries.css';

export type CrownSeriesControls = {
  book?: CrownSeries;
  start: (first:string)=>void;
  play: (id:number,rival:string,plan:MatchPlan)=>void;
  cancel: (id:number)=>void;
  preparation?: {
    plan?: MatchPlan;
    savedPlan?: MatchPlan;
    remember?: (plan:MatchPlan)=>void;
    forget?: ()=>void;
    open: (tab:'training' | 'equipment',plan:MatchPlan,keyboard:boolean)=>void;
  };
};

export function CrownClubSeries({state,controls,t,ru,busy,terminalLive}:{
  state:DeltaState;controls:CrownSeriesControls;t:T;ru:boolean;busy:boolean;
  /** Existing ordinary Live eligibility and preparation; a Quick result never grants admission. */
  terminalLive?: {canPrepare:(rival:string)=>boolean;open:(rival:string,keyboard:boolean)=>void};
}) {
  const {active,latest}=controls.book ?? {};
  const next=nextCrownSeriesPair(controls.book);
  const roundKey=active ? `${state.athlete.createdAtMs}/${active.id}/${state.matchSeq}/${next}` : undefined;
  const [changed,setChanged]=useState<{ roundKey:string | undefined; plan:MatchPlan }>();
  const plan=changed?.roundKey === roundKey && changed ? changed.plan : controls.preparation?.plan ?? 'balanced';
  const usable=canUseCrownSeries(state) && !busy;
  const eligibleLive = usable && !active && terminalLive && readCrownSeries(controls.book,state)?.latest?.id === latest?.id
    ? terminalLive : undefined;
  const labels=PLAN_LABELS[ru?'ru':'en'];
  const headToHead=(name:string)=>{
    const r=recordedSets(state,name);
    return r && t(`${r.won} ${r.won===1?'win':'wins'} · ${r.lost} ${r.lost===1?'loss':'losses'}`,
      `Побед: ${r.won} · поражений: ${r.lost}`);
  };
  const nextRecord=next ? headToHead(next) : undefined;
  return <section className="x2-card crown-club-series" data-testid="wx-crown-series" aria-label={t(arenaCopy('Crown Club Series'),'Клубная серия после Короны')}>
    <h3 className="x2-h3">{t(arenaCopy('Crown Club Series'),'Клубная серия после Короны')}</h3>
    <p className="x2-small">{t('Two ordinary Quick sets against different pairs. Wins and losses count. No new entry rights.',
      'Два обычных быстрых сета против разных пар. Засчитываются и победы, и поражения. Новых допусков нет.')}</p>
    {active ? <>
      {active.rounds.length>0 && <ol className="crown-club-series-scores">
        {active.rounds.map(round=><li key={round.seq}>{round.rival} · {round.gamesFor}–{round.gamesAgainst}</li>)}
      </ol>}
      {next && <>
        <div>
          <strong data-testid="wx-crown-series-next">{t(`Next: ${next}`,`Далее: ${next}`)}</strong>
          {nextRecord && <small className="x2-small" data-testid="wx-crown-series-h2h"> · {nextRecord}</small>}
        </div>
        <label className="crown-club-series-plan">{t('Game plan','План на игру')}
          <select data-testid="wx-crown-series-plan" value={plan} disabled={!usable}
            onChange={e=>{
              const nextPlan=DELTA_PLANS.find(p=>p===e.target.value);
              if (!nextPlan || nextPlan === plan) return;
              setChanged({roundKey,plan:nextPlan});
              if (controls.preparation?.savedPlan !== undefined) controls.preparation.forget?.();
            }}>
            {DELTA_PLANS.map(p=><option key={p} value={p}>{labels[p]}</option>)}
          </select>
        </label>
        {controls.preparation?.remember && <button type="button" className="x2-btn is-quiet" style={{ minHeight:44 }}
          disabled={!usable} data-testid="wx-crown-series-save-plan"
          onClick={()=>controls.preparation?.savedPlan === plan ? controls.preparation.forget?.() : controls.preparation?.remember?.(plan)}>
          {controls.preparation.savedPlan === plan ? t('Forget saved plan', 'Забыть сохранённый план')
            : t('Remember this plan on this device', 'Запомнить план на этом устройстве')}
        </button>}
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
      {CROWN_SERIES_RIVALS.map((rival,index)=>{
        const record=headToHead(rival);
        return <button key={rival} className="x2-btn is-quiet" type="button" disabled={!usable}
          data-testid={`wx-crown-series-start-${index}`} onClick={()=>controls.start(rival)}>
          {t(`Start with ${rival}`,`Начать с ${rival}`)}
          {record && <span className="x2-small" data-testid={`wx-crown-series-start-record-${index}`}> · {record}</span>}
        </button>;
      })}
    </div>}
    {!usable && !busy && <p className="x2-small">{t('Finish the current match, Tour or partner trial first.','Сначала завершите текущий матч, тур или пробный сет.')}</p>}
    {latest && <div data-testid="wx-crown-series-terminal">
      <strong>{t('Last completed series','Последняя завершённая серия')}</strong>
      <ol className="crown-club-series-scores">
        {latest.rounds.map(round=><li key={round.seq}>
          <span>{round.rival} · {round.gamesFor}–{round.gamesAgainst}</span>
          {!round.won && eligibleLive?.canPrepare(round.rival) && <button type="button" className="x2-btn is-quiet"
            style={{minHeight:44}} data-testid="wx-crown-series-live-rematch" data-rival={round.rival}
            onClick={event=>{
              if (eligibleLive.canPrepare(round.rival)) eligibleLive.open(round.rival,event.detail===0);
            }}>
            {t(`Prepare Live rematch vs ${round.rival}`, `Подготовить Live-реванш: ${round.rival}`)}
          </button>}
        </li>)}
      </ol>
      <p className="x2-small">{t(`Sets won: ${latest.rounds.filter(r=>r.won).length} of ${latest.rounds.length}.`,
        `Побед: ${latest.rounds.filter(r=>r.won).length} из ${latest.rounds.length}.`)}</p>
    </div>}
  </section>;
}
