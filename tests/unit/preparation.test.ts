import {describe,it,expect} from 'vitest';
import {createInitialAthleteState,processClockTick} from '../../src/core/engine';
import {preparationPlan,startPreparationPlan} from '../../src/core/progression/preparation';
import {canPlayLocalFixture,nextLocalFixture,playLocalFixture} from '../../src/core/match/localLeague';
describe('Finite match preparation',()=>{
  it('predicts actual recovery and season training through legal queue settlement',()=>{
    let s={...createInitialAthleteState('cafe_runner',1000),careerStarted:true};
    for(let i=0;i<3;i++){
      s={...s,readiness:{energy:100,nutrition:100,morale:100,fatigue:0}};
      s=playLocalFixture(s,nextLocalFixture(s).id,1000,i).state;
    }
    const tired={...s,readiness:{energy:12,nutrition:10,morale:50,fatigue:75}};
    const original=JSON.stringify(tired);
    const plan=preparationPlan(tired,'quick')!;
    expect(plan).toBeDefined();expect(plan.activities.length).toBeLessThanOrEqual(3);
    const queued=startPreparationPlan(tired,'quick',1000);
    expect(queued.error).toBeUndefined();
    expect(startPreparationPlan(queued.state,'quick',1000).state).toBe(queued.state);
    const settled=processClockTick(queued.state,1000+plan.seconds*1000);
    expect(settled.readiness).toEqual(plan.readiness);
    expect(canPlayLocalFixture(settled,nextLocalFixture(settled).id)).toBeUndefined();
    expect(settled.economy.cashCents).toBe(tired.economy.cashCents);
    expect(JSON.stringify(tired)).toBe(original);
    expect(preparationPlan(settled,'quick')).toBeUndefined();
  });
  it('does not add unwanted plans to the initial tutorial',()=>{
    const s=createInitialAthleteState('cafe_runner',1000);
    expect(preparationPlan(s,'fresh')).toBeUndefined();
  });
});
