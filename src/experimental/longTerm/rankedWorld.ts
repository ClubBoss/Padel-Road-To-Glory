import { authoredRivalPair } from '../livePractice/npcSportingIdentity';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { worldPairs, type CallPairV1 } from './callPair';
import { hash, mulberry, npcPopulation, npcRating, winChance } from './npcWorld';
import { WARMUP_WEEKS } from './worldAscent';

/** Isolated rank-only TEST: two genuinely settled player sets and one independent NPC-only projection.
 * No Cash, PP, gear, stats, real-world ranking or competition eligibility is granted here. */
export const RANKED_PLAYER='you';
export const RANKED_SEASON_EVENTS=20;
export type RankedPair=Readonly<{id:string;name:string}>;
export function rankedRoster():readonly [RankedPair,RankedPair] {
  const pairs=FRONTIERS.at(-1)!.ordinaryRivals.map(rival=>{
    const identity=authoredRivalPair(rival.name)?.[0];
    if(!identity)throw new Error('Ranked authored rival unavailable');
    return {id:identity.pairId,name:identity.pairName};
  });
  if(pairs.length!==2||pairs[0]!.id===pairs[1]!.id)throw new Error('Ranked initial roster must have two distinct pairs');
  return [pairs[0]!,pairs[1]!];
}

export type RankedPlayerLeg=Readonly<{
  eventOrdinal:number;legIndex:0|1;seq:number;matchId:string;rivalId:string;won:boolean;
  gamesFor:number;gamesAgainst:number;setupDigest:string;
}>;
/**
 * The World League as the last stage of the road (docs/world-road.md): three divisions, III to I, each against stronger pairs of the world.
 * An event with `div` belongs to it. Events without it are the first League against the two Arena regulars and stay as they were.
 */
export type LeagueDivision=1|2|3;
/** Set wins that carry the player out of a division. They add up over events and a defeat takes none away. */
export const DIVISION_WINS:Readonly<Record<LeagueDivision,number>>={3:8,2:10,1:12};
/** Places in the world, by strength, from which each division draws its two pairs. */
const DIVISION_BAND:Readonly<Record<LeagueDivision,readonly [number,number]>>={3:[16,32],2:[8,16],1:[0,8]};
export const isDivision=(x:unknown):x is LeagueDivision=>x===1||x===2||x===3;
const drawn=new Map<string,readonly [CallPairV1,CallPairV1]>();
/** The two pairs of one edition. The same career always meets the same ones, whoever wins. */
export function divisionPairs(identity:string,ordinal:number,div:LeagueDivision):readonly [CallPairV1,CallPairV1]{
  const key=`${identity}:${ordinal}:${div}`,old=drawn.get(key);if(old)return old;
  const week=WARMUP_WEEKS+ordinal,[from,to]=DIVISION_BAND[div];
  const band=[...worldPairs(identity)].sort((a,b)=>npcRating(b,week)-npcRating(a,week)||(a.id<b.id?-1:1)).slice(from,to);
  const at=(i:number):CallPairV1=>{const p=band[i%band.length]!;return {v:1,id:p.id,name:p.name,style:p.style};};
  const pairs=[at(2*ordinal),at(2*ordinal+1)] as const;
  if(drawn.size>200)drawn.clear();drawn.set(key,pairs);return pairs;
}
export type RankedEventState=Readonly<{ordinal:number;startedSeq:number;legs:readonly RankedPlayerLeg[];div?:LeagueDivision}>;
const eventRoster=(identity:string,event:Pick<RankedEventState,'ordinal'|'div'>):readonly [RankedPair,RankedPair]=>event.div?divisionPairs(identity,event.ordinal,event.div):rankedRoster();
export type LeagueRoad=Readonly<{/** The division that is played now, 0 when all three are won. */div:LeagueDivision|0;have:number;need:number}>;
/** Sets won in a division at any time: in finished events, in the one being played and in one that was left. */
export const divisionWins=(state:RankedWorldV1|undefined,div:LeagueDivision):number=>
  [...(state?.completed??[]),...(state?.cancelled??[]),...(state?.active?[state.active]:[])].filter(e=>e.div===div).reduce((n,e)=>n+e.legs.filter(l=>l.won).length,0);
/** How far the divisions are won. */
export function leagueRoad(state:RankedWorldV1|undefined):LeagueRoad{
  for(const div of [3,2,1] as const){
    const have=divisionWins(state,div);
    if(have<DIVISION_WINS[div])return {div,have,need:DIVISION_WINS[div]};
  }
  return {div:0,have:DIVISION_WINS[1],need:DIVISION_WINS[1]};
}
export type RankedEventReceipt=RankedEventState&Readonly<{legs:readonly [RankedPlayerLeg,RankedPlayerLeg]}>;
export type RankedWorldV1=Readonly<{
  v:1;identity:string;nextOrdinal:number;completed:readonly RankedEventReceipt[];
  cancelled:readonly RankedEventState[];active?:RankedEventState;
}>;
export type RankedWorldEvidence=Readonly<{identity:string;matchSeq:number;wins:string;earnedSets:readonly string[]}>;
export type RankedEventBinding=Readonly<{ordinal:number;leg:0|1;rivalId:string;rivalName:string;expectedSeq:number;div?:LeagueDivision;call?:CallPairV1}>;
const int=(x:unknown,min=0):x is number=>typeof x==='number'&&Number.isSafeInteger(x)&&x>=min;
const shape=(x:unknown,keys:readonly string[]):x is Record<string,unknown>=>!!x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const digest=(x:unknown):x is string=>typeof x==='string'&&/^[a-f0-9]{14}$/.test(x);
// Same terminal law as core validShortSet: win by two at four games or more,
 // with a tiebreak at 4–4. No early or impossible final score is a receipt.
const winningGames=(loser:number)=>loser<3?4:5;
export const rankedTerminalScoreValid=(a:unknown,b:unknown,won:unknown)=>int(a)&&int(b)&&typeof won==='boolean'&&
  (won?b<=4&&a===winningGames(b):a<=4&&b===winningGames(a));

export function rankedEventBinding(state:RankedWorldV1|undefined):RankedEventBinding|undefined{
  const event=state?.active;if(!event||event.legs.length>1)return;
  const leg=event.legs.length as 0|1,pair=eventRoster(state.identity,event)[leg];
  return {ordinal:event.ordinal,leg,rivalId:pair.id,rivalName:pair.name,expectedSeq:event.startedSeq+leg+1,
    ...(event.div?{div:event.div,call:divisionPairs(state.identity,event.ordinal,event.div)[leg]}:{})};
}
export function expectedRankedRival(state:RankedWorldV1|undefined):RankedPair|undefined {
  const binding=rankedEventBinding(state);return binding?{id:binding.rivalId,name:binding.rivalName}:undefined;
}
const events=(state:RankedWorldV1)=>[...state.completed,...state.cancelled,...(state.active?[state.active]:[])];
const previousSeq=(state:RankedWorldV1)=>events(state).reduce((latest,e)=>Math.max(latest,e.startedSeq+e.legs.length),0);

export function startRankedEvent(state:RankedWorldV1|undefined,identity:string,currentSeq:number,div?:LeagueDivision):RankedWorldV1|undefined{
  if(!identity||!int(currentSeq,1)||state&&(state.identity!==identity||state.active||currentSeq<previousSeq(state)))return;
  const world=state??{v:1 as const,identity,nextOrdinal:1,completed:[],cancelled:[]};
  if(!int(world.nextOrdinal,1)||!Number.isSafeInteger(world.nextOrdinal+1))return;
  return {...world,nextOrdinal:world.nextOrdinal+1,active:{ordinal:world.nextOrdinal,startedSeq:currentSeq,legs:[],...(div?{div}:{})}};
}

/** Withdrawal consumes the ordinal and retains any settled first leg. No incomplete event enters standings;
 * the independent NPC matchup is not advanced or disclosed until a full event is completed. */
export function cancelRankedEvent(state:RankedWorldV1|undefined):RankedWorldV1|undefined{
  if(!state?.active||state.active.legs.length>1)return;
  const {active,...rest}=state;
  return {...rest,cancelled:[...state.cancelled,active]};
}
/** Shared signed-leg shape and frozen ordinal/sequence/rival contract for admitted formats. */
export function validRankedPlayerLeg(leg:unknown,binding:RankedEventBinding):leg is RankedPlayerLeg {
  return shape(leg,['eventOrdinal','legIndex','seq','matchId','rivalId','won','gamesFor','gamesAgainst','setupDigest'])&&
    leg.eventOrdinal===binding.ordinal&&leg.legIndex===binding.leg&&leg.seq===binding.expectedSeq&&
    digest(leg.matchId)&&digest(leg.setupDigest)&&leg.rivalId===binding.rivalId&&rankedTerminalScoreValid(leg.gamesFor,leg.gamesAgainst,leg.won);
}
export function rankedLegMatchesEvidence(leg:RankedPlayerLeg,evidence:RankedWorldEvidence):boolean{
  return evidence.earnedSets[leg.seq-1]===leg.matchId&&leg.won===(evidence.wins[leg.seq-1]==='1');
}
function matchesLeg(identity:string,leg:unknown,event:RankedEventState,index:number):leg is RankedPlayerLeg{
  const rival=eventRoster(identity,event)[index];
  return !!rival&&validRankedPlayerLeg(leg,{ordinal:event.ordinal,leg:index as 0|1,rivalId:rival.id,rivalName:rival.name,expectedSeq:event.startedSeq+index+1});
}

/** Only the settlement authority may pass an authenticated signed leg. Pure logic validates exact ordinal/sequence/
 * pair/score and repeat receipt identities; save authority separately binds the signed setup and real outcome. */
export function recordRankedLeg(state:RankedWorldV1|undefined,leg:RankedPlayerLeg):RankedWorldV1|undefined{
  const active=state?.active;
  if(!state||!active||!matchesLeg(state.identity,leg,active,active.legs.length)||
    events(state).some(e=>e.legs.some(l=>l.matchId===leg.matchId||l.seq===leg.seq||l.setupDigest===leg.setupDigest)))return;
  if(active.legs.length===0)return {...state,active:{...active,legs:[leg]}};
  if(active.legs.length!==1)return;
  const {active:_,...rest}=state;
  return {...rest,completed:[...state.completed,{...active,legs:[active.legs[0]!,leg]}]};
}

/** Strict durable shape and actual outcome bindings. Historical score/metadata is trusted from the atomic
 * signed settlement receipt: archive bits alone cannot reconstruct a past signed game's score or event admission. */
export function validRankedWorld(raw:unknown,evidence:RankedWorldEvidence):raw is RankedWorldV1 {
  const keys=['v','identity','nextOrdinal','completed','cancelled',...(raw&&typeof raw==='object'&&Object.hasOwn(raw,'active')?['active']:[])];
  if(!shape(raw,keys)||raw.v!==1||raw.identity!==evidence.identity||!evidence.identity||
    !int(raw.nextOrdinal,2)||!Array.isArray(raw.completed)||!Array.isArray(raw.cancelled)||
    !int(evidence.matchSeq)||typeof evidence.wins!=='string'||evidence.wins.length!==evidence.matchSeq||/[^01]/.test(evidence.wins)||
    !Array.isArray(evidence.earnedSets)||evidence.earnedSets.length!==evidence.matchSeq)return false;
  const all:{kind:'complete'|'cancelled'|'active';raw:unknown}[]=[
    ...raw.completed.map(raw=>({kind:'complete' as const,raw})),...raw.cancelled.map(raw=>({kind:'cancelled' as const,raw})),
    ...(Object.hasOwn(raw,'active')?[{kind:'active' as const,raw:raw.active}]:[]),
  ];
  if(all.length!==raw.nextOrdinal-1)return false;
  // Reject reordered per-kind arrays as well as duplicate/skipped event ordinals.
  for(const group of [raw.completed,raw.cancelled]){
    if(group.some((item,i)=>i>0&&(!(int(item?.ordinal,1))||item.ordinal<=group[i-1]?.ordinal)))return false;
  }
  all.sort((a,b)=>Number((a.raw as {ordinal?:number}|null)?.ordinal)-Number((b.raw as {ordinal?:number}|null)?.ordinal));
  let lastSeq=0;const ids=new Set<string>(),digests=new Set<string>();
  for(const [index,item] of all.entries()){
    const event=item.raw;
    const divided=!!event&&typeof event==='object'&&Object.hasOwn(event,'div');
    if(!shape(event,['ordinal','startedSeq','legs',...(divided?['div']:[])])||divided&&!isDivision(event.div)||event.ordinal!==index+1||!int(event.startedSeq,1)||
      event.startedSeq<lastSeq||event.startedSeq>evidence.matchSeq||!Array.isArray(event.legs)||
      (item.kind==='complete'?event.legs.length!==2:event.legs.length>1))return false;
    const end=event.startedSeq+event.legs.length;
    if(end>evidence.matchSeq||item.kind==='active'&&(end!==evidence.matchSeq||event.ordinal!==all.length))return false;
    const binding={ordinal:event.ordinal,startedSeq:event.startedSeq,legs:[],...(isDivision(event.div)?{div:event.div}:{})};
    for(const [legIndex,leg] of event.legs.entries()){
      if(!matchesLeg(evidence.identity,leg,binding,legIndex)||ids.has(leg.matchId)||digests.has(leg.setupDigest)||
        !rankedLegMatchesEvidence(leg,evidence))return false;
      ids.add(leg.matchId);digests.add(leg.setupDigest);
    }
    lastSeq=end;
  }
  return true;
}

export type RankedNpcResult=Readonly<{
  a:RankedPair;b:RankedPair;gamesA:number;gamesB:number;winnerId:string;simulated:true;
}>;
/** Pure NPC-only result. Cycle advances only on completed events (not cancel/restart), and the result is never
 * supplied before completion. Independent authored NPC strengths; no player rating, gear, win or rank input. */
export function rankedNpcMatch(identity:string,cycle:number,a:RankedPair,b:RankedPair,scope='ranked-npc-v1'):RankedNpcResult {
  const population=npcPopulation(identity);
  const pA=population.find(p=>p.id===a.id),pB=population.find(p=>p.id===b.id);
  if(!pA||!pB||a.id===b.id)throw new Error('Missing distinct authored ranked NPC pair');
  const rnd=mulberry(hash(scope,identity,cycle));
  const aWon=rnd()<winChance(npcRating(pA,cycle),npcRating(pB,cycle));
  const loserGames=Math.floor(rnd()*5),winnerGames=winningGames(loserGames);
  return {a,b,gamesA:aWon?winnerGames:loserGames,gamesB:aWon?loserGames:winnerGames,winnerId:aWon?a.id:b.id,simulated:true};
}
function npcResult(identity:string,cycle:number,event:RankedEventReceipt):RankedNpcResult {
  const [a,b]=eventRoster(identity,event);return rankedNpcMatch(identity,cycle,a,b);
}

export type RankedStanding=Readonly<{
  id:string;name:string;played:number;wins:number;losses:number;gamesFor:number;gamesAgainst:number;rank:number;
}>;
type TableRow=Omit<RankedStanding,'rank'>;
type TableMatch=Readonly<{a:string;b:string;gamesA:number;gamesB:number}>;
const rows=(pairs:readonly RankedPair[]):TableRow[]=>[{id:RANKED_PLAYER,name:'You'},...pairs].map(p=>({id:p.id,name:p.name})).map(p=>({...p,played:0,wins:0,losses:0,gamesFor:0,gamesAgainst:0}));
/** Wins, then game differential, then games won. Exact sporting ties share a place; stable ID only orders display,
 * never breaks a sporting tie or awards a title. No ranking points are spendable. */
function table(matches:readonly TableMatch[],pairs:readonly RankedPair[]):readonly RankedStanding[]{
  const field=rows(pairs);
  for(const match of matches){
    const a=field.find(r=>r.id===match.a)!,b=field.find(r=>r.id===match.b)!;
    const add=(r:TableRow,for_:number,against:number)=>{Object.assign(r,{played:r.played+1,wins:r.wins+Number(for_>against),losses:r.losses+Number(for_<against),gamesFor:r.gamesFor+for_,gamesAgainst:r.gamesAgainst+against});};
    add(a,match.gamesA,match.gamesB);add(b,match.gamesB,match.gamesA);
  }
  const sporting=(a:TableRow,b:TableRow)=>b.wins-a.wins||(b.gamesFor-b.gamesAgainst)-(a.gamesFor-a.gamesAgainst)||b.gamesFor-a.gamesFor;
  field.sort((a,b)=>sporting(a,b)||(a.id<b.id?-1:a.id>b.id?1:0));
  let rank=1;return field.map((entry,i)=>{if(i>0&&sporting(field[i-1]!,entry)!==0)rank=i+1;return {...entry,rank};});
}
function eventMatches(identity:string,event:RankedEventReceipt,cycle:number):readonly TableMatch[]{
  const npc=npcResult(identity,cycle,event);
  return [...event.legs.map(l=>({a:RANKED_PLAYER,b:l.rivalId,gamesA:l.gamesFor,gamesB:l.gamesAgainst})),
    {a:npc.a.id,b:npc.b.id,gamesA:npc.gamesA,gamesB:npc.gamesB}];
}

export function rankedEventResult(identity:string,event:RankedEventReceipt,cycle:number){
  const standings=table(eventMatches(identity,event,cycle),eventRoster(identity,event));
  return {ordinal:event.ordinal,playerLegs:event.legs,npc:npcResult(identity,cycle,event),table:standings,...(event.div?{div:event.div}:{}),winnerIds:standings.filter(r=>r.rank===1).map(r=>r.id)};
}
export type RankedWorldView=Readonly<{
  /** The stage of the League the career stands at. */ road:LeagueRoad;/** The two pairs of the next event of that stage. */ field:readonly string[];
  active?:Readonly<{div?:LeagueDivision;ordinal:number;played:number;next:RankedPair;playerLegs:readonly RankedPlayerLeg[]}>;
  last?:Readonly<{div?:LeagueDivision;ordinal:number;playerLegs:readonly RankedPlayerLeg[];npc:RankedNpcResult;table:readonly RankedStanding[];winnerIds:readonly string[]}>;
  careerTable:readonly RankedStanding[];seasonTable:readonly RankedStanding[];
  season:number;seasonEvents:number;completedEvents:number;abandonedEvents:number;
}>;
export function rankedWorldView(state:RankedWorldV1|undefined,identity:string,/** Career World plays the League in divisions. */divided=false):RankedWorldView{
  const own=state?.identity===identity?state:undefined,road=leagueRoad(own);
  const completed=state?.identity===identity?state.completed:[],next=expectedRankedRival(state);
  const count=completed.length,seasonEvents=count%RANKED_SEASON_EVENTS;
  const matches=completed.flatMap((event,i)=>eventMatches(identity,event,i));
  const last=completed.at(-1),met=(list:readonly RankedEventReceipt[])=>[...new Map(list.flatMap(e=>eventRoster(identity,e).map(p=>[p.id,p] as const))).values()];

  return {
    road,field:(divided?divisionPairs(identity,own?.nextOrdinal??1,road.div||1):rankedRoster()).map(p=>p.name),
    ...(state?.identity===identity&&state.active&&next?{active:{...(state.active.div?{div:state.active.div}:{}),ordinal:state.active.ordinal,played:state.active.legs.length,next,playerLegs:state.active.legs}}:{}),
    ...(last?{last:rankedEventResult(identity,last,count-1)}:{}),
    careerTable:table(matches,count?met(completed):rankedRoster()),seasonTable:table(seasonEvents?matches.slice(-seasonEvents*3):[],seasonEvents?met(completed.slice(-seasonEvents)):rankedRoster()),
    season:Math.floor(count/RANKED_SEASON_EVENTS)+1,seasonEvents,completedEvents:count,
    abandonedEvents:state?.identity===identity?state.cancelled.length:0,
  };
}
