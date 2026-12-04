import { describe,it,expect } from 'vitest';
import { createInitialAthleteState } from '../../src/core/engine';
import { playLocalFixture,nextLocalFixture } from '../../src/core/match/localLeague';
import { canEnterCup,enterCup,playCupRound,withdrawCup,validCupProgress } from '../../src/core/match/cup';
import { serializeEnvelope,parseAndVerifyEnvelope } from '../../src/adapters/storage/saveStorage';
import type { AthleteState } from '../../src/core/types';
const ready=(s:AthleteState):AthleteState=>({...s,readiness:{energy:100,nutrition:100,morale:100,fatigue:0}});
function career(seed:number){
  let s={...createInitialAthleteState('cafe_runner',seed),careerStarted:true};
  for(let i=0;i<3;i++)s=playLocalFixture(ready(s),nextLocalFixture(s).id,seed,i).state;
  return s;
}
describe('Knockout cup',()=>{
  it('settles each round once, preserves league, and persists all three possible finishes',()=>{
    const outcomes=new Set<string>();
    for(let seed=1;seed<=80;seed++){
      const s=career(seed*1000);
      expect(canEnterCup(s)).toBe(true);
      let c=enterCup(s).state;
      expect(enterCup(c).state).toBe(c);
      for(let i=0;i<2&&c.story.cups?.latest.status==='active';i++){
        c=ready(c);const r=playCupRound(c,1,i,seed*1000);
        expect(r.error).toBeUndefined();
        expect(r.state.economy.cashCents-c.economy.cashCents).toBe(r.receipt!.cashCents);
        expect(r.state.league).toEqual(s.league);
        expect(playCupRound(r.state,1,i,seed*1000).state).toBe(r.state);
        c=parseAndVerifyEnvelope(serializeEnvelope(r.state,seed*1000)).state!;
        expect(c).not.toBeNull();
      }
      expect(canEnterCup(c)).toBe(false);expect(validCupProgress(c.story.cups,c)).toBe(true);
      outcomes.add(c.story.cups!.latest.status);
    }
    expect([...outcomes].sort()).toEqual(['champion','eliminated','runner_up']);
  });
  it('withdrawal consumes the entry without rewards and invalid bracket imports are rejected',()=>{
    const s=career(1000),c=enterCup(s).state,w=withdrawCup(c);
    expect(w.economy).toBe(s.economy);expect(canEnterCup(w)).toBe(false);
    const bad={...c,story:{...c.story,cups:{...c.story.cups!,latest:{...c.story.cups!.latest,status:'champion' as const}}}};
    expect(parseAndVerifyEnvelope(serializeEnvelope(bad,1000)).state).toBeNull();
    expect(parseAndVerifyEnvelope(serializeEnvelope(s,1000)).state).not.toBeNull();
  });
});
