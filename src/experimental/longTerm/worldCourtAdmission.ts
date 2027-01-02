import {comparableByIdentity,comparablePairs,COMPARABLE_WORLD_GATES} from './comparableRating';
import {isWholeCourt} from '../livePractice/wholeCourt';
import {DELTA_ARENA_RIVALS} from '../w19/deltaEngine';
import {FRONTIERS} from '../w181/idleBattlerEngine';
import {admittedClubOrdinaryPair} from '../road8/clubRevisit';
import {validWorldCourtProfile,worldCourtPolicy,type WorldCourtProfileV1} from './worldCourtProfile';
import type {PrimaryAxes} from '../../core/types';
import {npcPopulation} from './npcWorld';

export const hasWorldCourtMark=(v:unknown):boolean=>Boolean(v&&typeof v==='object'&&Object.hasOwn(v,'worldCourtV1'));
type Target={wholeCourtV1?:1;manualServiceCareerV1?:unknown;frontierIndex:number;rivalName:string;champion?:boolean;bo3Leg?:unknown;clubRevisitV1?:unknown;arenaEvent?:unknown;arenaElite?:unknown;
 comparableRatingV1?:1;comparableEconomyV1?:unknown;worldCourtV1?:WorldCourtProfileV1;worldLadderV1?:1|unknown;rankedCupEventV1?:{format:string;ordinal:number;leg:0|1;rivalId:string};premiumJourneyV1?:number;
 a633CareerV1?:number;staminaCareerV1?:number;opponentPolicyV1?:{version:number;far:readonly string[]};seq?:number;seed?:string;
 rivalAxes?:PrimaryAxes;rivalStyleKind?:string;athletes?:readonly {id:string;name:string;permanent:PrimaryAxes;effective:PrimaryAxes}[]};
const axes=(a:PrimaryAxes,b:PrimaryAxes)=>a.power===b.power&&a.agility===b.agility&&a.control===b.control;
export const worldCourtStyleKind=(p:WorldCourtProfileV1)=>p.style==='power'?'net_crushers':p.style==='agility'?'glass_retrievers':'all_round';
/** Explicit generated National/World sporting law only; ordinary and protected roster paths stay untouched. */
export function admittedWorldCourtPair(t:Target,identity?:string):boolean{
 const p=t.worldCourtV1,m=t.rankedCupEventV1,rankedOrdinary=t.worldLadderV1===1;
 if(!p||(!rankedOrdinary&&!m)||Object.hasOwn(t,'worldLadderV1')&&!rankedOrdinary||!validWorldCourtProfile(p,identity??p.identity)||t.rivalName!==p.name||(!rankedOrdinary&&m?.rivalId!==p.pairId)||
  (t.comparableRatingV1===1&&rankedOrdinary?(!FRONTIERS[t.frontierIndex]||!comparableByIdentity(p.identity,p.pairId)):t.frontierIndex!==FRONTIERS.length-1)||t.champion!==false||t.bo3Leg!==undefined||
  Object.hasOwn(t,'clubRevisitV1')||t.arenaEvent||t.arenaElite||Object.hasOwn(t,'rankedEventV1')||
  t.premiumJourneyV1!==3||t.a633CareerV1!==2||t.staminaCareerV1!==1||
  (rankedOrdinary?Object.hasOwn(t,'rankedCupEventV1')||p.week!==20||Object.hasOwn(t,'callV1'):!m||Object.keys(m).length!==4||!Number.isSafeInteger(m.ordinal)||m.ordinal<1||(m.leg!==0&&m.leg!==1)||!(m.format==='cup-national-v1'&&p.rating>=96&&p.rating<108||m.format==='cup-world-v1'&&p.rating>=108||(m.format==='cup-regional-v1'||m.format==='cup-v1')&&t.comparableRatingV1===1&&t.comparableEconomyV1===3&&p.week===20&&comparablePairs(p.identity,COMPARABLE_WORLD_GATES[m.format==='cup-v1'?'open':'regional']).some(x=>x.id===p.pairId))))return false;
 const wanted=worldCourtPolicy(p),policy=t.opponentPolicyV1;
 if(!policy||policy.version!==1||policy.far.length!==2||policy.far.some((v,i)=>v!==wanted.far[i]))return false;
 if(t.seed!==undefined&&t.seed!==p.identity+':delta:'+t.seq)return false;
 if(t.rivalAxes&&!axes(t.rivalAxes,p.axes))return false;
 if(t.rivalStyleKind!==undefined&&t.rivalStyleKind!==worldCourtStyleKind(p))return false;
 if(t.athletes){
  const names=p.name.split(' & '),far=t.athletes.slice(2);
  if(names.length!==2||far.length!==2||far.some((v,i)=>v.id!==(i===0?'rival_a':'rival_b')||v.name!==names[i]||!axes(v.permanent,p.axes)||!axes(v.effective,p.axes)))return false;
 }
 return true;
}
/** A title final of its own club, or a cup pair after the Crown, on the whole court only. */
const wholeChampion=(t:Target):boolean=>isWholeCourt(t)&&(FRONTIERS[t.frontierIndex]?.champion.name===t.rivalName||
 t.frontierIndex===FRONTIERS.length-1&&Object.values(DELTA_ARENA_RIVALS).some(p=>p.name===t.rivalName));
export function admittedSportingPair(t:Target):boolean{
 if(Object.hasOwn(t,'worldLadderV1')&&!hasWorldCourtMark(t))return false;
 if(t.champion===true)return wholeChampion(t);
 return hasWorldCourtMark(t)?admittedWorldCourtPair(t):admittedClubOrdinaryPair(t as Parameters<typeof admittedClubOrdinaryPair>[0]);
}
export type WorldCourtHistoryV1=Readonly<Record<string,Readonly<{played:number;won:number}>>>;
export function validWorldCourtHistory(raw:unknown,identity:string):raw is WorldCourtHistoryV1{
 if(!raw||typeof raw!=='object'||Array.isArray(raw)||!Object.keys(raw).length)return false;
 const allowed=new Set(npcPopulation(identity).filter(p=>!p.authored).map(p=>p.id));
 return Object.entries(raw).every(([id,row])=>allowed.has(id)&&row&&typeof row==='object'&&Object.keys(row).length===2&&
   Number.isSafeInteger(row.played)&&row.played>0&&Number.isSafeInteger(row.won)&&row.won>=0&&row.won<=row.played);
}
