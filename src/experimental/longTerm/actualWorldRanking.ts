import { hash, mulberry, npcPopulation, npcRating } from './npcWorld';
import { POINTS, RANK_WEEKS, SEASON_WEEKS, WARMUP_WEEKS, simulateWorldBracket, worldCircuitDraws } from './worldAscent';
import { RANKED_PLAYER, rankedEventResult, type RankedPlayerLeg, type RankedWorldV1 } from './rankedWorld';
import { rankedCupResult, type RankedCupV1 } from './rankedCup';

/** TEST comparison only: player points come from finished local competition placements, while the entire
 * independent NPC circuit uses its own simulated draws. No seeded player entrant, fabricated title, stat,
 * reward or admission token. Higher actual competition tiers must be admitted separately. */
export type ActualRankedCycle=Readonly<{
  format:'mini'|'cup';ordinal:number;seq:number;placement:string;points:number;tier?:'regional'|'national'|'world';/** The division of the World League. */div?:1|2|3;
}>;
/** A division is worth what an event of the world tour of that size is worth. */
export const LEAGUE_POINTS={3:'national',2:'tour',1:'major'} as const;
export type ActualStanding=Readonly<{id:string;name:string;points:number;npcSimulated:boolean;authored?:boolean}>;
export type ActualWorldRanking=Readonly<{
  test:true;npcSimulated:true;cycles:number;rank:number;points:number;bestRank:number;cyclesAtOne:number;
  ranking:readonly ActualStanding[];seasonRank:number|null;seasonStandings:readonly ActualStanding[];
  season:number;seasonCycle:number;last:ActualRankedCycle;/** Every verified finished event, for the personal list. */events:readonly ActualRankedCycle[];
}>;

type CycleRecord=Readonly<{cycle:ActualRankedCycle;startSeq:number;legs:readonly RankedPlayerLeg[]}>;
/** Authority already validated the receipts. The projection additionally rejects any duplicate/overlapping
 * completed events so a repeated reference cannot ever generate another player scoring cycle. */
export function actualRankedCycles(mini:RankedWorldV1|undefined,cup:RankedCupV1|undefined,identity:string):readonly ActualRankedCycle[]|undefined {
  if(!identity||mini&&mini.identity!==identity||cup&&cup.identity!==identity)return;
  const records:CycleRecord[]=[];
  for(const [index,event] of (mini?.completed??[]).entries()){
    if(event.legs.length!==2)return;
    const result=rankedEventResult(identity,event,index),player=result.table.find(row=>row.id===RANKED_PLAYER);
    if(!player||player.rank<1||player.rank>3)return;
    const shared=result.table.filter(row=>row.rank===player.rank).length>1;
    const stage=player.rank===1?4:player.rank===2?3:2;
    records.push({cycle:{format:'mini',ordinal:event.ordinal,seq:event.legs[1].seq,
      placement:`place-${player.rank}${shared?'-shared':''}`,points:POINTS[event.div?LEAGUE_POINTS[event.div]:'club'][stage]!,...(event.div?{div:event.div}:{})},startSeq:event.startedSeq,legs:event.legs});
  }
  for(const [index,event] of (cup?.completed??[]).entries()){
    const qualification=mini?.completed.find(m=>m.ordinal===event.qualifiedBy);
    if(event.qualifiedBy!==0&&(!qualification||!qualification.legs.some(l=>l.won)||qualification.legs[1].seq>event.startedSeq))return;
    if(event.legs.length===1?event.legs[0]?.won!==false:event.legs.length!==2||event.legs[0]?.won!==true)return;
    if(event.tier==='regional'){
      const open=cup?.completed.slice(0,index).find(e=>e.ordinal===event.qualifiedOpenBy&&e.tier===undefined&&e.legs.length===2&&e.legs.every(l=>l.won));
      if(!open||open.legs[1]!.seq>event.startedSeq)return;
    }
    if(event.tier==='national'||event.tier==='world'){
      const required=event.tier==='national'?'regional':'national';
      const prior=cup?.completed.slice(0,index).find(e=>e.ordinal===event.qualifiedTierBy&&e.tier===required&&e.legs.length===2&&e.legs.every(l=>l.won));
      if(!prior||prior.legs[1]!.seq>event.startedSeq)return;
    }
    const result=rankedCupResult(identity,event,index);
    const stage=result.placement==='champion'?4:result.placement==='runner-up'?3:2;
    records.push({cycle:{format:'cup',ordinal:event.ordinal,seq:event.legs.at(-1)!.seq,placement:result.placement,
      points:POINTS[event.tier==='world'?'tour':event.tier??'open'][stage]!,...(event.tier?{tier:event.tier}:{})},startSeq:event.startedSeq,legs:event.legs});
  }
  records.sort((a,b)=>a.cycle.seq-b.cycle.seq);
  const ids=new Set<string>(),ordinals=new Set<string>();let previousSeq=0;
  for(const record of records){
    const key=record.cycle.format+':'+record.cycle.ordinal;
    if(ordinals.has(key)||record.startSeq<previousSeq||record.cycle.seq!==record.startSeq+record.legs.length)return;
    ordinals.add(key);
    for(const [index,leg] of record.legs.entries()){
      if(ids.has(leg.matchId)||leg.seq!==record.startSeq+index+1||leg.eventOrdinal!==record.cycle.ordinal)return;
      ids.add(leg.matchId);
    }
    previousSeq=record.cycle.seq;
  }
  return records.map(r=>r.cycle);
}

/** Every world period contains independent NPC-only results. Compare the player's actual earned placement
 * points to the rolling NPC points without ever inserting the player into an NPC bracket. */
export function actualWorldRanking(mini:RankedWorldV1|undefined,cup:RankedCupV1|undefined,identity:string):ActualWorldRanking|undefined{
  const cycles=actualRankedCycles(mini,cup,identity);
  return cycles?.length?project(cycles,identity):undefined;
}
/** The list the player enters with the Crown, before any event of their own: no points and the last place. */
export function worldStart(identity:string):Pick<ActualWorldRanking,'ranking'>|undefined{
  const list=project([],identity);
  return list&&{ranking:list.ranking};
}
function project(cycles:readonly ActualRankedCycle[],identity:string):ActualWorldRanking|undefined{
  const pairs=npcPopulation(identity),byId=new Map(pairs.map(p=>[p.id,p]));
  const npcIds=pairs.map(p=>p.id),ids=[...npcIds,RANKED_PLAYER];
  if(byId.size!==pairs.length||byId.has(RANKED_PLAYER)||pairs.length<80)return;
  const history=new Map(ids.map(id=>[id,[] as number[]]));
  const seasonPoints=new Map(ids.map(id=>[id,0]));
  const rolling=(id:string)=>history.get(id)!.slice(-RANK_WEEKS).reduce((sum,n)=>sum+n,0);
  const stable=(a:string,b:string)=>a<b?-1:a>b?1:0;
  const npcOrder=(w:number)=>[...npcIds].sort((a,b)=>rolling(b)-rolling(a)||npcRating(byId.get(b)!,w)-npcRating(byId.get(a)!,w)||stable(a,b));
  // No simulated athlete strength tie-break: equal-point NPCs precede the player conservatively.
  const rankingBy=(points:(id:string)=>number,w:number)=>[...ids].sort((a,b)=>points(b)-points(a)||
    (a===RANKED_PLAYER?1:b===RANKED_PLAYER?-1:npcRating(byId.get(b)!,w)-npcRating(byId.get(a)!,w)||stable(a,b)));
  let bestRank=ids.length,cyclesAtOne=0;
  const total=WARMUP_WEEKS+cycles.length;
  for(let w=0;w<total;w++){
    const playerCycle=cycles[w-WARMUP_WEEKS];
    const npcPoints=new Map<string,number>();
    const rnd=mulberry(hash(identity,'week',w));
    for(const [tier,draw] of worldCircuitDraws(npcOrder(w),w)){
      // Guard the invariant at the only NPC simulation boundary.
      if(draw.length!==16||draw.some(id=>!byId.has(id)))return;
      const bracket=simulateWorldBracket(draw,id=>npcRating(byId.get(id)!,w),rnd);
      for(const [id,stage] of bracket.reached)npcPoints.set(id,POINTS[tier][stage]!);
    }
    for(const id of ids){
      const points=id===RANKED_PLAYER?(playerCycle?.points??0):(npcPoints.get(id)??0);
      history.get(id)!.push(points);
      if(playerCycle)seasonPoints.set(id,seasonPoints.get(id)!+points);
    }
    if(playerCycle){
      const rank=rankingBy(rolling,w).indexOf(RANKED_PLAYER)+1;
      bestRank=Math.min(bestRank,rank);if(rank===1)cyclesAtOne++;
      if((w-WARMUP_WEEKS+1)%SEASON_WEEKS===0)for(const id of ids)seasonPoints.set(id,0);
    }
  }
  const standing=(id:string,points:number):ActualStanding=>{
    const npc=byId.get(id);
    return npc?{id,name:npc.name,points,npcSimulated:true,authored:npc.authored}:{id,name:'You',points,npcSimulated:false};
  };
  const seasonValue=(id:string)=>seasonPoints.get(id)!;
  const ranking=rankingBy(rolling,total-1).map(id=>standing(id,rolling(id)));
  const seasonStandings=rankingBy(seasonValue,total-1).map(id=>standing(id,seasonValue(id)));
  const seasonCycle=cycles.length%SEASON_WEEKS;
  return {test:true,npcSimulated:true,cycles:cycles.length,rank:ranking.findIndex(r=>r.id===RANKED_PLAYER)+1,
    points:rolling(RANKED_PLAYER),bestRank,cyclesAtOne,ranking,
    seasonRank:seasonCycle?seasonStandings.findIndex(r=>r.id===RANKED_PLAYER)+1:null,seasonStandings,
    season:Math.floor(cycles.length/SEASON_WEEKS)+1,seasonCycle,last:cycles.at(-1)!,events:cycles};
}
