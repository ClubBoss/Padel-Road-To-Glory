import { formatCashCents } from '../../core/economy/ledger';
import type { MatchPlan } from '../../core/match/rallyTrace';
import { brandOf, dealsOpen, TASKS, type TaskId } from '../careerWorld/life';
import { WORLD_PLAN } from '../careerWorld/planNames';
import type { IncState } from '../incrementalV02/state';
import { careerPartnerEligible } from '../v10d/career';
import type { DeltaState } from '../w19/deltaEngine';

export type ContractChallenge = Readonly<{ status:'active'|'ready'|'ended'; badge:string; title:string; detail:string; task:TaskId; have:number; need:number; left:number }>;
/** Read the existing contract; never start, extend, collect or promise a reward. */
export function contractChallenge(state:DeltaState,inc:IncState|undefined):ContractChallenge|undefined {
  const now=inc?.world?.deals?.now;
  if (!now || !dealsOpen(state) || now.from>state.matchSeq || (!now.end && now.by<=state.matchSeq)) return;
  const brand=brandOf(now.brand); if (!brand) return;
  const have=now.marks.length,need=now.need,left=Math.max(0,now.by-state.matchSeq),amount=formatCashCents(now.cents);
  const common={task:now.task,have,need,left};
  if(now.end==='kept')return {...common,status:'ready',badge:`${amount} ready`,title:'Sponsor reward ready',detail:`Collect ${amount} from ${brand.name}`};
  if(now.end==='missed')return {...common,status:'ended',badge:'Contract ended',title:'Contract ended',detail:`Review ${brand.name} · new offers`};
  return {...common,status:'active',badge:`${brand.name.split(' ')[0]} ${have}/${need}`,title:brand.name,detail:`${TASKS[now.task].say(need)} · ${left} set${left===1?'':'s'} left`};
}
/** Selects the newest earned, untried partner. Actual preparation remains the existing invite action. */
export function nextPartnerTrial(state:DeltaState,inc:IncState|undefined):'partner_sofia'|'partner_lucas'|undefined {
  if(!inc?.world || state.draft || state.tour?.active || state.trialPartner || !state.cleared)return;
  return (['partner_lucas','partner_sofia'] as const).find(id=>(id!=='partner_lucas'||state.cleared>=2) && careerPartnerEligible(state,id) && state.athlete.selectedPartnerId!==id && !state.athlete.story.pairHistory?.[id]?.played);
}
const planFor:Partial<Record<TaskId,MatchPlan>>={attack:'net_pressure',defend:'patient_defense',steady:'balanced'};
export function contractMatchHint(challenge:ContractChallenge,plan:MatchPlan):string|undefined {
  if(challenge.status!=='active')return;
  const required=planFor[challenge.task];
  return required ? `Sponsor ${challenge.have}/${challenge.need} · ${required===plan?`Win with ${WORLD_PLAN[required][0]}`:`Needs ${WORLD_PLAN[required][0]} wins`} · ${challenge.left} left`
    : `Sponsor ${challenge.have}/${challenge.need} · ${TASKS[challenge.task].say(challenge.need)} · ${challenge.left} left`;
}
