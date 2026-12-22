import {describe,it,expect} from 'vitest';
import { digestOf } from '../liveSettlement/digest';
import { simulateWorld, POINTS } from './worldAscent';
import { startRankedEvent, rankedEventBinding, recordRankedLeg, cancelRankedEvent, type RankedWorldV1, type RankedEventBinding, type RankedPlayerLeg } from './rankedWorld';
import { selectRankedCupRoster, rankedCupBinding, recordRankedCupLeg, type RankedCupV1 } from './rankedCup';
import { actualRankedCycles, actualWorldRanking } from './actualWorldRanking';
const identity='actual-ranking-unit',hex=(n:number)=>n.toString(16).padStart(14,'0');
const leg=(b:RankedEventBinding,won:boolean):RankedPlayerLeg=>({eventOrdinal:b.ordinal,legIndex:b.leg,seq:b.expectedSeq,matchId:hex(b.expectedSeq),
 setupDigest:hex(b.expectedSeq+100000),rivalId:b.rivalId,won,gamesFor:won?4:1,gamesAgainst:won?1:4});
const completeMini=(previous:RankedWorldV1|undefined,seq:number,winBoth:boolean)=>{
 const start=startRankedEvent(previous,identity,seq)!;
 const after=recordRankedLeg(start,leg(rankedEventBinding(start)!,winBoth))!;
 return recordRankedLeg(after,leg(rankedEventBinding(after)!,winBoth))!;
};
const cup=(startedSeq:number,winner:boolean)=>{
 const roster=selectRankedCupRoster([{club:0,rival:'Mia & Leo'}])!;
 const active:RankedCupV1={v:1,identity,nextOrdinal:2,completed:[],cancelled:[],active:{ordinal:1,startedSeq,qualifiedBy:1,roster,legs:[]}};
 const semi=recordRankedCupLeg(active,leg(rankedCupBinding(active)!,winner))!;
 return winner?recordRankedCupLeg(semi,leg(rankedCupBinding(semi)!,true))!:semi;
};
describe('actual player ranking / independent NPC-only circuit TEST',()=>{
 it('keeps the previous simulated world projection bit-identical across warmup, weekly and season fixtures',()=>{
  const golden=[[0,'16437d12667633'],[1,'1e34cb82e8d706'],[6,'1d6a365733173e'],[21,'0226174856d7af']] as const;
  for(const [n,digest] of golden)expect(digestOf(simulateWorld({identity:'actual-rank-old-world-golden',weeks:Array.from({length:n},(_,i)=>({r:700+10*i,w:i%6}))}))).toBe(digest);
 });
 it('only scores genuine completed mini and Cup placements in chronological order; no stand-in player tournament',()=>{
  const mini=completeMini(undefined,85,true),knockout=cup(87,true);
  const cycles=actualRankedCycles(mini,knockout,identity)!;
  expect(cycles).toEqual([
    {format:'mini',ordinal:1,seq:87,placement:'place-1',points:POINTS.club[4]},
    {format:'cup',ordinal:1,seq:89,placement:'champion',points:POINTS.open[4]},
  ]);
  const actual=actualWorldRanking(mini,knockout,identity)!;
  expect(actual).toMatchObject({test:true,npcSimulated:true,cycles:2,points:POINTS.club[4]!+POINTS.open[4]!,season:1,seasonCycle:2,last:cycles[1]});
  expect(actual.ranking.filter(r=>!r.npcSimulated)).toEqual([{id:'you',name:'You',points:24,npcSimulated:false}]);
  expect(actual.ranking.filter(r=>r.npcSimulated)).toHaveLength(96);
  expect(actual.bestRank).toBeLessThanOrEqual(actual.rank);
  expect(actualWorldRanking(mini,knockout,identity)).toEqual(actual);
  const loss=actualWorldRanking(mini,cup(87,false),identity)!;
  expect(loss.last).toMatchObject({placement:'semifinal',points:POINTS.open[2]});
  expect(loss.ranking.filter(r=>r.npcSimulated)).toEqual(actual.ranking.filter(r=>r.npcSimulated));
  expect(loss.points).toBeLessThan(actual.points);
 });
 it('abandoned or unfinished events never advance ranking; duplicate/overlap or missing qualification fail closed',()=>{
  const mini=completeMini(undefined,85,true),active=startRankedEvent(mini,identity,87)!;
  const cancelled=cancelRankedEvent(active)!;
  expect(actualWorldRanking(active,undefined,identity)).toEqual(actualWorldRanking(mini,undefined,identity));
  expect(actualWorldRanking(cancelled,undefined,identity)).toEqual(actualWorldRanking(mini,undefined,identity));
  expect(actualWorldRanking(cancelRankedEvent(startRankedEvent(undefined,identity,85)!)!,undefined,identity)).toBeUndefined();
  expect(actualRankedCycles({...mini,completed:[...mini.completed,...mini.completed]},undefined,identity)).toBeUndefined();
  expect(actualRankedCycles(mini,cup(86,true),identity)).toBeUndefined();
  expect(actualRankedCycles(undefined,cup(87,true),identity)).toBeUndefined();
  expect(actualRankedCycles(mini,cup(87,true),'other')).toBeUndefined();
 });
 it('rolls 20 actual competition cycles without resetting career best rank; season points reset separately',()=>{
  let mini:RankedWorldV1|undefined;
  for(let i=0;i<20;i++)mini=completeMini(mini,85+i*2,true);
  const end=actualWorldRanking(mini,undefined,identity)!;
  expect(end).toMatchObject({cycles:20,points:160,season:2,seasonCycle:0,seasonRank:null});
  expect(end.seasonStandings.every(r=>r.points===0)).toBe(true);
  const next=actualWorldRanking(completeMini(mini,125,false),undefined,identity)!;
  expect(next).toMatchObject({cycles:21,points:155,season:2,seasonCycle:1});
  expect(next.bestRank).toBeLessThanOrEqual(end.bestRank);
  expect(next.seasonStandings.find(r=>r.id==='you')?.points).toBe(3);
 });
});
