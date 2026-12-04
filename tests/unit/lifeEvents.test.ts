import {describe,it,expect} from 'vitest';
import {createInitialAthleteState,processClockTick,computeExpectedWorkPayCents} from '../../src/core/engine';
import {playLocalFixture,nextLocalFixture} from '../../src/core/match/localLeague';
import {currentLifeEvent,chooseLifeEvent,lifeJournal,validLifeChoices} from '../../src/core/story/lifeEvents';
import {serializeEnvelope,parseAndVerifyEnvelope} from '../../src/adapters/storage/saveStorage';
import type {AthleteState} from '../../src/core/types';
function career(n:number):AthleteState{
  let s={...createInitialAthleteState('cafe_runner',1000),careerStarted:true};
  for(let i=0;i<n;i++){
    s={...s,readiness:{energy:100,nutrition:100,morale:100,fatigue:0},story:{...s.story,completedTrainingSessions:i+1}};
    const result=playLocalFixture(s,nextLocalFixture(s).id,1000+i,i);
    expect(result.error).toBeUndefined();s=result.state;
  }
  return s;
}
describe('Optional life opportunities',()=>{
  it('records a choice without paying extra rewards, uses real activity settlement and survives save/load',()=>{
    const s=career(1),cash=s.economy.cashCents;
    expect(currentLifeEvent(s)?.id).toBe('first_set');
    const chosen=chooseLifeEvent(s,'first_set','earn',2000);
    expect(chosen.error).toBeUndefined();
    expect(chosen.state.economy.cashCents).toBe(cash);
    expect(chosen.state.activeActivity?.activityId).toBe('work_cafe_shift');
    expect(chooseLifeEvent(chosen.state,'first_set','earn',2000).state).toBe(chosen.state);
    const restored=parseAndVerifyEnvelope(serializeEnvelope(chosen.state,2000)).state!;
    const done=processClockTick(restored,26000);
    expect(done.economy.cashCents).toBe(cash+computeExpectedWorkPayCents(s,'work_cafe_shift'));
    expect(lifeJournal(done)).toHaveLength(1);
    expect(currentLifeEvent(done)).toBeUndefined();
    expect(processClockTick(done,30000).economy.cashCents).toBe(done.economy.cashCents);
  });
  it('offers only latest milestone, decline changes no economy or readiness, and blocked choices remain available',()=>{
    const s=career(6);
    expect(currentLifeEvent(s)?.id).toBe('club_contacts');
    expect(chooseLifeEvent(s,'first_set','earn',8000).state).toBe(s);
    const pass=chooseLifeEvent(s,'club_contacts','pass',8000).state;
    expect(pass.economy).toBe(s.economy);expect(pass.readiness).toBe(s.readiness);
    expect(currentLifeEvent(pass)).toBeUndefined();
    const tired={...s,readiness:{...s.readiness,energy:0}};
    expect(chooseLifeEvent(tired,'club_contacts','courier',8000).state).toBe(tired);
    expect(currentLifeEvent(tired)?.id).toBe('club_contacts');
  });
  it('accepts legacy saves without choices and rejects unknown or forged option IDs',()=>{
    const s=career(1);
    expect(parseAndVerifyEnvelope(serializeEnvelope(s,2000)).state).not.toBeNull();
    expect(validLifeChoices({first_set:'earn'})).toBe(true);
    expect(validLifeChoices({first_set:'cash_bonus'})).toBe(false);
    expect(validLifeChoices({unknown:'pass'})).toBe(false);
    const bad={...s,story:{...s.story,lifeChoices:{first_set:'cash_bonus'}}};
    expect(parseAndVerifyEnvelope(serializeEnvelope(bad,2000)).state).toBeNull();
  });
});
