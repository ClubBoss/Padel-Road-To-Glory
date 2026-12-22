import {authoredRivalPair} from '../livePractice/npcSportingIdentity';
import {FRONTIERS} from '../w181/idleBattlerEngine';
import {readClubRevisitMark} from '../road8/clubRevisit';
import type {LiveMatchRecord,LiveOutcome} from '../liveSettlement/record';

export type RankedCupMark=Readonly<{format:'cup-v1'|'cup-regional-v1';ordinal:number;leg:0|1;rivalId:string}>;
export const hasRankedCupMark=(value:unknown):boolean=>Boolean(value&&typeof value==='object'&&Object.hasOwn(value,'rankedCupEventV1'));
type CupTarget={rivalName:string;seq:number;clubRevisitV1?:unknown};
type CupBinding={ordinal:number;leg:0|1;rivalId:string;rivalName:string;expectedSeq:number;revisitClub?:number};
function validCupMark(value:unknown,target:Pick<CupTarget,'rivalName'|'clubRevisitV1'>):value is RankedCupMark{
 if(!value||typeof value!=='object'||Array.isArray(value))return false;
 const m=value as RankedCupMark, pair=authoredRivalPair(target.rivalName)?.[0];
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
export function rankedCupMatchesBinding(mark:unknown,binding:CupBinding|undefined,target:CupTarget,tier: 'open'|'regional'='open'){
 return !!binding&&validCupMark(mark,target)&&mark.format===(tier==='regional'?'cup-regional-v1':'cup-v1')&&target.rivalName===binding.rivalName&&target.seq===binding.expectedSeq&&
 mark.ordinal===binding.ordinal&&mark.leg===binding.leg&&mark.rivalId===binding.rivalId&&
 (binding.revisitClub===undefined?!Object.hasOwn(target,'clubRevisitV1'):readClubRevisitMark(target.clubRevisitV1)?.club===binding.revisitClub);
}
export function validRankedCupShape(setup:{rankedCupEventV1?:RankedCupMark;premiumJourneyV1?:number;primeSportV1?:number;a633CareerV1?:number;frontierIndex:number;
 champion:boolean;clubRevisitV1?:unknown;bo3Leg?:unknown;rivalName:string}){
 return !hasRankedCupMark(setup)||Boolean(!Object.hasOwn(setup,'rankedEventV1')&&setup.premiumJourneyV1===3&&setup.primeSportV1===3&&setup.a633CareerV1===2&&
  setup.frontierIndex===FRONTIERS.length-1&&setup.champion===false&&setup.bo3Leg===undefined&&validCupMark(setup.rankedCupEventV1,setup));
}
export function rankedCupLegFromRecord(record:LiveMatchRecord,outcome:LiveOutcome){
 const m=record.setup.rankedCupEventV1;
 if(!m||!validRankedCupShape(record.setup))return;
 return {eventOrdinal:m.ordinal,legIndex:m.leg,rivalId:m.rivalId,seq:record.setup.seq,matchId:record.matchId,won:outcome.winner==='near',
  gamesFor:outcome.finalScore.gamesPlayer,gamesAgainst:outcome.finalScore.gamesOpponent,setupDigest:record.setupDigest};
}
