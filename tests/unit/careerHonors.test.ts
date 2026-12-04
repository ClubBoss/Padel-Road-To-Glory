import {describe,it,expect} from 'vitest';
import {createInitialAthleteState} from '../../src/core/engine';
import {careerHonors} from '../../src/core/progression/careerHonors';
describe('Career honors',()=>{
 it('derives achievements from actual counters without awarding currency',()=>{
  const s=createInitialAthleteState('cafe_runner',1000),before=JSON.stringify(s);
  expect(careerHonors(s).filter(x=>x.achieved)).toHaveLength(0);
  expect(careerHonors({...s,league:{...s.league,totalPlayed:3,totalWins:1}}).filter(x=>x.achieved).map(x=>x.id)).toEqual(['debut','first_win','first_season']);
  expect(JSON.stringify(s)).toBe(before);
 });
});
