/** Owner-only unified rating road: read-only view of the authenticated career, never a second progress authority. */
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { ordinaryRoster } from '../liveSettlement/threePairRoster';
import { authoredRivalPair } from '../livePractice/npcSportingIdentity';
import type { CandidateSave } from '../liveSettlement/candidateSave';
import { canStartRankedCup, canStartRankedWorld, leagueOpen } from '../liveSettlement/candidateCareer';
import { worldRatingGate } from '../liveSettlement/ratingLedger';
import { roadEntryBlock } from './preCrownRoad';
import { leagueRoad } from './rankedWorld';
import {titleGates,isWorldRatingLaw} from '../liveSettlement/ratingLaws';
const TIERS=['open','regional','national','world'] as const;
export function unifiedRatingRoad(save: CandidateSave) {
  const ledger=save.ratingV1;
  if(!ledger||!isWorldRatingLaw(ledger.law))return;
  const met=FRONTIERS.map(()=>new Map<string,{played:number;won:number}>());
  let club=0;
  for(const e of ledger.log){
    if(club>=FRONTIERS.length) break;
    if(e.t!=='match')continue;
    const row=met[club]!.get(e.rival)??{played:0,won:0};
    met[club]!.set(e.rival,{played:row.played+1,won:row.won+Number(e.won)});
    if(e.kind==='title'&&e.won)club++;
  }
  const clubs=FRONTIERS.map((f,i)=>({id:f.id,earned:club>i,current:club===i,
    pairs:[...ordinaryRoster(i,true),f.champion].map(p=>{const m=met[i]!.get(p.name)??{played:0,won:0};return {id:authoredRivalPair(p.name)?.[0].pairId??`club:${p.name}`,name:p.name,...m,earned:m.won>0};})}));
  const cups=TIERS.map(id=>({id,earned:Boolean(save.rankedCupV1?.completed.some(e=>(e.tier??'open')===id&&e.legs.length===2&&e.legs.every(l=>l.won))),gate:worldRatingGate(ledger,id)!,eligible:canStartRankedCup(save,id)}));
  const cup=cups.find(c=>!c.earned),league={...leagueRoad(save.rankedWorldV1),open:leagueOpen(save),eligible:canStartRankedWorld(save)};
  const next=club<FRONTIERS.length?{id:FRONTIERS[club]!.id,have:ledger.rating,need:titleGates(ledger.law)[club]!,available:!roadEntryBlock(save.delta,'title',ledger.rating,titleGates(ledger.law))}:cup?{id:cup.id,have:cup.gate.have,need:cup.gate.need,available:cup.eligible}:undefined;
  return {rating:ledger.rating,next,clubs,cups,league};
}
