import {authoredRivalPair} from '../livePractice/npcSportingIdentity';
import {FRONTIERS} from '../w181/idleBattlerEngine';
import type {LiveMatchRecord,LiveOutcome} from '../liveSettlement/record';

export type RankedEventMark=Readonly<{ordinal:number;leg:0|1;rivalId:string}>;
const roster=['Bruno & Alba','Santi & Clara'] as const;
export const hasRankedEventMark=(value:unknown):boolean=>Boolean(value&&typeof value==='object'&&Object.hasOwn(value,'rankedEventV1'));
export function validRankedEventMark(value:unknown,rivalName:string):value is RankedEventMark{
 if(!value||typeof value!=='object'||Array.isArray(value))return false;
 const m=value as RankedEventMark;
 return Object.keys(m).length===3&&['ordinal','leg','rivalId'].every(k=>Object.hasOwn(m,k))&&
  Number.isSafeInteger(m.ordinal)&&m.ordinal>0&&(m.leg===0||m.leg===1)&&rivalName===roster[m.leg]&&
  authoredRivalPair(rivalName)?.[0].pairId===m.rivalId;
}
export function rankedEventMatchesBinding(mark:unknown, binding:{ordinal:number;leg:0|1;rivalId:string;rivalName:string;expectedSeq:number}|undefined,
 target:{rivalName:string;seq:number}){
 return !!binding&&validRankedEventMark(mark,target.rivalName)&&target.rivalName===binding.rivalName&&target.seq===binding.expectedSeq&&
 mark.ordinal===binding.ordinal&&mark.leg===binding.leg&&mark.rivalId===binding.rivalId;
}
export function validRankedMatchShape(setup:{rankedEventV1?:RankedEventMark;premiumJourneyV1?:number;primeSportV1?:number;a633CareerV1?:number;frontierIndex:number;
 champion:boolean;clubRevisitV1?:unknown;bo3Leg?:unknown;rivalName:string}){
 return !hasRankedEventMark(setup)||Boolean(setup.premiumJourneyV1===3&&setup.primeSportV1===3&&setup.a633CareerV1===2&&
  setup.frontierIndex===FRONTIERS.length-1&&setup.champion===false&&!Object.hasOwn(setup,'clubRevisitV1')&&setup.bo3Leg===undefined&&
  validRankedEventMark(setup.rankedEventV1,setup.rivalName));
}
export function rankedLegFromRecord(record:LiveMatchRecord,outcome:LiveOutcome){
 const m=record.setup.rankedEventV1;
 if(!m||!validRankedMatchShape(record.setup))return;
 return {eventOrdinal:m.ordinal,legIndex:m.leg,rivalId:m.rivalId,seq:record.setup.seq,matchId:record.matchId,won:outcome.winner==='near',
  gamesFor:outcome.finalScore.gamesPlayer,gamesAgainst:outcome.finalScore.gamesOpponent,setupDigest:record.setupDigest};
}
