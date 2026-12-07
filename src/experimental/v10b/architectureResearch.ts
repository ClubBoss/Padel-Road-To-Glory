import { debitCash } from '../../core/economy/ledger';
import type { PrimaryAxes } from '../../core/types';
import type { DeltaState } from '../w19/deltaEngine';
import { isFrame, type FrameId } from './catalog';

export type GearArchitecture = 'fixed' | 'individual' | 'fitting';
export type FrameRole = 'attack' | 'mobility' | 'placement' | 'all-court';
type Payment = 'cash' | 'pp';
export interface ArchitectureResearch {
  version: 1;
  kind: GearArchitecture;
  allowPP: boolean;
  investments: Partial<Record<FrameId | FrameRole, Payment[]>>;
}
export const FIT_LEVELS=[5,15,25] as const;
// Exactly the legacy cumulative cash curve at levels 5, 15, 25.
const cumulative=(level:number)=>Array.from({length:level},(_,i)=>500+180*i+35*i*i).reduce((a,b)=>a+b,0);
export const FIT_CASH=FIT_LEVELS.map((level,i)=>cumulative(level)-cumulative(FIT_LEVELS[i-1]??0));
export const FIT_PP=[26,52,76] as const;
export const ROLES:readonly FrameRole[]=['attack','mobility','placement','all-court'];
export function frameRole(item:FrameId):FrameRole {
  if(item==='overhead'||item==='club-drive'||item==='tour-drive')return 'attack';
  if(item==='kingfisher'||item==='sparrow')return 'mobility';
  if(item==='placement'||item==='club-touch'||item==='tour-touch')return 'placement';
  return 'all-court';
}
const keyFor=(a:ArchitectureResearch,item:FrameId)=>a.kind==='individual'?item:frameRole(item);
export function fitRank(s:DeltaState,item:FrameId):number {
  const a=s.equipment?.architecture;
  return a?.investments[keyFor(a,item)]?.length??0;
}
export function architectureSpend(a:ArchitectureResearch):{cash:number;pp:number;steps:number} {
  let cash=0,pp=0,steps=0;
  for(const list of Object.values(a.investments))for(const [i,payment] of (list??[]).entries()){
    if(payment==='cash')cash+=FIT_CASH[i]!;
    else pp+=FIT_PP[i]!;
    steps++;
  }
  return {cash,pp,steps};
}
/** Fresh research careers only; do not mutate any existing investment or imported save. */
export function enableArchitectureResearch(s:DeltaState,kind:GearArchitecture,allowPP=false):DeltaState {
  const e=s.equipment;
  if(!e||e.architecture||s.draft||s.matchSeq||s.gearLevel||s.pending||s.workshop||!s.world?.functional||
     e.cases.length||e.points||e.tradedPoints||e.purchases||e.owned.length!==1||e.owned[0]!=='borrowed'||
     !['fixed','individual','fitting'].includes(kind)||typeof allowPP!=='boolean'||kind==='fixed'&&allowPP)return s;
  return {...s,equipment:{...e,revision:e.revision+1,architecture:{version:1,kind,allowPP,investments:{}}}};
}
export function researchFitQuote(s:DeltaState,item:FrameId) {
  const a=s.equipment?.architecture;
  if(!a||a.kind==='fixed'||s.draft||!isFrame(item)||!s.equipment?.owned.includes(item))return null;
  const rank=fitRank(s,item);
  if(rank>=FIT_LEVELS.length||FIT_LEVELS[rank]!>15+10*s.cleared)return null;
  return {rank:rank+1,cash:FIT_CASH[rank]!,pp:FIT_PP[rank]!,allowPP:a.allowPP};
}
/** Same deterministic tier, either earned Cash or earned PP, never both. */
export function buyResearchFit(s:DeltaState,item:FrameId,revision:number,payment:Payment):DeltaState {
  const e=s.equipment,a=e?.architecture,q=researchFitQuote(s,item);
  if(!e||!a||!q||e.revision!==revision||e.equipped!==item||
     (payment!=='cash'&&payment!=='pp')||payment==='pp'&&(!q.allowPP||e.points<q.pp))return s;
  const key=keyFor(a,item);
  const architecture={...a,investments:{...a.investments,[key]:[...(a.investments[key]??[]),payment]}};
  if(payment==='pp')return {...s,equipment:{...e,architecture,points:e.points-q.pp,revision:e.revision+1}};
  const seq=s.txSeq+1;
  const debit=debitCash(s.athlete.economy,q.cash,'delta:'+seq+':research-fit');
  if(!debit.applied)return s;
  return {...s,txSeq:seq,athlete:{...s.athlete,economy:debit.ledger},equipment:{...e,architecture,revision:e.revision+1}};
}
/** All architectures share the same total raw bonus at a matching tier.
 * No new shot abilities; the actual engine consumes the three axes.
 * Fixed has no global bonus. C/D redistribute 50/25/25 by frame role.
 */
export function architectureBonus(s:DeltaState,item:FrameId):PrimaryAxes | undefined {
  const a=s.equipment?.architecture;
  if(!a)return undefined;
  const total=(FIT_LEVELS[fitRank(s,item)-1]??0)*.18;
  const role=frameRole(item);
  if(role==='all-court')return {power:total/3,agility:total/3,control:total/3};
  return {power:total*(role==='attack'?.5:.25),agility:total*(role==='mobility'?.5:.25),control:total*(role==='placement'?.5:.25)};
}
export function investedFrame(s:DeltaState,item:FrameId):boolean {
  return s.equipment?.architecture?.kind==='individual'&&fitRank(s,item)>0;
}
export function validArchitecture(s:DeltaState):boolean {
  const a=s.equipment?.architecture;
  if(a===undefined)return true;
  if(!a||a.version!==1||!s.world?.functional||s.gearLevel!==0||s.pending||s.workshop||
    !['fixed','individual','fitting'].includes(a.kind)||typeof a.allowPP!=='boolean'||
    !a.investments||typeof a.investments!=='object'||Array.isArray(a.investments))return false;
  const rows=Object.entries(a.investments);
  if(a.kind==='fixed'&&(rows.length||a.allowPP))return false;
  for(const [key,steps] of rows){
    if(a.kind==='individual'?(!isFrame(key)||!s.equipment!.owned.includes(key)):!ROLES.includes(key as FrameRole))return false;
    if(!Array.isArray(steps)||steps.length<1||steps.length>3||FIT_LEVELS[steps.length-1]!>15+10*s.cleared||
       steps.some(x=>x!=='cash'&&(x!=='pp'||!a.allowPP)))return false;
  }
  const spend=architectureSpend(a);
  return spend.cash<=s.athlete.economy.lifetimeSpentCents&&Number.isSafeInteger(spend.pp);
}
export function remainingFitSteps(s:DeltaState):number {
  const a=s.equipment?.architecture;
  if(!a||a.kind==='fixed')return 0;
  const keys=new Set(s.equipment!.owned.map(x=>keyFor(a,x)));
  return [...keys].reduce((sum,key)=>sum+3-(a.investments[key]?.length??0),0);
}
