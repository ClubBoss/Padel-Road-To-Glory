import type { RpgState } from '../../lib/legacies/progression';
import { sportingWarmup, servedSportingWarmup } from '../livePractice/sportingWarmup';
import type { LoadedSetup } from '../livePractice/careerSetup';
import { matchIntent } from './waveX2Model';
import type { MatchPlan } from '../../core/match/rallyTrace';
import { breakTacticalAdviceCopy, observedPressureAdvice, opponentResponse, opponentResponseCopy, tacticalTradeoff } from '../livePractice/sportingAgency';
import { styleForPlan } from '../livePractice/sportingSetup';
import type { LiveMatchRecord } from '../liveSettlement/record';
import type { DeltaState } from '../w19/deltaEngine';
import { reviewClubLiveSet } from '../waveX3/LastSetReplay';
import { PLAN_LABELS } from './LivingPlans';
import { rematchScoutingRecord } from './RematchScouting';
import { developmentPreparationTarget } from './rematchPreparation';
import type { T } from './waveX2Model';

/** Same credited ordinary rival, never an earlier club or protected fixture.
 * The returned target is editable navigation, not a match reservation. */
export function resultCounterTarget(state:DeltaState, record:LiveMatchRecord|undefined, credit:string|undefined,
  plan:MatchPlan,side:'left'|'right'|undefined,postCrownLive:boolean) {
  if (!record || state.trialPartner || !rematchScoutingRecord(state,record.setup.rivalName,record,credit)) return;
  return developmentPreparationTarget(state,{rivalName:record.setup.rivalName,champion:false},'live',plan,side,postCrownLive);
}

export type CounterPressure = NonNullable<ReturnType<typeof opponentResponse>>['kind'];
export type CounterPracticeOffer = {loaded:LoadedSetup;plan:MatchPlan;pressure:CounterPressure};
export type CounterPracticeProjection = (plan:MatchPlan,pressure:CounterPressure)=>CounterPracticeOffer|undefined;

/** The live record's already reviewed response is an invitation to train, never an
 * automatic counter. Revalidate the same earned rematch and project today's build
 * without reserving a match. The ordinary kernel retains only legal served points. */
export function resultCounterPractice(state:DeltaState,rpg:RpgState,record:LiveMatchRecord|undefined,credit:string|undefined,
  plan:MatchPlan,pressure:CounterPressure,side:'left'|'right'|undefined,postCrownLive:boolean,a633:boolean|2,combinedA633:boolean|3=false,manualServiceCareerV1?:5|6):CounterPracticeOffer|undefined {
  // The record must belong to the same execution profile as today's route.
  const previousVersion=record?.setup.manualServiceCareerV1;
  if(!record || (previousVersion===5||previousVersion===6?previousVersion:undefined)!==manualServiceCareerV1 || (a633===2?2:a633?1:undefined)!==record.setup.a633CareerV1 || combinedA633!==(record.setup.premiumJourneyV1===3?3:record.setup.premiumJourneyV1===2))return;
  const target=resultCounterTarget(state,record,credit,plan,side,postCrownLive);
  if(!target)return;
  const intent=matchIntent(state,{kind:'ordinary',name:target.rival},postCrownLive);
  if(!intent || intent.rivalName!==target.rival)return;
  const load=sportingWarmup(state,rpg,intent,plan,target.side,record.setup.a633CareerV1===2?'a633-v2':a633?'a633':'ordinary',combinedA633,false,manualServiceCareerV1);
  if(!load)return;
  const loaded:LoadedSetup=!servedSportingWarmup(load.setup) ? {...load,sportingWarmupInitialFeed:pressure==='lobs'?'coverage':pressure==='short'||pressure==='glass'?'volley':'reach'}
    : {...load,sportingWarmupInitialFeed:'reach',sportingWarmupRole:pressure==='lobs'||pressure==='mixed'?'cover':'return'};
  return {loaded,plan,pressure};
}

export function counterPracticeNotice(offer:CounterPracticeOffer,t:T) {
  if(!servedSportingWarmup(offer.loaded.setup)) {
    return (offer.pressure==='lobs'?t('Rehearse a high ball with the deeper plan.', 'Отработайте высокий мяч с глубоким планом.')
      :offer.pressure==='short'||offer.pressure==='glass'?t('Rehearse a volley with the closer starting base.','Отработайте удар с лёта с более близкой стартовой позиции.')
      :t('Rehearse a serve return with the balanced plan.','Отработайте приём подачи со сбалансированным планом.'))
      +' '+t('Training feed, not a prediction or replay. No rewards.','Тренировочный мяч, не прогноз и не повтор. Без наград.');
  }
  return (offer.loaded.sportingWarmupRole==='cover'?t('Partner receives the practice serve; cover space in the selected plan.', 'Напарник принимает тренировочную подачу; страхуйте пространство с выбранным планом.')
    :t('Receive a legal practice serve with the selected plan.', 'Примите тренировочную подачу по правилам с выбранным планом.'))
    +' '+t('A new served rally, not a replay or guaranteed counter. No rewards.','Новый розыгрыш с подачи, не повтор и не гарантированный ответ. Без наград.');
}

/** Uses the verified replay already opened in Result, not another simulation. */
export function ResultCounterPreparation({live,review,open,practice,t,compact=false}:{live:LiveMatchRecord;
  review:NonNullable<ReturnType<typeof reviewClubLiveSet>>;open:(plan:MatchPlan,keyboard:boolean)=>void;
  practice?:{project:CounterPracticeProjection;start:(offer:CounterPracticeOffer,keyboard:boolean)=>void};t:T;compact?:boolean}) {
  const active=live.changeover ? styleForPlan(live.changeover.plan) : live.setup.styles.near;
  const observed=live.setup.premiumJourneyV1===3;
  const advice=observed?observedPressureAdvice(review.tacticalObservation,active):undefined;
  const legacy=observed?undefined:opponentResponse(review.readout,active);
  const suggestion=advice??legacy;
  const explanation=observed?breakTacticalAdviceCopy(advice,t):opponentResponseCopy(review.readout,active,t);
  if(!suggestion || !explanation) return null;
  // Keep existing available feeds only. Do not claim a lob rehearsal represents
  // a purely deep-corner pattern, or project a new sporting mechanic.
  const pressure:CounterPressure|undefined=legacy?.kind??(
    advice?.plan==='balanced'?'mixed':advice?.plan==='net_pressure'?'short':
      advice?.plan==='patient_defense'&&advice.evidence.lobs>=Math.ceil(advice.evidence.attempts/2)?'lobs':undefined);
  const offer=pressure?practice?.project(suggestion.plan,pressure):undefined;
  return <section data-testid="result-counter-preparation" className={compact ? 'result-counter-compact' : undefined}>
    {compact && advice && <>
      <div className="result-counter-heading"><span>Try this next</span><strong>{PLAN_LABELS.en[suggestion.plan]}</strong></div>
      {advice.plan === 'balanced' ? <p>{advice.deep.pressureRallies} rallies with difficult deep-ball replies · {advice.short.pressureRallies} with difficult short-ball replies.</p>
        : <div className="result-counter-fact">
          <b>{advice.evidence.pressure}/{advice.evidence.attempts}</b>
          <span>{advice.plan === 'patient_defense' ? 'Deep/lob attempts' : 'Short-ball attempts'}: difficult reply or no return
          <small>{advice.evidence.intercepted} met before bounce</small></span>
        </div>}
      <p>{tacticalTradeoff(suggestion.plan,t)}</p>
      <p className="result-counter-caveat">Observed this set · Not a prediction.</p>
    </>}
    {(!compact || !advice) && <>
    <strong>{t('Try a different response','Попробовать другой ответ в следующем сете')}</strong>
    <p>{explanation}<br/>{tacticalTradeoff(suggestion.plan,t)}</p>
    <p className="x2-small">{t('Observed this set · Not a prediction.','По контактам в этом сете, не прогноз победы. Ваш атлет и экипировка сохраняются.')}</p>
    </>}
    <button type="button" className={compact ? "x2-btn is-gold" : "x2-btn is-quiet"} style={{minHeight:44,width:'100%',whiteSpace:'normal'}} data-testid="result-counter-prepare-button"
      onClick={event=>open(suggestion.plan,event.detail===0)}>
      {compact && advice ? `Prepare vs ${live.setup.rivalName}` : t(`Prepare vs ${live.setup.rivalName}: ${PLAN_LABELS.en[suggestion.plan]}`,`Подготовиться к ${live.setup.rivalName}: ${PLAN_LABELS.ru[suggestion.plan]}`)}
    </button>
    {offer && practice && pressure && <button type="button" className="x2-btn is-quiet" style={{minHeight:44,width:'100%',whiteSpace:'normal'}} data-testid="result-counter-practice-button"
      onClick={event=>{const current=practice.project(suggestion.plan,pressure);if(current)practice.start(current,event.detail===0);}}>
      {t('Rehearse with my athlete', 'Отработать этот план своим атлетом')}
    </button>}
    <small style={{display:'block'}}>{compact ? (offer ? 'Current kit · No practice rewards. Back to Matchday.' : 'No match starts yet.') : offer ? t('Your current kit · No practice rewards. Back to Matchday when ready.','Подготовьтесь сейчас или потренируйтесь и вернитесь к той же подготовке. Начало сета остаётся за вами.') : t('Opens Matchday; you still choose when to play.','Откроет подготовку; начало сета остаётся за вами.')}</small>
  </section>;
}
