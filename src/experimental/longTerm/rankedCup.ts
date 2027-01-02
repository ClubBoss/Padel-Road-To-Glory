import { COMPARABLE_WORLD_GATES, comparablePairs } from './comparableRating';
import { canonicalJson } from '../liveSettlement/digest';
import type { RatingEntry } from '../liveSettlement/ratingLedger';
import { WORLD_RATING_GATE, LONG_WORLD_RATING_GATE } from '../liveSettlement/ratingLaws';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { authoredRivalPair } from '../livePractice/npcSportingIdentity';
import { eligibleClubRevisitPairs } from '../road8/clubRevisit';
import { postCrownOrdinaryLivePair, type DeltaState } from '../w19/deltaEngine';
import { generatedWorldRoster, worldCourtProfile, validWorldCourtProfile, type WorldCourtProfileV1, type GeneratedWorldTier } from './worldCourtProfile';
import { WARMUP_WEEKS } from './worldAscent';
import { rankedRoster, validRankedPlayerLeg, rankedLegMatchesEvidence, rankedNpcMatch, RANKED_PLAYER, RANKED_SEASON_EVENTS,
  type RankedPair, type RankedPlayerLeg, type RankedEventBinding, type RankedNpcResult, type RankedWorldEvidence, type RankedWorldV1 } from './rankedWorld';

/** Optional successor TEST only. The mini-league stays immutable and remains its own actual competition record. */
export type RankedCupPair=RankedPair&(
  Readonly<{club:number;role:'ordinary'|'veteran';worldProfile?:never}>|
  Readonly<{club:number;role:'world';worldProfile:WorldCourtProfileV1}>);
export type RankedCupRoster=readonly [RankedCupPair,RankedCupPair,RankedCupPair];
export type RankedCupTier='open'|'regional'|GeneratedWorldTier;
export type RankedCupEvent=Readonly<{
  ordinal:number;startedSeq:number;qualifiedBy:number;roster:RankedCupRoster;legs:readonly RankedPlayerLeg[];
}> & (
  Readonly<{tier?:never;openComparableV1?:1;qualifiedOpenBy?:never;qualifiedTierBy?:never;worldWeek?:never;rosterPolicy?:never}> |
  Readonly<{tier:'regional';qualifiedOpenBy:number;regionalDrawV1?:1;regionalComparableV1?:1;qualifiedTierBy?:never;worldWeek?:never;rosterPolicy?:never}> |
  Readonly<{tier:GeneratedWorldTier;qualifiedTierBy:number;worldWeek:number;qualifiedOpenBy?:never;rosterPolicy?:2|3}>);
export type RankedCupV1=Readonly<{
  v:1;identity:string;nextOrdinal:number;completed:readonly RankedCupEvent[];cancelled:readonly RankedCupEvent[];active?:RankedCupEvent;
}>;
export type RankedCupBinding=RankedEventBinding&Readonly<{revisitClub?:number;worldProfile?:WorldCourtProfileV1}>;
export type RankedCupAccess=Readonly<{ready:true;roster:RankedCupRoster;qualifiedBy:number;openComparableV1?:1}>|
  Readonly<{ready:false;reason:'mini-win-required'|'defences-required'|'rating-required'|'ordinary-unavailable'|'veteran-unavailable'}>;
export type RankedRegionalCupAccess=Readonly<{ready:true;roster:RankedCupRoster;qualifiedBy:number;qualifiedOpenBy:number;rotatingDraw?:1;regionalComparableV1?:1}>|
  Readonly<{ready:false;reason:'mini-win-required'|'defences-required'|'rating-required'|'ordinary-unavailable'|'open-champion-required'|'veteran-roster-required'}>;
export type RankedGeneratedCupAccess=Readonly<{ready:true;roster:RankedCupRoster;qualifiedBy:number;qualifiedTierBy:number;worldWeek:number;rosterPolicy?:2|3}>|
  Readonly<{ready:false;reason:'mini-win-required'|'defences-required'|'rating-required'|'ordinary-unavailable'|'regional-champion-required'|'national-champion-required'|'world-roster-required'}>;
const final=FRONTIERS.length-1;
const int=(x:unknown,min=0):x is number=>typeof x==='number'&&Number.isSafeInteger(x)&&x>=min;
const shape=(x:unknown,keys:readonly string[]):x is Record<string,unknown>=>!!x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));

function cupPair(club:number,name:string,role:'ordinary'|'veteran'):RankedCupPair|undefined{
  const pair=authoredRivalPair(name)?.[0];
  if(!pair||pair.role!=='ordinary'||pair.clubId!==FRONTIERS[club]?.id||(role==='ordinary'?club!==final:club>=final))return;
  return {id:pair.pairId,name:pair.pairName,club,role};
}
/** Stable selection, never choosing a simulated NPC or protected champion. Real authority supplies eligibility.
 * Catalog order avoids picking an opponent based on player stats, bracket outcome or repeated reloads. */
export function selectRankedCupRoster(eligible:readonly {club:number;rival:string}[]):RankedCupRoster|undefined {
  const [a,b]=rankedRoster(),ordinaryA=cupPair(final,a.name,'ordinary'),ordinaryB=cupPair(final,b.name,'ordinary');
  const veteran=FRONTIERS.slice(0,final).flatMap(club=>club.ordinaryRivals.filter(r=>eligible.some(e=>e.club===club.index&&e.rival===r.name))
    .map(r=>cupPair(club.index,r.name,'veteran'))).find((r):r is RankedCupPair=>!!r);
  return ordinaryA&&ordinaryB&&veteran?[ordinaryA,ordinaryB,veteran]:undefined;
}
/** Career World: how many sets for the Crown are won. With it the Crown itself opens the cups, one after another (docs/world-road.md). */
export type CupRoad=Readonly<{defended:number;rating?:number;long?:1;comparable?:1;fairRegionalLog?:readonly RatingEntry[]}>;
/** Crown sets won that open each cup. The number only grows, so a cup once open stays open. */
export const CUP_GATE:Readonly<Record<RankedCupTier,number>>={open:3,regional:10,national:22,world:40};
/** The League win of an older career opens every cup as before, `0` stands for the Crown. */
function entry(tier:RankedCupTier,mini:RankedWorldV1|undefined,identity:string,currentSeq:number,road:CupRoad|undefined):number|'mini-win-required'|'defences-required'|'rating-required'{
  if (road?.rating !== undefined) return road.rating >= (road.comparable===1?COMPARABLE_WORLD_GATES:road.long===1?LONG_WORLD_RATING_GATE:WORLD_RATING_GATE)[tier] ? 0 : 'rating-required';
  const league=qualifyingMini(mini,identity,currentSeq);
  return league?league.ordinal:!road?'mini-win-required':road.defended>=CUP_GATE[tier]?0:'defences-required';
}
function qualifyingMini(mini:RankedWorldV1|undefined,identity:string,currentSeq:number){
  if(mini?.identity!==identity)return;
  return mini.completed.find(event=>event.legs.some(l=>l.won)&&event.legs[1].seq<=currentSeq);
}
export function rankedCupAccess(s:DeltaState,mini:RankedWorldV1|undefined,road?:CupRoad):RankedCupAccess{
  const qualifiedBy=entry('open',mini,String(s.athlete.createdAtMs),s.matchSeq,road);
  if(typeof qualifiedBy==='string')return {ready:false,reason:qualifiedBy};
  if(mini?.active||!rankedRoster().every(pair=>postCrownOrdinaryLivePair(s,pair.name))||s.draft)return {ready:false,reason:'ordinary-unavailable'};
  const fair=road?.comparable===1&&s.archive?.comparableEconomyV1?.v===3&&road.fairRegionalLog!==undefined;
  const roster=fair?selectComparableCupRoster(String(s.athlete.createdAtMs),road.fairRegionalLog!,s.matchSeq,'open'):selectRankedCupRoster(eligibleClubRevisitPairs(s));
  if(fair&&roster)return {ready:true,roster,qualifiedBy,openComparableV1:1};
  return roster?{ready:true,roster,qualifiedBy}:{ready:false,reason:'veteran-unavailable'};
}
/** Only previously-met named veterans enter a Regional draw. Order depends on completed editions, never on athlete strength. */
type VeteranPool=readonly {club:number;rival:string}[];
export function selectRankedRegionalRoster(eligible:VeteranPool,completedRegionals=0):RankedCupRoster|undefined {
  if(!int(completedRegionals))return;
  const veterans=FRONTIERS.slice(0,final).flatMap(club=>club.ordinaryRivals.filter(r=>eligible.some(e=>e.club===club.index&&e.rival===r.name))
    .map(r=>cupPair(club.index,r.name,'veteran'))).filter((r):r is RankedCupPair=>!!r);
  if(veterans.length<3)return;
  const start=completedRegionals%veterans.length,at=(offset:number)=>veterans[(start+offset)%veterans.length]!;
  return [at(0),at(1),at(2)];
}
/** Fair v4: a fixed Regional championship cohort around its earned gate, not a legacy visit checklist.
 * Prior actual meetings only improve selection within this same eligible cohort; freeze at the first
 * actual gate-achieving result so withdrawals/reloads or higher player ratings cannot reroll the draw. */
export function selectComparableCupRoster(identity:string,log:readonly RatingEntry[],startedSeq:number,tier:'open'|'regional',completedRegionals=0):RankedCupRoster|undefined {
  if(!Array.isArray(log)||!int(startedSeq,1)||!int(completedRegionals))return;
  const gate=COMPARABLE_WORLD_GATES[tier];
  const qualifier=log.find(e=>e?.t==='match'&&e.seq<=startedSeq&&e.rating>=gate);
  if(!qualifier)return;
  const candidates=[...comparablePairs(identity,gate)];
  const met=new Set(log.filter(e=>e?.t==='match'&&e.kind==='world'&&e.seq<=qualifier.seq&&
    candidates.some(p=>p.id===e.opponentId&&p.name===e.rival&&p.reference===e.foe)).map(e=>e.opponentId));
  candidates.sort((a,b)=>Number(met.has(b.id))-Number(met.has(a.id))||b.reference-a.reference||a.id.localeCompare(b.id));
  const chosen=candidates.slice(0,3).map(p=>worldCourtProfile(identity,p.id,20));
  if(chosen.length!==3||chosen.some(p=>!p))return;
  const offset=completedRegionals%3;
  const at=(i:number):RankedCupPair=>{const p=chosen[(i+offset)%3]!;return {id:p.pairId,name:p.name,club:final,role:'world',worldProfile:p};};
  return [at(0),at(1),at(2)];
}
export const selectComparableRegionalRoster=(identity:string,log:readonly RatingEntry[],startedSeq:number,completed=0)=>selectComparableCupRoster(identity,log,startedSeq,'regional',completed);
const isOpenChampion=(event:RankedCupEvent)=>event.tier===undefined&&event.legs.length===2&&event.legs.every(l=>l.won);
const qualifyingOpen=(cup:RankedCupV1|undefined,identity:string,currentSeq:number)=>cup?.identity===identity?
  cup.completed.find(e=>isOpenChampion(e)&&e.startedSeq+e.legs.length<=currentSeq):undefined;
export function rankedRegionalCupAccess(s:DeltaState,mini:RankedWorldV1|undefined,cup:RankedCupV1|undefined,rotation?:1,road?:CupRoad):RankedRegionalCupAccess{
  const qualifiedBy=entry('regional',mini,String(s.athlete.createdAtMs),s.matchSeq,road);
  if(qualifiedBy==='mini-win-required')return {ready:false,reason:qualifiedBy};
  const open=qualifyingOpen(cup,String(s.athlete.createdAtMs),s.matchSeq);
  if(!open)return {ready:false,reason:'open-champion-required'};
  if(typeof qualifiedBy==='string')return {ready:false,reason:qualifiedBy};
  if(mini?.active||cup?.active||!rankedRoster().every(pair=>postCrownOrdinaryLivePair(s,pair.name))||s.draft)return {ready:false,reason:'ordinary-unavailable'};
  const completed=rotation===1?cup!.completed.filter(e=>e.tier==='regional').length:0;
  const fair=road?.comparable===1&&s.archive?.comparableEconomyV1?.v===3&&road.fairRegionalLog!==undefined;
  const roster=fair?selectComparableRegionalRoster(String(s.athlete.createdAtMs),road.fairRegionalLog!,s.matchSeq,completed):selectRankedRegionalRoster(eligibleClubRevisitPairs(s),completed);
  if(fair&&roster)return {ready:true,roster,qualifiedBy,qualifiedOpenBy:open.ordinal,regionalComparableV1:1};
  return roster?{ready:true,roster,qualifiedBy,qualifiedOpenBy:open.ordinal,...(rotation===1?{rotatingDraw:1 as const}:{})}:{ready:false,reason:'veteran-roster-required'};
}
const championOfTier=(event:RankedCupEvent,tier:RankedCupTier)=>(event.tier??'open')===tier&&event.legs.length===2&&event.legs.every(l=>l.won);
function worldRoster(identity:string,week:number,tier:GeneratedWorldTier,rosterPolicy?:2|3):RankedCupRoster|undefined{
  const profiles=generatedWorldRoster(identity,week,tier,rosterPolicy??1);
  const pair=(p:WorldCourtProfileV1):RankedCupPair=>({id:p.pairId,name:p.name,club:final,role:'world',worldProfile:p});
  return profiles?[pair(profiles[0]),pair(profiles[1]),pair(profiles[2])]:undefined;
}
function rankedGeneratedAccess(s:DeltaState,mini:RankedWorldV1|undefined,cup:RankedCupV1|undefined,tier:GeneratedWorldTier,rosterPolicy?:2|3,road?:CupRoad):RankedGeneratedCupAccess{
  const identity=String(s.athlete.createdAtMs),qualifiedBy=entry(tier,mini,identity,s.matchSeq,road);
  if(qualifiedBy==='mini-win-required')return {ready:false,reason:qualifiedBy};
  const prior=tier==='national'?'regional':'national';
  const champion=cup?.identity===identity?cup.completed.find(e=>championOfTier(e,prior)&&end(e)<=s.matchSeq):undefined;
  if(!champion)return {ready:false,reason:tier==='national'?'regional-champion-required':'national-champion-required'};
  if(typeof qualifiedBy==='string')return {ready:false,reason:qualifiedBy};
  if(mini?.active||cup?.active||!rankedRoster().every(pair=>postCrownOrdinaryLivePair(s,pair.name))||s.draft)return {ready:false,reason:'ordinary-unavailable'};
  const worldWeek=WARMUP_WEEKS+(mini?.completed.length??0)+cup!.completed.length;
  const roster=worldRoster(identity,worldWeek,tier,rosterPolicy);
  return roster?{ready:true,roster,qualifiedBy,qualifiedTierBy:champion.ordinal,worldWeek,...(rosterPolicy!==undefined?{rosterPolicy}:{})}:{ready:false,reason:'world-roster-required'};
}
export const rankedNationalCupAccess=(s:DeltaState,mini:RankedWorldV1|undefined,cup:RankedCupV1|undefined,rosterPolicy?:2|3,road?:CupRoad)=>rankedGeneratedAccess(s,mini,cup,'national',rosterPolicy,road);
export const rankedWorldCupAccess=(s:DeltaState,mini:RankedWorldV1|undefined,cup:RankedCupV1|undefined,rosterPolicy?:2|3,road?:CupRoad)=>rankedGeneratedAccess(s,mini,cup,'world',rosterPolicy,road);

function validRoster(raw:unknown,tier:RankedCupTier,identity:string,week?:number,rosterPolicy?:2|3,rotated?:RankedCupRoster):raw is RankedCupRoster{
  if(!Array.isArray(raw)||raw.length!==3)return false;
  if(tier==='national'||tier==='world'){
    if(!int(week))return false;
    const expected=worldRoster(identity,week,tier,rosterPolicy);
    return !!expected&&raw.every((p,i)=>shape(p,['id','name','club','role','worldProfile'])&&p.role==='world'&&p.club===final&&
      p.id===expected[i]!.id&&p.name===expected[i]!.name&&validWorldCourtProfile(p.worldProfile,identity,week)&&p.worldProfile.pairId===p.id);
  }
  const base=rankedRoster();
  if(!raw.every((p,i)=>shape(p,['id','name','club','role'])&&int(p.club)&&typeof p.name==='string'&&typeof p.id==='string'&&
    (tier==='open'&&i<2?p.role==='ordinary'&&p.club===final&&p.id===base[i]!.id&&p.name===base[i]!.name:
      p.role==='veteran'&&p.club<final&&cupPair(p.club,p.name,'veteran')?.id===p.id)))return false;
  if(new Set(raw.map(p=>p.id)).size!==3)return false;
  if(tier==='regional'){
    if(rotated)return raw.every((p,i)=>p.id===rotated[i]!.id);
    const catalog=FRONTIERS.slice(0,final).flatMap(club=>club.ordinaryRivals.flatMap(r=>{const pair=cupPair(club.index,r.name,'veteran');return pair?[pair.id]:[];}));
    return raw.every((p,i)=>i===0||catalog.indexOf(p.id)>catalog.indexOf(raw[i-1]!.id));
  }
  return true;
}
const events=(state:RankedCupV1)=>[...state.completed,...state.cancelled,...(state.active?[state.active]:[])];
const end=(event:RankedCupEvent)=>event.startedSeq+event.legs.length;
const previousSeq=(state:RankedCupV1)=>events(state).reduce((seq,e)=>Math.max(seq,end(e)),0);

export function startRankedCup(state:RankedCupV1|undefined,identity:string,s:DeltaState,mini:RankedWorldV1|undefined,tier:RankedCupTier='open',rosterPolicy?:2|3,rotation?:1,road?:CupRoad):RankedCupV1|undefined{
  if(identity!==String(s.athlete.createdAtMs)||!int(s.matchSeq,1)||state&&(state.identity!==identity||state.active||s.matchSeq<previousSeq(state)))return;
  if(tier!=='open'&&tier!=='regional'&&tier!=='national'&&tier!=='world')return;
  if(rotation!==undefined&&(rotation!==1||tier!=='regional'))return;
  if(rosterPolicy!==undefined&&(rosterPolicy!==2&&rosterPolicy!==3||tier!=='national'&&tier!=='world'))return;
  const admission=tier==='national'||tier==='world'?rankedGeneratedAccess(s,mini,state,tier,rosterPolicy,road):
    tier==='regional'?rankedRegionalCupAccess(s,mini,state,rotation,road):rankedCupAccess(s,mini,road);
  if(!admission.ready)return;
  const cup=state??{v:1 as const,identity,nextOrdinal:1,completed:[],cancelled:[]};
  if(!int(cup.nextOrdinal,1)||!Number.isSafeInteger(cup.nextOrdinal+1))return;
  const base={ordinal:cup.nextOrdinal,startedSeq:s.matchSeq,qualifiedBy:admission.qualifiedBy,roster:admission.roster,legs:[]};
  if(tier==='regional'&&(!('qualifiedOpenBy' in admission)||!int(admission.qualifiedOpenBy,1)))return;
  if((tier==='national'||tier==='world')&&(!('qualifiedTierBy' in admission)||!int(admission.qualifiedTierBy,1)||!('worldWeek' in admission)||!int(admission.worldWeek)))return;
  const active:RankedCupEvent=(tier==='national'||tier==='world')&&'qualifiedTierBy' in admission&&int(admission.qualifiedTierBy,1)&&'worldWeek' in admission&&int(admission.worldWeek)?
    {...base,tier,qualifiedTierBy:admission.qualifiedTierBy,worldWeek:admission.worldWeek,...(rosterPolicy!==undefined?{rosterPolicy}:{})}:
    'qualifiedOpenBy' in admission&&int(admission.qualifiedOpenBy,1)?{...base,tier:'regional',qualifiedOpenBy:admission.qualifiedOpenBy,...('regionalComparableV1' in admission&&admission.regionalComparableV1===1?{regionalComparableV1:1 as const}:rotation===1&&cup.completed.some(e=>e.tier==='regional')?{regionalDrawV1:1 as const}:{})}:'openComparableV1' in admission&&admission.openComparableV1===1?{...base,openComparableV1:1 as const}:base;
  return {...cup,nextOrdinal:cup.nextOrdinal+1,active};
}
const npcSemi=(identity:string,cycle:number,event:RankedCupEvent)=>rankedNpcMatch(identity,event.worldWeek??cycle,event.roster[1],event.roster[2],
  event.worldWeek!==undefined?'ranked-world-cup-semi-v1':'ranked-cup-semi-v1');
const opponentFinal=(identity:string,cycle:number,event:RankedCupEvent)=>event.roster.find(p=>p.id===npcSemi(identity,cycle,event).winnerId)!;
function bindingFor(identity:string,cycle:number,event:RankedCupEvent,index:number):RankedCupBinding|undefined{
  if(index>1||index===1&&event.legs[0]?.won!==true)return;
  const rival=index===0?event.roster[0]:opponentFinal(identity,cycle,event);
  return {ordinal:event.ordinal,leg:index as 0|1,rivalId:rival.id,rivalName:rival.name,expectedSeq:event.startedSeq+index+1,
    ...(rival.role==='veteran'?{revisitClub:rival.club}:rival.role==='world'?{worldProfile:rival.worldProfile}:{})};
}
export function rankedCupBinding(state:RankedCupV1|undefined):RankedCupBinding|undefined{
  const event=state?.active;
  return state&&event?bindingFor(state.identity,state.completed.length,event,event.legs.length):undefined;
}
export function cancelRankedCup(state:RankedCupV1|undefined):RankedCupV1|undefined{
  if(!state?.active||!rankedCupBinding(state))return;
  const {active,...rest}=state;return {...rest,cancelled:[...state.cancelled,active]};
}
/** Only a genuine signed semifinal win admits a player final. Losing a semi closes the cup immediately;
 * the subsequent championship is NPC-only, not a fabricated player set or historical victory. */
export function recordRankedCupLeg(state:RankedCupV1|undefined,leg:RankedPlayerLeg):RankedCupV1|undefined{
  const binding=rankedCupBinding(state),active=state?.active;
  if(!state||!binding||!active||!validRankedPlayerLeg(leg,binding)||
    events(state).some(e=>e.legs.some(l=>l.matchId===leg.matchId||l.seq===leg.seq||l.setupDigest===leg.setupDigest)))return;
  const next={...active,legs:[...active.legs,leg]};
  if(binding.leg===0&&leg.won)return {...state,active:next};
  const {active:_,...rest}=state;return {...rest,completed:[...state.completed,next]};
}

/** Existing archive/earned set history is the integrity witness. Exact older signed scores and eligibility are
 * atomically captured by the admitting authority, not reconstructed from a cumulative win total. */
export function validRankedCup(raw:unknown,evidence:RankedWorldEvidence,mini:RankedWorldV1|undefined,rotationPool?:VeteranPool,worldDraw?:1,fairRegionalLog?:readonly RatingEntry[]):raw is RankedCupV1{
  const keys=['v','identity','nextOrdinal','completed','cancelled',...(raw&&typeof raw==='object'&&Object.hasOwn(raw,'active')?['active']:[])];
  if(!shape(raw,keys)||raw.v!==1||raw.identity!==evidence.identity||mini&&mini.identity!==evidence.identity||
    !int(raw.nextOrdinal,2)||!Array.isArray(raw.completed)||!Array.isArray(raw.cancelled)||!int(evidence.matchSeq)||
    typeof evidence.wins!=='string'||evidence.wins.length!==evidence.matchSeq||/[^01]/.test(evidence.wins)||
    !Array.isArray(evidence.earnedSets)||evidence.earnedSets.length!==evidence.matchSeq)return false;
  if(Object.hasOwn(raw,'active')&&mini?.active)return false;
  const miniEvents=mini?[...mini.completed,...mini.cancelled,...(mini.active?[mini.active]:[])]:[];
  const used=new Set(miniEvents.flatMap(e=>e.legs.map(l=>l.seq))),ids=new Set(miniEvents.flatMap(e=>e.legs.map(l=>l.matchId)));
  const digests=new Set(miniEvents.flatMap(e=>e.legs.map(l=>l.setupDigest)));
  const all:{kind:'complete'|'cancelled'|'active';raw:unknown}[]=[
    ...raw.completed.map(raw=>({kind:'complete' as const,raw})),...raw.cancelled.map(raw=>({kind:'cancelled' as const,raw})),
    ...(Object.hasOwn(raw,'active')?[{kind:'active' as const,raw:raw.active}]:[]),
  ];
  if(all.length!==raw.nextOrdinal-1)return false;
  for(const group of [raw.completed,raw.cancelled])if(group.some((e,i)=>i>0&&(!(int(e?.ordinal,1))||e.ordinal<=group[i-1]?.ordinal)))return false;
  all.sort((a,b)=>Number((a.raw as {ordinal?:number}|null)?.ordinal)-Number((b.raw as {ordinal?:number}|null)?.ordinal));
  let lastSeq=0,cycle=0,regionalCompletions=0;
  const provenChampions=new Map<number,RankedCupEvent>();
  for(const [i,item] of all.entries()){
    const e=item.raw;
    const marked=!!e&&typeof e==='object'&&Object.hasOwn(e,'tier');
    const tier=marked?(e as {tier?:unknown}).tier:'open';
    if(tier!=='open'&&tier!=='regional'&&tier!=='national'&&tier!=='world'||(marked&&tier==='open'))return false;
    const generated=tier==='national'||tier==='world',regional=tier==='regional';
    const markedRoster=!!e&&typeof e==='object'&&Object.hasOwn(e,'rosterPolicy');
    if(markedRoster&&!generated)return false;
    const markedRegional=!!e&&typeof e==='object'&&Object.hasOwn(e,'regionalComparableV1'),markedOpen=!!e&&typeof e==='object'&&Object.hasOwn(e,'openComparableV1');
    const markedComparable=markedRegional||markedOpen;
    if(markedComparable&&(!fairRegionalLog||markedRegional&&(!regional||markedOpen)||markedOpen&&tier!=='open'))return false;
    const rotatedEdition=regional&&!markedComparable&&rotationPool!==undefined&&regionalCompletions>0;
    const keys=['ordinal','startedSeq','qualifiedBy','roster','legs',...(regional?['tier','qualifiedOpenBy']:generated?['tier','qualifiedTierBy','worldWeek']:[]),...(markedRoster?['rosterPolicy']:[]),...(rotatedEdition?['regionalDrawV1']:[]),...(markedRegional?['regionalComparableV1']:[]),...(markedOpen?['openComparableV1']:[])];
    if(!shape(e,keys)||e.ordinal!==i+1||!int(e.startedSeq,1)||
      !int(e.qualifiedBy)||e.startedSeq<lastSeq||e.startedSeq>evidence.matchSeq||!Array.isArray(e.legs))return false;
    if(rotatedEdition&&e.regionalDrawV1!==1||markedComparable&&(e.qualifiedBy!==0||markedRegional&&e.regionalComparableV1!==1||markedOpen&&e.openComparableV1!==1))return false;
    if(regional||generated){
      const qualificationOrdinal=regional?e.qualifiedOpenBy:e.qualifiedTierBy;
      if(!int(qualificationOrdinal,1))return false;
      const qualified=provenChampions.get(qualificationOrdinal),prior=regional?'open':tier==='national'?'regional':'national';
      if(!qualified||!championOfTier(qualified,prior)||end(qualified)>e.startedSeq)return false;
    }
    if(generated&&(!int(e.worldWeek)||e.worldWeek!==WARMUP_WEEKS+(mini?.completed.filter(m=>m.legs[1].seq<=Number(e.startedSeq)).length??0)+cycle))return false;
    if(markedRoster&&(e.rosterPolicy!==2&&e.rosterPolicy!==3))return false;
    // Historical profiles never admit shuffled events. The separate TEST
    // always uses draw policy 3 for generated National and World cups.
    if(generated&&(worldDraw===1?e.rosterPolicy!==3:e.rosterPolicy===3))return false;
    const rosterPolicy=e.rosterPolicy===3?3 as const:markedRoster?2 as const:undefined;
    // Recompute the captured roster only for this opt-in save. Count a draw
    // only after all of its actual legs below have passed the earned-set witness.
    const rotated=regional&&!markedComparable&&rotationPool?selectRankedRegionalRoster(rotationPool,regionalCompletions):undefined;
    if(markedComparable){
      const expected=selectComparableCupRoster(evidence.identity,fairRegionalLog!,e.startedSeq,markedOpen?'open':'regional',markedOpen?0:regionalCompletions);
      if(!expected||canonicalJson(e.roster)!==canonicalJson(expected))return false;
    }else if(regional&&rotationPool&&!rotated||!validRoster(e.roster,tier,evidence.identity,generated?e.worldWeek as number:undefined,rosterPolicy,rotated))return false;
    // 0: the Crown opened it. The authority counted the defences when the event began, like every other entry.
    const qualification=mini?.completed.find(m=>m.ordinal===e.qualifiedBy);
    if(e.qualifiedBy!==0&&(!qualification||!qualification.legs.some(l=>l.won)||qualification.legs[1].seq>e.startedSeq))return false;
    const base={ordinal:e.ordinal,startedSeq:e.startedSeq,qualifiedBy:e.qualifiedBy,roster:e.roster as RankedCupRoster,legs:[]};
    const event:RankedCupEvent=regional?{...base,tier:'regional',qualifiedOpenBy:e.qualifiedOpenBy as number,...(markedRegional?{regionalComparableV1:1 as const}:{})}:
      generated?{...base,tier,qualifiedTierBy:e.qualifiedTierBy as number,worldWeek:e.worldWeek as number,...(rosterPolicy?{rosterPolicy}:{})}:markedOpen?{...base,openComparableV1:1 as const}:base;
    const finished=item.kind==='complete',legs=e.legs;
    const actualFinished=legs.length===1&&legs[0]?.won===false||legs.length===2&&legs[0]?.won===true;
    if(finished!==actualFinished||(!finished&&legs.length>1)||end({...event,legs})>evidence.matchSeq||
      item.kind==='active'&&(end({...event,legs})!==evidence.matchSeq||event.ordinal!==all.length))return false;
    // A cup's actual consecutive leg interval cannot contain another ranked format.
    if(miniEvents.some(m=>m.startedSeq<end({...event,legs})&&m.startedSeq+m.legs.length>event.startedSeq))return false;
    for(const [index,leg] of legs.entries()){
      const binding=bindingFor(evidence.identity,cycle,{...event,legs:legs.slice(0,index)},index);
      if(!binding||!validRankedPlayerLeg(leg,binding)||!rankedLegMatchesEvidence(leg,evidence)||
        used.has(leg.seq)||ids.has(leg.matchId)||digests.has(leg.setupDigest))return false;
      if(markedComparable){
        const pair=comparablePairs(evidence.identity,COMPARABLE_WORLD_GATES[markedOpen?'open':'regional']).find(p=>p.id===leg.rivalId);
        const actual=fairRegionalLog!.find(x=>x?.t==='match'&&x.seq===leg.seq);
        if(!pair||actual?.t!=='match'||actual.kind!=='cup'||actual.matchId!==leg.matchId||actual.opponentId!==pair.id||actual.rival!==pair.name||actual.foe!==pair.reference||actual.won!==leg.won)return false;
      }
      used.add(leg.seq);ids.add(leg.matchId);digests.add(leg.setupDigest);
    }
    const observed={...event,legs};
    lastSeq=end(observed);if(finished){cycle++;if(regional)regionalCompletions++;if(observed.legs.length===2&&observed.legs.every(l=>l.won))provenChampions.set(observed.ordinal,observed);}
  }
  return true;
}

export type RankedCupPlacement='semifinal'|'runner-up'|'champion';
export type RankedCupResult=Readonly<{
  ordinal:number;roster:RankedCupRoster;playerLegs:readonly RankedPlayerLeg[];tier?:Exclude<RankedCupTier,'open'>;
  npcSemi:RankedNpcResult;npcFinal?:RankedNpcResult;winnerId:string;placement:RankedCupPlacement;
}>;
export function rankedCupResult(identity:string,event:RankedCupEvent,cycle:number):RankedCupResult{
  const semi=npcSemi(identity,cycle,event),opponent=opponentFinal(identity,cycle,event);
  const first=event.legs[0]!;
  if(!first.won){
    const npcFinal=rankedNpcMatch(identity,event.worldWeek??cycle,event.roster[0],opponent,event.worldWeek!==undefined?'ranked-world-cup-final-v1':'ranked-cup-final-v1');
    return {ordinal:event.ordinal,roster:event.roster,playerLegs:event.legs,...(event.tier?{tier:event.tier}:{}),npcSemi:semi,npcFinal,
      winnerId:npcFinal.winnerId,placement:'semifinal'};
  }
  const finalLeg=event.legs[1]!;
  return {ordinal:event.ordinal,roster:event.roster,playerLegs:event.legs,...(event.tier?{tier:event.tier}:{}),npcSemi:semi,
    winnerId:finalLeg.won?RANKED_PLAYER:finalLeg.rivalId,placement:finalLeg.won?'champion':'runner-up'};
}
const summary=(results:readonly RankedCupResult[])=>({
  events:results.length,championships:results.filter(r=>r.placement==='champion').length,
  finals:results.filter(r=>r.placement!=='semifinal').length,
  actualWins:results.reduce((n,r)=>n+r.playerLegs.filter(l=>l.won).length,0),
  actualLosses:results.reduce((n,r)=>n+r.playerLegs.filter(l=>!l.won).length,0),
});
export function rankedCupView(state:RankedCupV1|undefined,identity:string){
  const trusted=state?.identity===identity?state:undefined,completed=trusted?.completed??[],count=completed.length;
  const results=completed.map((event,cycle)=>rankedCupResult(identity,event,cycle));
  const active=trusted?.active,binding=rankedCupBinding(trusted),seasonEvents=count%RANKED_SEASON_EVENTS;
  return {
    ...(active&&binding?{active:{ordinal:active.ordinal,roster:active.roster,playerLegs:active.legs,next:binding,...(active.tier?{tier:active.tier}:{}),
      ...(active.legs.length===1?{npcSemi:npcSemi(identity,count,active)}:{})}}:{}),
    ...(results.length?{last:results.at(-1)!}:{}),
    career:summary(results),season:summary(seasonEvents?results.slice(-seasonEvents):[]),
    seasonNumber:Math.floor(count/RANKED_SEASON_EVENTS)+1,seasonEvents,abandonedEvents:trusted?.cancelled.length??0,
  };
}
