import {describe,expect,it} from 'vitest';
import { createArchiveCareer } from '../v10g/sportFirst';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import type { DeltaState } from '../w19/deltaEngine';
import { startRankedEvent, rankedEventBinding, recordRankedLeg, type RankedPlayerLeg, type RankedEventBinding, type RankedWorldV1 } from './rankedWorld';
import { rankedCupAccess, startRankedCup, rankedCupBinding, recordRankedCupLeg, cancelRankedCup, rankedCupView, selectRankedCupRoster, validRankedCup, type RankedCupV1 } from './rankedCup';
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
