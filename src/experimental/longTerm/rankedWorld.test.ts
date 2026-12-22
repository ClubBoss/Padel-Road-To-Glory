import {describe,expect,it} from 'vitest';
import {cancelRankedEvent, rankedEventBinding, rankedRoster, rankedWorldView, recordRankedLeg, startRankedEvent, validRankedWorld, RANKED_PLAYER, RANKED_SEASON_EVENTS, type RankedWorldV1, type RankedPlayerLeg} from './rankedWorld';
const identity='qa-ranked-test',start=85;
const hex=(n:number)=>n.toString(16).padStart(14,'0');
const leg=(state:RankedWorldV1,won:boolean,loserGames=3):RankedPlayerLeg=>{
  const binding=rankedEventBinding(state)!;
  return {eventOrdinal:binding.ordinal,legIndex:binding.leg,seq:binding.expectedSeq,matchId:hex(binding.expectedSeq),
    setupDigest:hex(binding.expectedSeq+100000),rivalId:binding.rivalId,won,gamesFor:won?(loserGames<3?4:5):loserGames,gamesAgainst:won?loserGames:(loserGames<3?4:5)};
};
const fresh=()=>startRankedEvent(undefined,identity,start)!;
const finish=(initial:RankedWorldV1,a=true,b=false,k=3)=>{
  const first=recordRankedLeg(initial,leg(initial,a,k))!;
  return recordRankedLeg(first,leg(first,b,k))!;
};
const evidence=(state:RankedWorldV1,seq:number)=>{
  const entries=[...state.completed,...state.cancelled,...(state.active?[state.active]:[])].flatMap(e=>e.legs);
  const wins=Array<string>(seq).fill('0'),earnedSets=Array.from({length:seq},(_,i)=>'quick:'+(i+1));
  for(const l of entries){wins[l.seq-1]=l.won?'1':'0';earnedSets[l.seq-1]=l.matchId;}
  return {identity,matchSeq:seq,wins:wins.join(''),earnedSets};
};
describe('ranked mini-league TEST',()=>{
  it('uses fixed authorized named roster and exact player legs, with no synthetic player or NPC result before completion',()=>{
    expect(rankedRoster().map(p=>p.name)).toEqual(['Bruno & Alba','Santi & Clara']);
    const state=fresh(),initial=rankedWorldView(state,identity);
    expect(initial.last).toBeUndefined();expect(initial.active?.next.name).toBe('Bruno & Alba');
    expect(startRankedEvent(state,identity,start)).toBeUndefined();
    const firstLeg=leg(state,true),first=recordRankedLeg(state,firstLeg)!;
    expect(rankedWorldView(first,identity).active?.next.name).toBe('Santi & Clara');
    expect(rankedWorldView(first,identity).careerTable.every(r=>r.played===0)).toBe(true);
    expect(recordRankedLeg(first,firstLeg)).toBeUndefined();
    expect(recordRankedLeg(first,{...leg(first,true),matchId:firstLeg.matchId})).toBeUndefined();
    expect(recordRankedLeg(first,{...leg(first,true),seq:start+3})).toBeUndefined();
    expect(recordRankedLeg(first,{...leg(first,true),rivalId:firstLeg.rivalId})).toBeUndefined();
    expect(recordRankedLeg(first,{...leg(first,true),won:false})).toBeUndefined();
    expect(recordRankedLeg(first,{...leg(first,true),gamesFor:6})).toBeUndefined();
    const last=recordRankedLeg(first,leg(first,false))!,view=rankedWorldView(last,identity);
    expect(view.active).toBeUndefined();expect(view.completedEvents).toBe(1);
    expect(view.last?.playerLegs).toHaveLength(2);expect(view.last?.npc.simulated).toBe(true);
    expect(view.last?.table.find(r=>r.id===RANKED_PLAYER)).toMatchObject({played:2,wins:1,losses:1});
    expect(recordRankedLeg(last,leg(first,false))).toBeUndefined();
    expect(validRankedWorld(last,evidence(last,start+2))).toBe(true);
  });
  it('accepts only terminal scores from the existing short-set-v1 law, including real 4–1 and 5–4 finals',()=>{
    for(const k of [0,1,2,3,4])for(const won of [true,false]){
      const state=fresh(),l=leg(state,won,k);
      expect(recordRankedLeg(state,l)).toBeDefined();
    }
    const state=fresh(),l=leg(state,true,1);
    expect(recordRankedLeg(state,{...l,gamesFor:4,gamesAgainst:3})).toBeUndefined();
    expect(recordRankedLeg(state,{...l,gamesFor:5,gamesAgainst:1})).toBeUndefined();
    expect(recordRankedLeg(state,{...l,gamesFor:4,gamesAgainst:4})).toBeUndefined();
    expect(recordRankedLeg(state,{...l,gamesFor:6,gamesAgainst:4})).toBeUndefined();
  });
  it('preserves authentic abandoned first leg, no ranking credit, deterministic NPC matchup cannot reroll',()=>{
    const state=fresh(),first=recordRankedLeg(state,leg(state,false))!,abandoned=cancelRankedEvent(first)!;
    expect(abandoned.cancelled[0]?.legs).toEqual(first.active?.legs);
    expect(validRankedWorld(abandoned,evidence(abandoned,start+1))).toBe(true);
    const retry=startRankedEvent(abandoned,identity,start+1)!;
    expect(retry.active?.ordinal).toBe(2);
    expect(rankedWorldView(retry,identity)).toMatchObject({completedEvents:0,abandonedEvents:1});
    expect(rankedWorldView(retry,identity).last).toBeUndefined();
    const completed=finish(retry),sameCycle=finish(fresh());
    expect(rankedWorldView(completed,identity).last?.npc).toEqual(rankedWorldView(sameCycle,identity).last?.npc);
    expect(rankedWorldView(completed,identity).careerTable.find(r=>r.id===RANKED_PLAYER)?.played).toBe(2);
    expect(validRankedWorld(completed,evidence(completed,start+3))).toBe(true);
    expect(cancelRankedEvent(completed)).toBeUndefined();
    expect(startRankedEvent(abandoned,identity,start)).toBeUndefined();
    const skipped=cancelRankedEvent(fresh())!;
    expect(validRankedWorld(skipped,evidence(skipped,start))).toBe(true);
  });
  it('strictly binds event chronology, exact real outcome history and signed match IDs',()=>{
    const state=finish(fresh()),ev=evidence(state,start+2);
    expect(validRankedWorld(undefined,ev)).toBe(false);
    expect(validRankedWorld({...state,nextOrdinal:8},ev)).toBe(false);
    expect(validRankedWorld({...state,identity:'other'},ev)).toBe(false);
    expect(validRankedWorld({...state,completed:[state.completed[0],state.completed[0]]},ev)).toBe(false);
    expect(validRankedWorld(state,{...ev,wins:ev.wins.slice(0,-2)+'00'})).toBe(false);
    expect(validRankedWorld(state,{...ev,earnedSets:ev.earnedSets.slice(0,-1).concat('forged')})).toBe(false);
    expect(validRankedWorld({...state,completed:state.completed.map(c=>({...c,legs:[...c.legs].reverse()}))},ev)).toBe(false);
    expect(validRankedWorld(fresh(),evidence(fresh(),start+1))).toBe(false);
    expect(validRankedWorld({...state,extra:true},ev)).toBe(false);
  });
  it('shares first place when all sporting tie-breaks tie; no alphabetic title',()=>{
    const npc=rankedWorldView(finish(fresh()),identity).last!.npc,k=Math.min(npc.gamesA,npc.gamesB);
    const aWon=npc.winnerId===npc.a.id;
    const cycle=finish(fresh(),aWon,!aWon,k),table=rankedWorldView(cycle,identity).last!.table;
    expect(table.map(r=>r.rank)).toEqual([1,1,1]);
    expect(rankedWorldView(cycle,identity).last!.winnerIds).toHaveLength(3);
  });
  it('retains career results across season reset and only ranks genuinely completed events',()=>{
    let state=fresh();
    for(let i=0;i<RANKED_SEASON_EVENTS;i++){
      state=finish(state,true,true);
      if(i<RANKED_SEASON_EVENTS-1)state=startRankedEvent(state,identity,start+2*(i+1))!;
    }
    const view=rankedWorldView(state,identity);
    expect(view.season).toBe(2);expect(view.seasonEvents).toBe(0);
    expect(view.seasonTable.every(r=>r.played===0)).toBe(true);
    expect(view.careerTable.find(r=>r.id===RANKED_PLAYER)?.wins).toBe(RANKED_SEASON_EVENTS*2);
    expect(validRankedWorld(state,evidence(state,start+RANKED_SEASON_EVENTS*2))).toBe(true);
  });
});
