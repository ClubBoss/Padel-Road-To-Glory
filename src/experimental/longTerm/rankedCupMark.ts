import {comparablePairs,COMPARABLE_WORLD_GATES} from './comparableRating';
import {hasWorldCourtMark} from './worldCourtAdmission';
import {validWorldCourtProfile,type WorldCourtProfileV1} from './worldCourtProfile';
import {canonicalJson} from '../liveSettlement/digest';
import {authoredRivalPair} from '../livePractice/npcSportingIdentity';
import {FRONTIERS} from '../w181/idleBattlerEngine';
import {readClubRevisitMark} from '../road8/clubRevisit';
import type {LiveMatchRecord,LiveOutcome} from '../liveSettlement/record';

export type RankedCupMark=Readonly<{format:'cup-v1'|'cup-regional-v1'|'cup-national-v1'|'cup-world-v1';ordinal:number;leg:0|1;rivalId:string}>;
export const hasRankedCupMark=(value:unknown):boolean=>Boolean(value&&typeof value==='object'&&Object.hasOwn(value,'rankedCupEventV1'));
type CupTarget={rivalName:string;seq:number;clubRevisitV1?:unknown;worldCourtV1?:WorldCourtProfileV1;comparableRatingV1?:1;comparableEconomyV1?:unknown};
type CupBinding={ordinal:number;leg:0|1;rivalId:string;rivalName:string;expectedSeq:number;revisitClub?:number;worldProfile?:WorldCourtProfileV1};
function validCupMark(value:unknown,target:Pick<CupTarget,'rivalName'|'clubRevisitV1'|'worldCourtV1'|'comparableRatingV1'|'comparableEconomyV1'>):value is RankedCupMark{
 if(!value||typeof value!=='object'||Array.isArray(value))return false;
 const m=value as RankedCupMark, pair=authoredRivalPair(target.rivalName)?.[0];
 if(m.format==='cup-national-v1'||m.format==='cup-world-v1'||(m.format==='cup-regional-v1'||m.format==='cup-v1')&&hasWorldCourtMark(target)){
  const p=target.worldCourtV1;
  return Object.keys(m).length===4&&['format','ordinal','leg','rivalId'].every(k=>Object.hasOwn(m,k))&&Number.isSafeInteger(m.ordinal)&&m.ordinal>0&&(m.leg===0||m.leg===1)&&
   !!p&&validWorldCourtProfile(p,p.identity)&&p.name===target.rivalName&&p.pairId===m.rivalId&&!Object.hasOwn(target,'clubRevisitV1')&&
   (m.format==='cup-national-v1'?p.rating>=96&&p.rating<108:m.format==='cup-world-v1'?p.rating>=108:target.comparableRatingV1===1&&target.comparableEconomyV1===3&&p.week===20&&comparablePairs(p.identity,COMPARABLE_WORLD_GATES[m.format==='cup-v1'?'open':'regional']).some(x=>x.id===p.pairId));
 }
 if(hasWorldCourtMark(target))return false;
 if(Object.keys(m).length!==4||!['format','ordinal','leg','rivalId'].every(k=>Object.hasOwn(m,k))||
  (m.format!=='cup-v1'&&m.format!=='cup-regional-v1')||!Number.isSafeInteger(m.ordinal)||m.ordinal<1||(m.leg!==0&&m.leg!==1)||
  !pair||pair.role!=='ordinary'||pair.pairId!==m.rivalId)return false;
 if(m.format==='cup-regional-v1'){
  const revisit=readClubRevisitMark(target.clubRevisitV1);
  return !!revisit&&pair.clubId===FRONTIERS[revisit.club]?.id;
 }
 if(m.leg===0)return target.rivalName==='Bruno & Alba'&&!Object.hasOwn(target,'clubRevisitV1');
 if(!Object.hasOwn(target,'clubRevisitV1'))return target.rivalName==='Santi & Clara';
 const revisit=readClubRevisitMark(target.clubRevisitV1);
 return !!revisit&&pair.clubId===FRONTIERS[revisit.club]?.id;
}
export function rankedCupMatchesBinding(mark:unknown,binding:CupBinding|undefined,target:CupTarget,tier: 'open'|'regional'|'national'|'world'='open'){
 return !!binding&&validCupMark(mark,target)&&mark.format===(tier==='world'?'cup-world-v1':tier==='national'?'cup-national-v1':tier==='regional'?'cup-regional-v1':'cup-v1')&&target.rivalName===binding.rivalName&&target.seq===binding.expectedSeq&&
 mark.ordinal===binding.ordinal&&mark.leg===binding.leg&&mark.rivalId===binding.rivalId&&
 (binding.worldProfile?canonicalJson(binding.worldProfile)===canonicalJson(target.worldCourtV1):!hasWorldCourtMark(target))&&
 (binding.revisitClub===undefined?!Object.hasOwn(target,'clubRevisitV1'):readClubRevisitMark(target.clubRevisitV1)?.club===binding.revisitClub);
}
export function validRankedCupShape(setup:{rankedCupEventV1?:RankedCupMark;premiumJourneyV1?:number;primeSportV1?:number;a633CareerV1?:number;frontierIndex:number;
 champion:boolean;clubRevisitV1?:unknown;bo3Leg?:unknown;rivalName:string;worldCourtV1?:WorldCourtProfileV1;comparableRatingV1?:1;comparableEconomyV1?:unknown;}){
 return !hasRankedCupMark(setup)||Boolean(!Object.hasOwn(setup,'rankedEventV1')&&setup.premiumJourneyV1===3&&setup.primeSportV1===3&&setup.a633CareerV1===2&&
  setup.frontierIndex===FRONTIERS.length-1&&setup.champion===false&&setup.bo3Leg===undefined&&validCupMark(setup.rankedCupEventV1,setup));
}
export function rankedCupLegFromRecord(record:LiveMatchRecord,outcome:LiveOutcome){
 const m=record.setup.rankedCupEventV1;
 if(!m||!validRankedCupShape(record.setup))return;
 return {eventOrdinal:m.ordinal,legIndex:m.leg,rivalId:m.rivalId,seq:record.setup.seq,matchId:record.matchId,won:outcome.winner==='near',
  gamesFor:outcome.finalScore.gamesPlayer,gamesAgainst:outcome.finalScore.gamesOpponent,setupDigest:record.setupDigest};
}
