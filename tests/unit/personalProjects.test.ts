import {describe,it,expect} from 'vitest';
import {createInitialAthleteState} from '../../src/core/engine';
import {playLocalFixture,nextLocalFixture} from '../../src/core/match/localLeague';
import {personalProjects,selectPersonalProject,selectedPersonalProject} from '../../src/core/progression/personalProjects';
import {serializeEnvelope,parseAndVerifyEnvelope} from '../../src/adapters/storage/saveStorage';
describe('Personal projects',()=>{
 it('are optional, persistent, reflect actual ownership, and never issue rewards',()=>{
  let s={...createInitialAthleteState('cafe_runner',1000),careerStarted:true};
  expect(selectPersonalProject(s,'home')).toBe(s);
  for(let i=0;i<3;i++){
   s={...s,readiness:{energy:100,nutrition:100,morale:100,fatigue:0}};
   s=playLocalFixture(s,nextLocalFixture(s).id,2000+i,i).state;
  }
  const chosen=selectPersonalProject(s,'home');
  expect(chosen.economy).toBe(s.economy);expect(chosen.readiness).toBe(s.readiness);
  expect(selectedPersonalProject(chosen)?.complete).toBe(false);
  const owned={...chosen,ownedItemIds:[...chosen.ownedItemIds,'bed_recovery_daybed','decor_calm_aquarium']};
  expect(selectedPersonalProject(owned)?.complete).toBe(true);
  expect(personalProjects(owned).length).toBe(3);
  expect(parseAndVerifyEnvelope(serializeEnvelope(chosen,3000)).state?.story.personalProject).toBe('home');
  expect(selectPersonalProject(chosen,null).story.personalProject).toBeNull();
 });
});
