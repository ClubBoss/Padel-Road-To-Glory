import {describe,it,expect} from 'vitest';
import {createInitialAthleteState,startActivity,processClockTick} from '../../src/core/engine';
import {playLocalFixture,nextLocalFixture} from '../../src/core/match/localLeague';
import {signSeasonContract,contractOfferAvailable,contractStatus,SEASON_CONTRACTS} from '../../src/core/progression/seasonContracts';
import {serializeEnvelope,parseAndVerifyEnvelope} from '../../src/adapters/storage/saveStorage';
import type {AthleteState} from '../../src/core/types';
function match(s:AthleteState){
  const ready={...s,readiness:{energy:100,nutrition:100,morale:100,fatigue:0}};
  const r=playLocalFixture(ready,nextLocalFixture(ready).id,ready.lastTickAtMs+1,ready.league.totalPlayed);
  expect(r.error).toBeUndefined();return r.state;
}
function train(s:AthleteState){
  const r=startActivity({...s,readiness:{energy:100,nutrition:100,morale:100,fatigue:0}},'train_wall_drills',s.lastTickAtMs+1);
  expect(r.error).toBeUndefined();return processClockTick(r.state,r.state.activeActivity!.endsAtMs);
}
describe('Season contracts',()=>{
  it('signs one optional contract and pays exactly once at season end, across reloads',()=>{
    let s={...createInitialAthleteState('cafe_runner',1000),careerStarted:true};
    expect(contractOfferAvailable(s)).toBe(false);
    for(let i=0;i<3;i++)s=match(s);
    for(const def of SEASON_CONTRACTS){
      let c=signSeasonContract(s,def.id).state;
      expect(c.economy).toBe(s.economy);expect(contractStatus(c)?.active.id).toBe(def.id);
      expect(signSeasonContract(c,def.id).state).toBe(c);
      for(let i=0;i<3;i++){
        c=train(c);
        const cash=c.economy.cashCents;
        c=match(c);
        const r=c.league.results.at(-1)!;
        expect(c.economy.cashCents-cash).toBe(r.cashCents+(r.contractReward?.cashCents??0));
        if(i<2)expect(r.contractReward).toBeUndefined();
        c=parseAndVerifyEnvelope(serializeEnvelope(c,c.lastTickAtMs)).state!;
        expect(c).not.toBeNull();
      }
      const r=c.league.results.at(-1)!;
      const wins=c.league.results.slice(-3).filter(x=>x.match.winner==='player_pair').length;
      expect(r.contractReward?.cashCents).toBe(def.id==='performance'&&wins<2?0:def.cashCents);
      expect(c.story.contracts?.active).toBeUndefined();
      expect(playLocalFixture(c,r.fixtureId,c.lastTickAtMs,r.ordinal).state).toBe(c);
    }
  });
  it('allows a season without signing and rejects invalid imported contract definitions',()=>{
    let s={...createInitialAthleteState('club_intern',1000),careerStarted:true};
    for(let i=0;i<3;i++)s=match(s);
    s=train(s);s=match(s);
    expect(contractOfferAvailable(s)).toBe(false);
    expect(signSeasonContract(s,'club_ambassador').state).toBe(s);
    expect(s.league.results.at(-1)?.contractReward).toBeUndefined();
    const bad={...s,story:{...s.story,contracts:{active:{id:'forged',season:2,trainingAtSigning:0}}}} as unknown as AthleteState;
    expect(parseAndVerifyEnvelope(serializeEnvelope(bad,1000)).state).toBeNull();
  });
});
