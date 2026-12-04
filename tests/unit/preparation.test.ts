import {describe,it,expect} from 'vitest';
import {createInitialAthleteState,processClockTick} from '../../src/core/engine';
import {selectPrimaryRecommendation,selectIdleAlternatives} from '../../src/core/discovery/recommendation';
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

describe('Home preparation shortcut',()=>{
 it('offers the existing multi-step plan as a choice, not a mandatory replacement',()=>{
  let s={...createInitialAthleteState('cafe_runner',1000),careerStarted:true};
  for(let i=0;i<3;i++){
   s={...s,readiness:{energy:100,nutrition:100,morale:100,fatigue:0}};
   s=playLocalFixture(s,nextLocalFixture(s).id,1000,i).state;
  }
  const exhausted={...s,readiness:{energy:20,nutrition:20,morale:70,fatigue:60}};
  expect(preparationPlan(exhausted,'fresh')).toBeUndefined();
  expect(selectIdleAlternatives(exhausted,selectPrimaryRecommendation(exhausted,1000)).some(x=>x.id==='fresh_preparation')).toBe(false);
  // A reachable multi-stage preparation, including the next-season drill.
  const tired={...s,readiness:{energy:24,nutrition:75,morale:70,fatigue:20}};
  const plan=preparationPlan(tired,'fresh');
  expect(plan?.activities.length).toBeGreaterThanOrEqual(2);
  const primary=selectPrimaryRecommendation(tired,1000);
  expect(primary.id).toBe('recover_energy');
  const options=selectIdleAlternatives(tired,primary);
  expect(options.length).toBeLessThanOrEqual(2);
  expect(options[0]?.command).toEqual({type:'start_preparation',mode:'fresh'});
  expect(options[0]?.detail).toContain(plan!.seconds+'s');
  const started=startPreparationPlan(tired,'fresh',1000);
  expect(started.error).toBeUndefined();
  expect(selectIdleAlternatives(started.state,primary)).toEqual([]);
  expect(selectIdleAlternatives({...tired,league:createInitialAthleteState('cafe_runner',1000).league},primary).some(x=>x.id==='fresh_preparation')).toBe(false);
 });
});
