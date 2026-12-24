import type {RankedCupView,RankedCupAccess} from './RankedCupCard';
import type {RankedCupTier} from './rankedCup';
import type {LiveMatchRecord} from '../liveSettlement/record';
import {rankedCupLegFromRecord} from './rankedCupMark';

export type RankedCupFollowup=Readonly<{tier:RankedCupTier;rival:string}>;
type Input=Readonly<{last:RankedCupView['last'];blocked:boolean;record:LiveMatchRecord|undefined;
 credit:string|undefined;career:number;seq:number;accesses:Readonly<Partial<Record<RankedCupTier,RankedCupAccess>>>;
 available:(tier:RankedCupTier)=>boolean}>;
/** A settled cup is never resumed. This only chooses the next eligible entry
 * and its actual first opponent; no registration, reservation or advancement. */
export function rankedCupFollowup({last,blocked,record,credit,career,seq,accesses,available}:Input):RankedCupFollowup|undefined {
 if(blocked||!last||!record||record.matchId!==credit||record.setup.seq!==seq||
    record.slot!==`${career}:delta:${seq}`||record.setup.seed!==record.slot)return;
 const tier=last.tier??'open',format=tier==='open'?'cup-v1':`cup-${tier}-v1`;
 const mark=record.setup.rankedCupEventV1,leg=rankedCupLegFromRecord(record,record.outcome),latest=last.playerLegs.at(-1);
 if(!leg||!latest||mark?.format!==format||leg.eventOrdinal!==last.ordinal||leg.legIndex!==last.playerLegs.length-1||
    leg.rivalId!==latest.rivalId||leg.won!==latest.won||leg.gamesFor!==latest.gamesFor||leg.gamesAgainst!==latest.gamesAgainst||
    !last.roster.some(p=>p.id===leg.rivalId&&p.name===record.setup.rivalName))return;
 const won=last.placement==='champion';
 if(won?last.playerLegs.length!==2||!last.playerLegs.every(l=>l.won):
    latest.won||last.placement!==(last.playerLegs.length===1?'semifinal':'runner-up'))return;
 const next=won?({open:'regional',regional:'national',national:'world',world:undefined} as const)[tier]:tier;
 if(!next||!available(next))return;
 const access=accesses[next];
 const rival=access?.ready?access.roster[0]?.name:undefined;
 return rival?{tier:next,rival}:undefined;
}
export type RankedPriorPoint=Readonly<{rival:string;title:string;ru:boolean}>;

export type RankedCupPreparation=RankedCupFollowup&Readonly<{techniquesAvailable:boolean;prepare:(section:import('./rankedEntryPreparation').RankedEntrySection,keyboard:boolean,priorPoint?:RankedPriorPoint)=>void}>;
