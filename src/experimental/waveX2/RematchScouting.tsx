import { isClubPair } from '../liveSettlement/threePairRoster';
import { useState } from 'react';
import type { MatchPlan } from '../../core/match/rallyTrace';
import { summarizeLivePoints } from '../livePractice/liveMatchReadout';
import { breakTacticalAdviceCopy, observedPressureAdvice, observeRivalResponses, opponentResponse, opponentResponseCopy, responseObservationCopy, tacticalTradeoff } from '../livePractice/sportingAgency';
import { CONVERGENCE_SCALE, styleForPlan } from '../livePractice/sportingSetup';
import { D23_CLUB_REVISIT_KERNEL, D23_PREMIUM_JOURNEY_REVISIT_KERNEL, D23_PREMIUM_SPORTING_JOURNEY_KERNEL, D23_VISION_JOURNEY_KERNEL, D23_PREMIUM_MASTERY_JOURNEY_KERNEL, verifyLiveRecord, type LiveMatchRecord } from '../liveSettlement/record';
import { admittedClubOrdinaryPair, canPrepareClubRevisit } from '../road8/clubRevisit';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { DELTA_PLANS, type DeltaState } from '../w19/deltaEngine';
import { PLAN_LABELS } from './LivingPlans';
import { matchIntent, type T } from './waveX2Model';
import { preparationChoice, type PreparationTarget } from './rematchPreparation';

/** Prior settled ordinary Live only. Do not show a previous opponent, title,
 * Quick result, in-flight draft, or a record belonging to another athlete. */
export function rematchScoutingRecord(state:DeltaState, rival:string, record?:LiveMatchRecord, credit?:string) {
  if (!record || !credit || state.draft || state.last || state.tour?.active || !state.matchSeq ||
      record.matchId!==credit || record.scale!==CONVERGENCE_SCALE || record.setup.unifiedAlphaV1!==1 ||
      record.setup.champion || record.setup.bo3Leg || record.setup.seq!==state.matchSeq ||
      record.slot!==`${state.athlete.createdAtMs}:delta:${state.matchSeq}` || record.setup.seed!==record.slot ||
      record.setup.rivalName!==rival || record.setup.frontierIndex!==Math.min(state.cleared,FRONTIERS.length-1) ||
      !isClubPair(record.setup.frontierIndex,rival)) return;
  return record;
}

/** Separate admission for a marked earlier-club set. The ordinary scouting
 * predicate deliberately stays unchanged. This is presentation-only access to
 * the latest credited record; replay verification remains explicitly on demand. */
export function veteranRematchScoutingRecord(state:DeltaState,club:number,rival:string,record?:LiveMatchRecord,credit?:string) {
  if (!record || !credit || state.draft || state.last || state.tour?.active || !state.matchSeq ||
      record.matchId!==credit || record.scale!==CONVERGENCE_SCALE || record.setup.unifiedAlphaV1!==1 ||
      ![D23_CLUB_REVISIT_KERNEL,D23_PREMIUM_JOURNEY_REVISIT_KERNEL,D23_PREMIUM_SPORTING_JOURNEY_KERNEL,D23_VISION_JOURNEY_KERNEL,D23_PREMIUM_MASTERY_JOURNEY_KERNEL].some(kernel=>record.kernelVersion===kernel) ||
      record.setup.champion || record.setup.bo3Leg || record.setup.seq!==state.matchSeq ||
      record.slot!==`${state.athlete.createdAtMs}:delta:${state.matchSeq}` || record.setup.seed!==record.slot ||
      record.setup.rivalName!==rival || record.setup.clubRevisitV1?.club!==club || !admittedClubOrdinaryPair(record.setup) ||
      !canPrepareClubRevisit(state,club,rival)) return;
  return record;
}

export function veteranRematchPlan(record:LiveMatchRecord):MatchPlan {
  return record.changeover?.plan ?? (record.setup.styles.near==='attacking' ? 'net_pressure' :
    record.setup.styles.near==='defensive' ? 'patient_defense' : 'balanced');
}

/** Explicit on-demand verification, never an extra set or a write. */
export function reviewRematchScouting(record:LiveMatchRecord) {
  const replay=verifyLiveRecord(record);
  if(!replay.ok || !replay.points.length) return;
  const readout=summarizeLivePoints(replay.points);
  const own={alex:{contacts:0,glass:0},mateo:{contacts:0,glass:0}};
  for(const {events} of replay.points) for(const event of events) {
    if(event.kind!=='stroke'||event.incoming<=0||(event.actor!=='alex'&&event.actor!=='mateo')) continue;
    own[event.actor].contacts++;
    if(event.offGlass) own[event.actor].glass++;
  }
  return {readout,own,tacticalObservation:observeRivalResponses(replay.points),partner:record.setup.athletes[1].name,score:`${record.outcome.finalScore.gamesPlayer}–${record.outcome.finalScore.gamesOpponent}`,
    opening:record.setup.styles.near,changed:record.changeover?.plan};
}

export function RematchScouting({record,plan,select,t,ru}:{record:LiveMatchRecord;plan:MatchPlan;select:(plan:MatchPlan)=>void;t:T;ru:boolean}) {
  const [review,setReview]=useState<ReturnType<typeof reviewRematchScouting>>();
  const [read,setRead]=useState(false);
  const observed=record.setup.premiumJourneyV1===3;
  const advice=observed&&review?observedPressureAdvice(review.tacticalObservation,styleForPlan(plan)):undefined;
  const response=observed?advice:opponentResponse(review?.readout,styleForPlan(plan));
  const summary=observed?breakTacticalAdviceCopy(advice,t):opponentResponseCopy(review?.readout,styleForPlan(plan),t);
  const inconclusiveFacts=observed&&review&&!response?responseObservationCopy(review.tacticalObservation,t):undefined;
  return <div className="alpha-matchup" data-testid="wx-rematch-scouting">
    {!read ? <button type="button" className="x2-btn is-quiet" onClick={()=>{setReview(reviewRematchScouting(record));setRead(true);}}>
      {t('Review the last Live encounter','Разобрать последний живой сет')}</button> : !review ? <p role="status">{t('Previous encounter could not be verified. Your preparation is unchanged.','Не удалось проверить прошлый сет. Подготовка не изменилась.')}</p> : <>
      <p className="x2-small"><strong>{record.setup.rivalName} · {review.score}</strong>{' · '}{t('Verified previous set','Проверенный прошлый сет')}</p>
      <p className="x2-small">{t(`Your contacts: ${review.own.alex.contacts} · ${review.own.alex.glass} off glass`, `Ваши удары: ${review.own.alex.contacts} · от стекла: ${review.own.alex.glass}`)}<br/>
        {t(`${review.partner}: ${review.own.mateo.contacts} contacts · ${review.own.mateo.glass} off glass`,`${review.partner}: ударов ${review.own.mateo.contacts} · от стекла: ${review.own.mateo.glass}`)}</p>
      <p className="x2-small">{observed?t(`Opponent: ${review.readout.far.lobs} lob attempts · ${review.readout.far.frontCorners} short-corner attempts · ${review.readout.far.glassReturns} glass returns`, `Соперники: попытки свечей ${review.readout.far.lobs} · коротких углов ${review.readout.far.frontCorners} · от стекла ${review.readout.far.glassReturns}`)
        :t(`Opponent: ${review.readout.far.lobs} lobs · ${review.readout.far.frontCorners} short corners · ${review.readout.far.glassReturns} glass returns`, `Соперники: свечи ${review.readout.far.lobs} · короткие углы ${review.readout.far.frontCorners} · от стекла ${review.readout.far.glassReturns}`)}</p>
      {response && summary ? <div data-testid="wx-rematch-response"><p className="x2-small">{summary}<br/>{tacticalTradeoff(response.plan,t)}</p>
        <button type="button" className="x2-btn is-quiet" onClick={()=>select(response.plan)}>{t('Prepare with','Подготовить:')} {PLAN_LABELS[ru?'ru':'en'][response.plan]}</button></div> :
        <p className="x2-small">{inconclusiveFacts}{inconclusiveFacts&&<br/>}
          {t('No clear alternative to your selected plan from this set.','Этот сет не даёт явной альтернативы выбранному плану.')}</p>}
      <small>{t('Last encounter, not a prediction. Changing the plan does not start a match.','Это прошлый сет, не прогноз. Смена плана не запускает матч.')}</small>
    </>}
  </div>;
}

/** Only a credited, lost, protected club final at the presently eligible stage.
 * This exposes a prior receipt for optional review, never a new sporting law. */
export function titleRematchScoutingRecord(state:DeltaState,rival:string,record?:LiveMatchRecord,credit?:string) {
  const current=matchIntent(state,{kind:'title'});
  if (!current?.live || !current.champion || current.arenaEvent || current.rivalName!==rival ||
      state.draft || state.last || state.tour?.active || state.trialPartner || state.sportResearch ||
      state.archive?.mode!=='sport-stable' || !state.matchSeq || state.cleared>=FRONTIERS.length ||
      !record || !credit || record.matchId!==credit || record.scale!==CONVERGENCE_SCALE ||
      record.kernelVersion!=='live-kernel-convergence-side-v1' || !record.setup.champion || record.setup.bo3Leg ||
      record.setup.seq!==state.matchSeq || record.slot!==`${state.athlete.createdAtMs}:delta:${state.matchSeq}` ||
      record.setup.seed!==record.slot || record.setup.frontierIndex!==state.cleared ||
      record.setup.rivalName!==rival || FRONTIERS[state.cleared]?.champion.name!==rival ||
      record.outcome.winner!=='far' || record.outcome.finalScore.setsWonPlayer!==0 ||
      record.outcome.finalScore.setsWonOpponent!==1) return;
  return record;
}

export function titleOpeningPlan(record:LiveMatchRecord):MatchPlan {
  return record.setup.styles.near==='attacking'?'net_pressure':record.setup.styles.near==='defensive'?'patient_defense':'balanced';
}

/** Reuse the existing reloadable navigation hint; actual reservation remains
 * with the title-match authority, not with this review. */
export function titleRematchPreparationTarget(state:DeltaState,rival:string,record:LiveMatchRecord|undefined,credit:string|undefined,plan:MatchPlan,side=record?.setup.courtSideV1):PreparationTarget|undefined {
  if(!DELTA_PLANS.includes(plan)||!titleRematchScoutingRecord(state,rival,record,credit)) return;
  const target={career:state.athlete.createdAtMs,seq:state.matchSeq,frontier:state.cleared,rival,champion:true,plan,development:'live' as const,...(side==='left'||side==='right'?{side}:{})};
  if(preparationChoice(state,target,true)?.kind==='title')return target;
}

export function TitleRematchScouting({record,plan,select,t,ru}:{record:LiveMatchRecord;plan:MatchPlan;select:(plan:MatchPlan)=>void;t:T;ru:boolean}) {
  const [review,setReview]=useState<ReturnType<typeof reviewRematchScouting>>();
  const [opened,setOpened]=useState(false);
  const prior=titleOpeningPlan(record);
  const advice=review?observedPressureAdvice(review.tacticalObservation,record.setup.styles.near):undefined;
  const facts=review?(breakTacticalAdviceCopy(advice,t)??responseObservationCopy(review.tacticalObservation,t)):undefined;
  const labels=PLAN_LABELS[ru?'ru':'en'];
  return <div className="alpha-matchup" data-testid="wx-title-rematch-scouting">
    {!opened?<button type="button" className="x2-btn is-quiet" style={{minHeight:44}}
      onClick={()=>{setReview(reviewRematchScouting(record));setOpened(true);}}>
      {t('Review the lost title set','Разобрать проигранный титульный сет')}</button>:
      !review?<p role="status">{t('Previous title set could not be verified. Preparation is unchanged.','Не удалось проверить прошлый титульный сет. Подготовка не изменилась.')}</p>:<>
      <p className="x2-small"><strong>{record.setup.rivalName} · {review.score}</strong><br/>
        {t('Previous opening','Прошлый план')}: {labels[prior]}</p>
      <p className="x2-small">{facts??t('No clear pressure pattern from this set.','В этом сете нет явно выраженного давления.')}</p>
      <button type="button" className="x2-btn is-quiet" style={{minHeight:44}} data-testid="wx-title-rematch-keep"
        aria-pressed={plan===prior} onClick={()=>select(prior)}>{t('Keep previous','Оставить прежний')}: {labels[prior]}</button>
      {advice&&advice.plan!==prior&&<>
        <p className="x2-small">{tacticalTradeoff(advice.plan,t)}</p>
        <button type="button" className="x2-btn is-quiet" style={{minHeight:44}} data-testid="wx-title-rematch-alternative"
          aria-pressed={plan===advice.plan} onClick={()=>select(advice.plan)}>{t('Try','Попробовать')}: {labels[advice.plan]}</button></>}
      {!advice&&<p className="x2-small">{t('You can still choose another game plan above.','Другой план игры по-прежнему можно выбрать выше.')}</p>}
      <small>{t('Based on your previous final, not a prediction. No match starts until you play.','По вашему прошлому финалу, не прогноз. Матч не начнётся, пока вы не выберете игру.')}</small>
    </>}
  </div>;
}
