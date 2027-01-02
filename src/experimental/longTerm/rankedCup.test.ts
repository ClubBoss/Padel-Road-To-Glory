import {describe,expect,it} from 'vitest';
import { createArchiveCareer } from '../v10g/sportFirst';
import { eligibleClubRevisitPairs } from '../road8/clubRevisit';
import { actualRankedCycles } from './actualWorldRanking';
import { POINTS } from './worldAscent';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import {comparablePairs,COMPARABLE_WORLD_GATES} from './comparableRating';
import {freshSmoothEconomy} from '../economyPilot/comparableEconomy';
import {stageReady,readiness,CUP_ASKS} from '../livingHome/demands';
import {freshLiving} from '../livingHome/rules';
import {freshRoad} from './preCrownRoad';
import type {RatingEntry} from '../liveSettlement/ratingLedger';
import type { DeltaState } from '../w19/deltaEngine';
import { startRankedEvent, rankedEventBinding, recordRankedLeg, type RankedPlayerLeg, type RankedEventBinding, type RankedWorldV1 } from './rankedWorld';
import { rankedCupAccess, rankedRegionalCupAccess, rankedNationalCupAccess, rankedWorldCupAccess, selectRankedRegionalRoster, selectComparableRegionalRoster, selectComparableCupRoster, startRankedCup, rankedCupBinding, recordRankedCupLeg, cancelRankedCup, rankedCupView, selectRankedCupRoster, validRankedCup, type RankedCupV1 } from './rankedCup';
const identity='1796800400000',seq=90;
const hex=(n:number)=>n.toString(16).padStart(14,'0');
const leg=(binding:RankedEventBinding,won:boolean):RankedPlayerLeg=>({eventOrdinal:binding.ordinal,legIndex:binding.leg,seq:binding.expectedSeq,
  matchId:hex(binding.expectedSeq),setupDigest:hex(binding.expectedSeq+100000),rivalId:binding.rivalId,won,gamesFor:won?4:1,gamesAgainst:won?1:4});
const mini=(won=true)=>{
  const first=startRankedEvent(undefined,identity,85)!;
  const after=recordRankedLeg(first,leg(rankedEventBinding(first)!,won))!;
  return recordRankedLeg(after,leg(rankedEventBinding(after)!,false))!;
};
function delta(withVeteran=true):DeltaState {
  // Unit admission fixture only; not a signed career witness, never persisted.
  const fresh=createArchiveCareer(Number(identity),'sport-stable');
  return {...fresh,matchSeq:seq,cleared:4,titles:4,world:{...fresh.world!,rivals:withVeteran?{'Mia & Leo':{played:2,won:1}}:{}},
    athlete:{...fresh.athlete,economy:{...fresh.athlete.economy,ledgerVersion:2}}};
}
const open=(baseline=mini())=>startRankedCup(undefined,identity,delta(),baseline)!;
const evidence=(cup:RankedCupV1,league:RankedWorldV1,matchSeq:number)=>{
 const all=[...league.completed,...league.cancelled,...cup.completed,...cup.cancelled,...(cup.active?[cup.active]:[])].flatMap(e=>e.legs);
 const wins=Array<string>(matchSeq).fill('0'),earnedSets=Array.from({length:matchSeq},(_,i)=>'quick:'+(i+1));
 for(const l of all){wins[l.seq-1]=l.won?'1':'0';earnedSets[l.seq-1]=l.matchId;}
 return {identity,matchSeq,wins:wins.join(''),earnedSets};
};
describe('bounded knockout cup over existing eligible rivals',()=>{
 it('requires a completed mini win, both ordinary pairs, and a genuinely eligible veteran roster',()=>{
   expect(rankedCupAccess(delta(),undefined)).toEqual({ready:false,reason:'mini-win-required'});
   expect(rankedCupAccess(delta(),mini(false))).toEqual({ready:false,reason:'mini-win-required'});
   expect(rankedCupAccess(delta(false),mini())).toEqual({ready:false,reason:'veteran-unavailable'});
   expect(rankedCupAccess({...delta(),cleared:3},mini())).toEqual({ready:false,reason:'ordinary-unavailable'});
   expect(selectRankedCupRoster([{club:3,rival:FRONTIERS[3]!.champion.name}])).toBeUndefined();
   const choice=rankedCupAccess(delta(),mini());
   expect(choice).toMatchObject({ready:true,qualifiedBy:1});
   if(!choice.ready)throw Error('fixture admission');
   expect(choice.roster.map(p=>p.name)).toEqual(['Bruno & Alba','Santi & Clara','Mia & Leo']);
   expect(choice.roster[2]).toMatchObject({club:0,role:'veteran'});
 });
 it('fair-v4 Open uses a seeded fixed field with no legacy veteran, and body/gear are guidance only',()=>{
   const base=delta(false),d={...base,roadV1:freshRoad('ladder',true),livingV1:freshLiving(),archive:{...base.archive!,comparableEconomyV1:freshSmoothEconomy(3)}};
   const stage=COMPARABLE_WORLD_GATES.open,known=comparablePairs(identity,stage)[0]!;
   const row:RatingEntry={t:'match',seq:89,kind:'world',rival:known.name,opponentId:known.id,foe:known.reference,rating:stage,change:8,won:true,matchId:hex(89),road:null};
   const road={defended:0,rating:stage,comparable:1 as const,fairRegionalLog:[row]};
   expect(readiness(d,CUP_ASKS.open).ready).toBe(false);
   for(const tier of ['open','regional','national','world',1,2,3] as const)expect(stageReady(d,tier)).toBe(true);
   expect(stageReady({...d,archive:{...d.archive,comparableEconomyV1:freshSmoothEconomy(2)}},'open')).toBe(false);
   expect(rankedCupAccess(base,undefined,road)).toMatchObject({ready:false,reason:'veteran-unavailable'});
   expect(rankedCupAccess(d,undefined,{...road,rating:stage-1})).toMatchObject({ready:false,reason:'rating-required'});
   const state=startRankedCup(undefined,identity,d,undefined,'open',undefined,undefined,road)!;
   expect(state.active).toMatchObject({openComparableV1:1,qualifiedBy:0});
   expect(state.active!.roster).toEqual(selectComparableCupRoster(identity,[row],seq,'open'));
   const wins='0'.repeat(seq),earnedSets=Array.from({length:seq},(_,i)=>hex(i+1)),ev={identity,matchSeq:seq,wins,earnedSets};
   expect(validRankedCup(state,ev,undefined,undefined,undefined,[row])).toBe(true);
   expect(validRankedCup(state,ev,undefined)).toBe(false);
   const legacy=open(mini());expect(validRankedCup(legacy,evidence(legacy,mini(),seq),mini(),eligibleClubRevisitPairs(delta()),undefined,[row])).toBe(true);
 });
 it('closes on an actual semifinal loss; the final is NPC-only, never another player result',()=>{
   const league=mini(),cup=open(league),b=rankedCupBinding(cup)!;
   expect(b).toMatchObject({leg:0,rivalName:'Bruno & Alba',expectedSeq:91});
   expect(rankedCupView(cup,identity).active?.npcSemi).toBeUndefined();
   const loss=recordRankedCupLeg(cup,leg(b,false))!;
   expect(rankedCupBinding(loss)).toBeUndefined();
   const view=rankedCupView(loss,identity);
   expect(view.last).toMatchObject({placement:'semifinal',npcSemi:{simulated:true},npcFinal:{simulated:true}});
   expect(view.last?.playerLegs).toHaveLength(1);expect(view.last?.winnerId).not.toBe('you');
   expect(view.career).toMatchObject({actualWins:0,actualLosses:1,championships:0});
   expect(validRankedCup(loss,evidence(loss,league,91),league)).toBe(true);
   expect(recordRankedCupLeg(loss,leg(b,true))).toBeUndefined();
 });
 it('only a genuine semifinal win admits the exact NPC finalist as an actual final, then credits the actual outcome',()=>{
   const league=mini(),cup=open(league),semi=recordRankedCupLeg(cup,leg(rankedCupBinding(cup)!,true))!;
   const next=rankedCupBinding(semi)!,view=rankedCupView(semi,identity);
   expect(next).toMatchObject({leg:1,expectedSeq:92,rivalId:view.active!.npcSemi!.winnerId});
   const expected=semi.active!.roster.find(p=>p.id===next.rivalId)!;
   expect(next.revisitClub).toBe(expected.role==='veteran'?expected.club:undefined);
   expect(recordRankedCupLeg(semi,{...leg(next,true),rivalId:semi.active!.roster[0].id})).toBeUndefined();
   const won=recordRankedCupLeg(semi,leg(next,true))!,lost=recordRankedCupLeg(semi,leg(next,false))!;
   expect(rankedCupView(won,identity).last).toMatchObject({placement:'champion',winnerId:'you'});
   expect(rankedCupView(lost,identity).last).toMatchObject({placement:'runner-up',winnerId:next.rivalId});
   expect(rankedCupView(won,identity).last?.npcFinal).toBeUndefined();
   expect(rankedCupView(won,identity).career).toMatchObject({actualWins:2,actualLosses:0,championships:1});
   expect(validRankedCup(won,evidence(won,league,92),league)).toBe(true);
   expect(validRankedCup(lost,evidence(lost,league,92),league)).toBe(true);
 });
 it('preserves withdrawals without rank/title and cannot reroll the visible NPC semifinal',()=>{
   const league=mini(),first=open(league),semi=recordRankedCupLeg(first,leg(rankedCupBinding(first)!,true))!;
   const expected=rankedCupView(semi,identity).active!.npcSemi;
   const cancelled=cancelRankedCup(semi)!;
   expect(cancelled.cancelled[0]?.legs).toEqual(semi.active!.legs);
   expect(rankedCupView(cancelled,identity).career.events).toBe(0);
   const retry=startRankedCup(cancelled,identity,{...delta(),matchSeq:91},league)!;
   const retrySemi=recordRankedCupLeg(retry,leg(rankedCupBinding(retry)!,true))!;
   expect(rankedCupView(retrySemi,identity).active?.npcSemi).toEqual(expected);
   expect(validRankedCup(retrySemi,evidence(retrySemi,league,92),league)).toBe(true);
   expect(validRankedCup(retrySemi,evidence(retrySemi,mini(false),92),mini(false))).toBe(false);
 });
 it('rejects forged identity, ranking prerequisite, roster, overlap, scores and impossible player final after loss',()=>{
   const league=mini(),cup=open(league),lost=recordRankedCupLeg(cup,leg(rankedCupBinding(cup)!,false))!,ev=evidence(lost,league,91);
   expect(validRankedCup({...lost,identity:'other'},ev,league)).toBe(false);
   expect(validRankedCup({...lost,completed:[{...lost.completed[0],qualifiedBy:2}]},ev,league)).toBe(false);
   expect(validRankedCup({...lost,completed:[{...lost.completed[0],roster:[...lost.completed[0]!.roster.slice(0,2),{id:'npc95',name:'Generated rival',club:0,role:'veteran'}]}]},ev,league)).toBe(false);
   expect(validRankedCup({...lost,completed:[{...lost.completed[0],legs:[...lost.completed[0]!.legs,{...lost.completed[0]!.legs[0],legIndex:1,seq:92}]}]},ev,league)).toBe(false);
   expect(validRankedCup(lost,{...ev,wins:ev.wins.slice(0,-1)+'1'},league)).toBe(false);
   expect(validRankedCup({...lost,completed:[{...lost.completed[0],startedSeq:86}]},ev,league)).toBe(false);
 });
});

describe('same Cup schedule, qualified Regional tier only',()=>{
 function completedOpen(won=true){
   const first=open(mini()),semi=recordRankedCupLeg(first,leg(rankedCupBinding(first)!,true))!;
   return recordRankedCupLeg(semi,leg(rankedCupBinding(semi)!,won))!;
 }
 function regionalDelta():DeltaState{
   const d=delta(),rivals=Object.fromEntries(FRONTIERS.slice(0,2).flatMap(c=>c.ordinaryRivals.map(p=>[p.name,{played:1,won:1}])));
   return {...d,matchSeq:92,world:{...d.world!,rivals}};
 }
 it('fair comparable Regional draw uses fixed canonical peers, no legacy veteran checklist, and validates exact signed leg identity',()=>{
   // Pure unit fixture only, not a signed career or claimed native play.
   const league=mini(),openWon=completedOpen(),base=delta(),stage=COMPARABLE_WORLD_GATES.regional;
   const d={...base,matchSeq:94,archive:{...base.archive!,comparableEconomyV1:freshSmoothEconomy(3)}};
   const peers=[...comparablePairs(identity,stage)].sort((a,b)=>b.reference-a.reference);
   const known=peers.at(-1)!;
   const match=(p:typeof known,n:number,rating:number):Extract<RatingEntry,{t:'match'}>=>({t:'match',seq:n,kind:'world',rival:p.name,opponentId:p.id,foe:p.reference,won:true,matchId:hex(n),rating,change:8,road:null});
   const log=[match(known,93,stage)];
   expect(selectComparableRegionalRoster(identity,log,92)).toBeUndefined();
   const road={defended:0,rating:stage,comparable:1 as const,fairRegionalLog:log};
   expect(rankedRegionalCupAccess(d,league,openWon,1,{...road,fairRegionalLog:undefined})).toMatchObject({ready:false,reason:'veteran-roster-required'});
   expect(rankedRegionalCupAccess(d,league,undefined,1,road)).toMatchObject({ready:false,reason:'open-champion-required'});
   expect(rankedRegionalCupAccess(d,league,openWon,1,{...road,rating:stage-1})).toMatchObject({ready:false,reason:'rating-required'});
   const cup=startRankedCup(openWon,identity,d,league,'regional',undefined,1,road)!;
   expect(cup.active).toMatchObject({regionalComparableV1:1,qualifiedOpenBy:1});
   expect(cup.active!.roster[0].id).toBe(known.id);
   expect(new Set(cup.active!.roster.map(p=>p.id)).size).toBe(3);
   expect(selectComparableRegionalRoster(identity,[...log,match(peers[0]!,94,stage+8)],94)).toEqual(cup.active!.roster);
   const ev=evidence(cup,league,94);
   expect(validRankedCup(cup,ev,league,eligibleClubRevisitPairs(d),undefined,log)).toBe(true);
   expect(validRankedCup(cup,ev,league,eligibleClubRevisitPairs(d))).toBe(false);
   expect(validRankedCup({...cup,active:{...cup.active!,roster:[...cup.active!.roster].reverse()}},ev,league,eligibleClubRevisitPairs(d),undefined,log)).toBe(false);
   const failed=recordRankedCupLeg(cup,leg(rankedCupBinding(cup)!,false))!;
   const last:RatingEntry={...match(known,95,stage-8),kind:'cup',won:false,change:-8};
   expect(validRankedCup(failed,evidence(failed,league,95),league,eligibleClubRevisitPairs(d),undefined,[...log,last])).toBe(true);
   expect(validRankedCup(failed,evidence(failed,league,95),league,eligibleClubRevisitPairs(d),undefined,[...log,{...last,foe:known.reference+1}])).toBe(false);
 });
 it('rotates only on completed Regional editions in the opted-in draw and freezes the actual first opponent',()=>{
   const league=mini(),openWon=completedOpen(),d=regionalDelta(),met=eligibleClubRevisitPairs(d);
   const start=(c:RankedCupV1,seq:number)=>startRankedCup(c,identity,{...d,matchSeq:seq},league,'regional',undefined,1)!;
   const first=start(openWon,92),control=startRankedCup(openWon,identity,d,league,'regional')!;
   expect(first.active!.roster).toEqual(control.active!.roster);
   const cancelled=cancelRankedCup(first)!,retry=start(cancelled,92);
   expect(retry.active!.roster).toEqual(first.active!.roster);
   const finished=recordRankedCupLeg(retry,leg(rankedCupBinding(retry)!,false))!;
   const later={...d,matchSeq:93},preview=rankedRegionalCupAccess(later,league,finished,1);
   const next=start(finished,93);
   expect(next.active!.roster.map(p=>p.name)).toEqual(met.slice(1,4).map(p=>p.rival));
   expect(preview.ready&&preview.roster).toEqual(next.active!.roster);
   expect(rankedCupBinding(next)!.rivalId).toBe(next.active!.roster[0].id);
   expect(rankedRegionalCupAccess(later,league,finished)).toMatchObject({ready:true,roster:first.active!.roster});
   expect(validRankedCup(next,evidence(next,league,93),league,met)).toBe(true);
   expect(validRankedCup(next,evidence(next,league,93),league)).toBe(false);
   const {regionalDrawV1:removed,...unmarked}=next.active! as typeof next.active & {regionalDrawV1?:1};
   expect(removed).toBe(1);
   expect(validRankedCup({...next,active:unmarked},evidence(next,league,93),league,met)).toBe(false);
   expect(validRankedCup(next,evidence(next,league,93),league,met.slice(0,3))).toBe(false);
   expect(validRankedCup({...next,active:{...next.active!,roster:first.active!.roster}},evidence(next,league,93),league,met)).toBe(false);
   expect(recordRankedCupLeg(finished,leg(rankedCupBinding(retry)!,false))).toBeUndefined();
   expect(next.completed).toEqual(finished.completed);
   const all=Array.from({length:met.length},(_,i)=>selectRankedRegionalRoster(met,i)![0].name);
   expect(all).toEqual(met.map(p=>p.rival));
   expect(selectRankedRegionalRoster(met,met.length)).toEqual(first.active!.roster);
 });
 it('blocks without genuine earlier Open champion or three lawful distinct veteran rivals',()=>{
   const league=mini(),d=regionalDelta(),openWon=completedOpen();
   expect(rankedRegionalCupAccess(d,league,undefined)).toEqual({ready:false,reason:'open-champion-required'});
   expect(rankedRegionalCupAccess(d,league,completedOpen(false))).toEqual({ready:false,reason:'open-champion-required'});
   expect(rankedRegionalCupAccess({...delta(),matchSeq:92},league,openWon)).toEqual({ready:false,reason:'veteran-roster-required'});
   expect(selectRankedRegionalRoster([{club:0,rival:'Mia & Leo'},{club:0,rival:'Mia & Leo'},{club:3,rival:'Bruno & Alba'}])).toBeUndefined();
   const access=rankedRegionalCupAccess(d,league,openWon);
   expect(access).toMatchObject({ready:true,qualifiedBy:1,qualifiedOpenBy:1});
   if(!access.ready)throw Error('fixture admission');
   expect(access.roster.map(r=>r.name)).toEqual(['Mia & Leo','Nora & Sam','Lina & Hugo']);
   expect(access.roster.every(r=>r.role==='veteran')).toBe(true);
   // Legacy Open receipt/result omits the new tier field; old behavior unchanged.
   expect(openWon.completed[0]).not.toHaveProperty('tier');
   expect(rankedCupView(openWon,identity).last).not.toHaveProperty('tier');
   expect(validRankedCup(openWon,evidence(openWon,league,92),league)).toBe(true);
 });
 it('binds real veteran semifinal and final; only real wins produce actual Regional championship/rank points',()=>{
   const league=mini(),openWon=completedOpen(),state=startRankedCup(openWon,identity,regionalDelta(),league,'regional')!;
   expect(state.active).toMatchObject({ordinal:2,tier:'regional',qualifiedOpenBy:1});
   const first=rankedCupBinding(state)!;
   expect(first).toMatchObject({leg:0,rivalName:'Mia & Leo',revisitClub:0});
   const lostSemi=recordRankedCupLeg(state,leg(first,false))!;
   expect(rankedCupBinding(lostSemi)).toBeUndefined();
   expect(rankedCupView(lostSemi,identity).last).toMatchObject({tier:'regional',placement:'semifinal',npcFinal:{simulated:true}});
   expect(rankedCupView(lostSemi,identity).last!.playerLegs).toHaveLength(1);
   expect(validRankedCup(lostSemi,evidence(lostSemi,league,93),league)).toBe(true);
   const semi=recordRankedCupLeg(state,leg(first,true))!,final=rankedCupBinding(semi)!;
   expect(final).toMatchObject({leg:1,rivalId:rankedCupView(semi,identity).active!.npcSemi!.winnerId});
   expect(typeof final.revisitClub).toBe('number');
   const champion=recordRankedCupLeg(semi,leg(final,true))!;
   expect(rankedCupView(champion,identity).last).toMatchObject({tier:'regional',placement:'champion',winnerId:'you'});
   expect(rankedCupView(champion,identity).last).not.toHaveProperty('npcFinal');
   expect(validRankedCup(champion,evidence(champion,league,94),league)).toBe(true);
   expect(actualRankedCycles(league,champion,identity)?.at(-1)).toMatchObject({tier:'regional',placement:'champion',points:POINTS.regional[4]});
   expect(actualRankedCycles(league,lostSemi,identity)?.at(-1)).toMatchObject({tier:'regional',placement:'semifinal',points:POINTS.regional[2]});
   const actualRegional=champion.completed[1]!;if(actualRegional.tier!=='regional')throw Error('expected Regional');
   const badProof={...champion,completed:[champion.completed[0]!,{...actualRegional,qualifiedOpenBy:2}]};
   expect(validRankedCup(badProof,evidence(champion,league,94),league)).toBe(false);
   expect(actualRankedCycles(league,badProof,identity)).toBeUndefined();
   const badRoster={...champion,completed:[champion.completed[0]!,{...champion.completed[1]!,roster:[...champion.completed[1]!.roster].reverse()}]};
   expect(validRankedCup(badRoster,evidence(champion,league,94),league)).toBe(false);
 });
});

describe('generated-world National and World tiers on the same knockout authority',()=>{
 const league=mini();
 const complete=(current:RankedCupV1,finalWon=true)=>{
   const semi=recordRankedCupLeg(current,leg(rankedCupBinding(current)!,true))!;
   return recordRankedCupLeg(semi,leg(rankedCupBinding(semi)!,finalWon))!;
 };
 function mature(matchSeq:number):DeltaState{
   const d=delta(),rivals=Object.fromEntries(FRONTIERS.slice(0,2).flatMap(c=>c.ordinaryRivals.map(p=>[p.name,{played:1,won:1}])));
   return {...d,matchSeq,world:{...d.world!,rivals}};
 }
 it('requires earlier actual Regional champion, then National champion; a runner-up is not admission',()=>{
   const openWon=complete(open(league)),regionalStart=startRankedCup(openWon,identity,mature(92),league,'regional')!;
   const regionalRunnerUp=complete(regionalStart,false);
   expect(rankedNationalCupAccess(mature(94),league,regionalRunnerUp)).toEqual({ready:false,reason:'regional-champion-required'});
   expect(startRankedCup(regionalRunnerUp,identity,mature(94),league,'national')).toBeUndefined();
   const regionalWon=complete(regionalStart);
   const access=rankedNationalCupAccess(mature(94),league,regionalWon);
   expect(access).toMatchObject({ready:true,qualifiedTierBy:2,worldWeek:23});
   expect(rankedWorldCupAccess(mature(94),league,regionalWon)).toEqual({ready:false,reason:'national-champion-required'});
   if(!access.ready)throw Error('unit fixture admission');
   expect(access.roster.every(p=>p.role==='world'&&p.worldProfile.rating>=96&&p.worldProfile.rating<108&&p.worldProfile.authored===false)).toBe(true);
   // New generated event policy is explicit; legacy National receipts keep the exact historic roster.
   const revisedAccess=rankedNationalCupAccess(mature(94),league,regionalWon,2);
   expect(revisedAccess).toMatchObject({ready:true,rosterPolicy:2});
   const revised=startRankedCup(regionalWon,identity,mature(94),league,'national',2)!;
   expect(revised.active).toMatchObject({tier:'national',rosterPolicy:2});
   expect(new Set(revised.active!.roster.map(p=>p.worldProfile!.style)).size).toBe(3);
   expect(validRankedCup(revised,evidence(revised,league,94),league)).toBe(true);
   const revisedActive=revised.active!;
   if(revisedActive.tier!=='national')throw Error('expected National test');
   const {rosterPolicy:_,...withoutPolicy}=revisedActive;
   expect(validRankedCup({...revised,active:withoutPolicy},evidence(revised,league,94),league)).toBe(false);
   expect(validRankedCup({...revised,active:{...revisedActive,rosterPolicy:1}},evidence(revised,league,94),league)).toBe(false);
   expect(startRankedCup(regionalWon,identity,mature(94),league,'open',2)).toBeUndefined();
   const nationalStart=startRankedCup(regionalWon,identity,mature(94),league,'national')!,first=rankedCupBinding(nationalStart)!;
   expect(nationalStart.active).not.toHaveProperty('rosterPolicy');
   expect(validRankedCup(nationalStart,evidence(nationalStart,league,94),league)).toBe(true);
   expect(first.worldProfile).toEqual(access.roster[0].worldProfile);expect(first.revisitClub).toBeUndefined();
   expect(first.rivalId).toBe(first.worldProfile!.pairId);
   const actualLost=recordRankedCupLeg(nationalStart,leg(first,false))!;
   expect(rankedCupBinding(actualLost)).toBeUndefined();
   expect(rankedCupView(actualLost,identity).last).toMatchObject({tier:'national',placement:'semifinal',npcFinal:{simulated:true}});
   expect(rankedCupView(actualLost,identity).last!.playerLegs).toHaveLength(1);
   expect(validRankedCup(actualLost,evidence(actualLost,league,95),league)).toBe(true);
   expect(actualRankedCycles(league,actualLost,identity)?.at(-1)).toMatchObject({tier:'national',points:POINTS.national[2]});
   const nationalRunnerUp=complete(nationalStart,false);
   expect(rankedWorldCupAccess(mature(96),league,nationalRunnerUp)).toEqual({ready:false,reason:'national-champion-required'});
   const nationalWon=complete(nationalStart),worldAccess=rankedWorldCupAccess(mature(96),league,nationalWon);
   expect(worldAccess).toMatchObject({ready:true,qualifiedTierBy:3,worldWeek:24});
   if(!worldAccess.ready)throw Error('unit fixture World admission');
   expect(worldAccess.roster.every(p=>p.role==='world'&&p.worldProfile.rating>=108)).toBe(true);
   const worldStart=startRankedCup(nationalWon,identity,mature(96),league,'world')!,worldSemi=recordRankedCupLeg(worldStart,leg(rankedCupBinding(worldStart)!,true))!;
   const worldFinal=rankedCupBinding(worldSemi)!;
   expect(worldFinal.worldProfile?.pairId).toBe(rankedCupView(worldSemi,identity).active?.npcSemi?.winnerId);
   expect(worldFinal.worldProfile?.week).toBe(24);
   const worldWon=recordRankedCupLeg(worldSemi,leg(worldFinal,true))!;
   expect(rankedCupView(worldWon,identity).last).toMatchObject({tier:'world',placement:'champion',winnerId:'you'});
   expect(validRankedCup(worldWon,evidence(worldWon,league,98),league)).toBe(true);
   expect(actualRankedCycles(league,worldWon,identity)?.at(-1)).toMatchObject({tier:'world',points:POINTS.tour[4]});
   const active=worldStart.active!;
   if(active.tier!=='world')throw Error('expected World fixture');
   const wrongWeek={...worldStart,active:{...active,worldWeek:25}};
   expect(validRankedCup(wrongWeek,evidence(worldStart,league,96),league)).toBe(false);
   const wrongAxes={...worldStart,active:{...active,roster:active.roster.map((p,i)=>i===0?{...p,worldProfile:{...p.worldProfile!,axes:{...p.worldProfile!.axes,power:1}}}:p)}};
   expect(validRankedCup(wrongAxes,evidence(worldStart,league,96),league)).toBe(false);
   const wrongQualification={...worldStart,active:{...active,qualifiedTierBy:2}};
   expect(validRankedCup(wrongQualification,evidence(worldStart,league,96),league)).toBe(false);
 });
 it('only admits generated draw policy 3 in the isolated test, binds both legs and cannot redraw by withdrawal',()=>{
   // Existing unit admission fixture, not an actual National or World career.
   const openWon=complete(open(league)),regionalStart=startRankedCup(openWon,identity,mature(92),league,'regional')!;
   const regionalWon=complete(regionalStart),regionalRunnerUp=complete(regionalStart,false);
   expect(rankedNationalCupAccess(mature(94),league,regionalRunnerUp,3)).toEqual({ready:false,reason:'regional-champion-required'});
   expect(rankedWorldCupAccess(mature(94),league,regionalWon,3)).toEqual({ready:false,reason:'national-champion-required'});
   expect(startRankedCup(regionalRunnerUp,identity,mature(94),league,'national',3)).toBeUndefined();
   expect(startRankedCup(regionalWon,identity,mature(94),league,'regional',3)).toBeUndefined();
   const national=startRankedCup(regionalWon,identity,mature(94),league,'national',3)!;
   expect(national.active).toMatchObject({rosterPolicy:3,worldWeek:23});
   const oldNational=startRankedCup(regionalWon,identity,mature(94),league,'national',2)!;
   expect(national.completed).toEqual(oldNational.completed);
   expect(national.active!.roster.map(p=>p.id).sort()).toEqual(oldNational.active!.roster.map(p=>p.id).sort());
   const ev=evidence(national,league,94),pool=eligibleClubRevisitPairs(mature(94));
   expect(validRankedCup(national,ev,league,pool,1)).toBe(true);
   expect(validRankedCup(national,ev,league,pool)).toBe(false);
   expect(validRankedCup(oldNational,ev,league,pool,1)).toBe(false);
   expect(validRankedCup(oldNational,ev,league,pool)).toBe(true);
   const roundtrip=JSON.parse(JSON.stringify(national)) as RankedCupV1;
   expect(validRankedCup(roundtrip,ev,league,pool,1)).toBe(true);
   expect(rankedCupBinding(roundtrip)).toEqual(rankedCupBinding(national));
   const wrong={...national,active:{...national.active!,roster:[national.active!.roster[1],national.active!.roster[0],national.active!.roster[2]]}};
   expect(validRankedCup(wrong,ev,league,pool,1)).toBe(false);
   const binding=rankedCupBinding(national)!;
   const semi=recordRankedCupLeg(national,leg(binding,true))!,finalist=rankedCupBinding(semi)!;
   expect(finalist.rivalId).toBe(rankedCupView(semi,identity).active!.npcSemi!.winnerId);
   expect(recordRankedCupLeg(semi,{...leg(finalist,true),rivalId:binding.rivalId})).toBeUndefined();
   const retry=startRankedCup(cancelRankedCup(semi)!,identity,mature(95),league,'national',3)!;
   expect(retry.active!.roster).toEqual(national.active!.roster);
   const retrySemi=recordRankedCupLeg(retry,leg(rankedCupBinding(retry)!,true))!;
   expect(rankedCupBinding(retrySemi)!.rivalId).toBe(finalist.rivalId);
   expect(rankedCupView(retrySemi,identity).active!.npcSemi).toEqual(rankedCupView(semi,identity).active!.npcSemi);
   expect(validRankedCup(retrySemi,evidence(retrySemi,league,96),league,pool,1)).toBe(true);
   const nationalWon=recordRankedCupLeg(semi,leg(finalist,true))!;
   const world=startRankedCup(nationalWon,identity,mature(96),league,'world',3)!;
   expect(world.active).toMatchObject({tier:'world',rosterPolicy:3,worldWeek:24});
   expect(validRankedCup(world,evidence(world,league,96),league,pool,1)).toBe(true);
   expect(validRankedCup(world,evidence(world,league,96),league,pool)).toBe(false);
 });

});
