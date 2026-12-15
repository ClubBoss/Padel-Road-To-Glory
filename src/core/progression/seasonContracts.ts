import { CURRENT_PAYOUT_VERSION, ECONOMY, payoutSchedule } from '../../content/catalogs/economyConfig';
import { creditCash, isExpandedLedger } from '../economy/ledger';
import type { AthleteState } from '../types';

export const SEASON_CONTRACTS = [
  {id:'club_ambassador',name:'Club ambassador',description:'Complete all three fixtures, regardless of results.',cashCents:ECONOMY.seasonContract.club_ambassador},
  {id:'performance',name:'Performance deal',description:'Win at least two of the three fixtures.',cashCents:ECONOMY.seasonContract.performance},
  {id:'development',name:'Development grant',description:'Complete three training sessions after signing, plus all three fixtures.',cashCents:ECONOMY.seasonContract.development},
] as const;
export type SeasonContractId = typeof SEASON_CONTRACTS[number]['id'];
export interface SeasonContract { id: SeasonContractId; season: number; trainingAtSigning: number; payoutVersion?: number; }
export interface ContractResult { id: SeasonContractId; season: number; cashCents: number; payoutVersion?: number; }
export interface ContractProgress { active?: SeasonContract; last?: ContractResult; }
const definition = (id: unknown) => SEASON_CONTRACTS.find(c=>c.id===id);
export function contractSeason(state:AthleteState) { return Math.floor(state.league.totalPlayed/3)+1; }
export function contractOfferAvailable(state:AthleteState) {
  return state.careerStarted && state.league.totalPlayed>=3 && state.league.totalPlayed%3===0
    && !state.story.contracts?.active && !state.activeActivity && !state.activityQueue.length;
}
export function signSeasonContract(state:AthleteState,id:SeasonContractId):{state:AthleteState;error?:string}{
  if(!definition(id)||!contractOfferAvailable(state))return {state,error:'Contracts are available only before the first fixture of a new season.'};
  return {state:{...state,story:{...state.story,contracts:{...state.story.contracts,active:{id,payoutVersion:CURRENT_PAYOUT_VERSION,season:contractSeason(state),trainingAtSigning:state.story.completedTrainingSessions}}}}};
}
export function contractStatus(state:AthleteState) {
  const active=state.story.contracts?.active;
  if(!active)return undefined;
  const schedule=payoutSchedule(active.payoutVersion);
  if(!schedule)return undefined;
  const played=state.league.totalPlayed%3;
  const wins=played?state.league.results.slice(-played).filter(r=>r.match.winner==='player_pair').length:0;
  return {active,definition:{...definition(active.id)!,cashCents:schedule.seasonContract[active.id]},played,wins,training:Math.max(0,state.story.completedTrainingSessions-active.trainingAtSigning)};
}
/** Called once inside the existing atomic career match settlement, never by replay. */
export function settleSeasonContract(state:AthleteState):{state:AthleteState;reward?:ContractResult}{
  const active=state.story.contracts?.active;
  if(!active||state.league.totalPlayed%3!==0||active.season!==Math.floor(state.league.totalPlayed/3))return {state};
  const wins=state.league.results.slice(-3).filter(r=>r.match.winner==='player_pair').length;
  const completed=active.id==='club_ambassador'||(active.id==='performance'?wins>=2:state.story.completedTrainingSessions-active.trainingAtSigning>=3);
  const schedule = payoutSchedule(active.payoutVersion);
  if (!schedule) return { state };
  const reward:ContractResult={id:active.id,season:active.season,payoutVersion:active.payoutVersion,cashCents:completed?schedule.seasonContract[active.id]:0};
  const credited = creditCash(state.economy, reward.cashCents, 'season_contract:' + reward.season);
  if (isExpandedLedger(state.economy) && reward.cashCents > 0 && !credited.applied) return { state };
  const economy = credited.ledger;
  return {state:{...state,economy,story:{...state.story,contracts:{last:reward}}},reward};
}
export function validContractResult(raw:unknown,ordinal:number):raw is ContractResult{
  if(!raw||typeof raw!=='object')return false;
  const r=raw as ContractResult;const def=definition(r.id);
  const schedule=payoutSchedule(r.payoutVersion);
  return Boolean(def&&schedule&&Number.isSafeInteger(r.season)&&r.season>=2&&ordinal%3===2&&r.season===Math.floor(ordinal/3)+1&&(r.cashCents===schedule.seasonContract[r.id]||(r.id!=='club_ambassador'&&r.cashCents===0)));
}
export function validContractProgress(raw:unknown,state:AthleteState):raw is ContractProgress{
  if(!raw||typeof raw!=='object'||Array.isArray(raw))return false;
  const p=raw as ContractProgress;
  if(p.active!==undefined){
    const a=p.active;
    if(!a||!payoutSchedule(a.payoutVersion)||!definition(a.id)||a.season!==contractSeason(state)||a.season<2||!Number.isSafeInteger(a.trainingAtSigning)||a.trainingAtSigning<0||a.trainingAtSigning>state.story.completedTrainingSessions)return false;
  }
  if(p.last!==undefined){
    const r=p.last;
    if(!r||!validContractResult(r,r.season*3-1)||r.season>=contractSeason(state))return false;
    const receipt=state.league.results.find(x=>x.ordinal===r.season*3-1);
    if(receipt&&(!receipt.contractReward||JSON.stringify(receipt.contractReward)!==JSON.stringify(r)))return false;
  }
  return true;
}
