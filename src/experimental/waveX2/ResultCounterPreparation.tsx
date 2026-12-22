import type { MatchPlan } from '../../core/match/rallyTrace';
import { opponentResponse, opponentResponseCopy, tacticalTradeoff } from '../livePractice/sportingAgency';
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

/** Uses the verified replay already opened in Result, not another simulation. */
export function ResultCounterPreparation({live,review,open,t}:{live:LiveMatchRecord;
  review:NonNullable<ReturnType<typeof reviewClubLiveSet>>;open:(plan:MatchPlan,keyboard:boolean)=>void;t:T}) {
  const active=live.changeover ? styleForPlan(live.changeover.plan) : live.setup.styles.near;
  const suggestion=opponentResponse(review.readout,active);
  const explanation=opponentResponseCopy(review.readout,active,t);
  if(!suggestion || !explanation) return null;
  return <section data-testid="result-counter-preparation">
    <strong>{t('Try a different response next set','Попробовать другой ответ в следующем сете')}</strong>
    <p>{explanation}<br/>{tacticalTradeoff(suggestion.plan,t)}</p>
    <p className="x2-small">{t('Based on the contacts in this set, not a prediction of who wins. You keep your current athlete and equipment.','По контактам в этом сете, не прогноз победы. Ваш атлет и экипировка сохраняются.')}</p>
    <button type="button" className="x2-btn is-quiet" style={{minHeight:44}} data-testid="result-counter-prepare-button"
      onClick={event=>open(suggestion.plan,event.detail===0)}>
      {t(`Prepare vs ${live.setup.rivalName}: ${PLAN_LABELS.en[suggestion.plan]}`,`Подготовиться к ${live.setup.rivalName}: ${PLAN_LABELS.ru[suggestion.plan]}`)}
    </button>
    <small>{t('Opens Matchday; you still choose when to play.','Откроет подготовку; начало сета остаётся за вами.')}</small>
  </section>;
}
