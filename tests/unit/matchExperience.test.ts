import {describe,it,expect} from 'vitest';
import {createInitialAthleteState,addSkillXp} from '../../src/core/engine';
import {matchSkillExperience,validMatchSkillXp,MATCH_SKILL_XP_CAP} from '../../src/core/match/matchExperience';
import {simulatePracticeMatch} from '../../src/core/match/practiceMatch';
import {playLocalFixture,nextLocalFixture} from '../../src/core/match/localLeague';
import {enterCup,playCup} from '../../src/core/match/regionalCup';
import {parseAndVerifyEnvelope,serializeEnvelope} from '../../src/adapters/storage/saveStorage';
import type {MatchScoreEvent} from '../../src/core/match/contracts';
import type {AthleteState} from '../../src/core/types';
const start=()=>({...createInitialAthleteState('cafe_runner',1000),careerStarted:true});
const ready=(s:AthleteState)=>({...s,readiness:{energy:100,nutrition:100,morale:100,fatigue:0}});
describe('Experience from actual match contexts',()=>{
 it('credits evaluated contexts, not visual traces; caps repeated use and ignores forced errors',()=>{
  const sample=simulatePracticeMatch(start(),'experience-fixture').events[0]!;
  const events:MatchScoreEvent[]=Array.from({length:30},(_,eventIndex)=>({...sample,eventIndex,learningContext:'smash',shotType:'smash',winningPair:'opponent_pair',coordination:undefined}));
  expect(matchSkillExperience(events)).toEqual({power_hitting:MATCH_SKILL_XP_CAP});
  expect(matchSkillExperience([...events,...events])).toEqual({power_hitting:MATCH_SKILL_XP_CAP});
  expect(matchSkillExperience(events.map(e=>({...e,learningContext:undefined})))).toEqual({});
  expect(matchSkillExperience(events.map(e=>({...e,shotType:'unforced_error'})))).toEqual({});
  expect(matchSkillExperience(events.slice(0,6).map(e=>({...e,learningContext:'lob',coordination:{eventIndex:e.eventIndex,kind:'lob_reset',summary:'cover',chemistryDeltaHint:0}})))).toEqual({tactical_iq:2,partner_sync:2});
 });
 it('different tactical plans yield different usage experience in deterministic matches',()=>{
  let attack=0,defense=0,attackDefense=0,defenseAttack=0;
  const s=start(),before=JSON.stringify(s);
  for(let i=0;i<120;i++){
   const a=matchSkillExperience(simulatePracticeMatch(s,'usage:'+i,undefined,'net_pressure').events);
   const d=matchSkillExperience(simulatePracticeMatch(s,'usage:'+i,undefined,'patient_defense').events);
   attack+=a.power_hitting??0;defenseAttack+=d.power_hitting??0;
   defense+=d.footwork_speed??0;attackDefense+=a.footwork_speed??0;
   expect(Object.values(a).every(x=>x<=MATCH_SKILL_XP_CAP)).toBe(true);
  }
  expect(attack).toBeGreaterThan(defenseAttack);expect(defense).toBeGreaterThan(attackDefense);
  expect(JSON.stringify(s)).toBe(before);
 });
 it('settles league and cup skills once, preserves receipts on reload and rejects altered credit',()=>{
  let s=ready(start());
  for(let i=0;i<6;i++){
   s=ready({...s,axes:{power:25,agility:25,control:25},story:{...s.story,completedTrainingSessions:i+1}});
   const r=playLocalFixture(s,nextLocalFixture(s)!.id,2000+i,i);
   expect(r.receipt).toBeDefined();
   expect(r.receipt!.skillXp).toEqual(matchSkillExperience(r.receipt!.match.events));
   expect(r.state.skills).toEqual(addSkillXp(s.skills,r.receipt!.skillXp!));
   s=parseAndVerifyEnvelope(serializeEnvelope(r.state,3000)).state!;
   expect(s.skills).toEqual(r.state.skills);
   expect(playLocalFixture(s,r.receipt!.fixtureId,4000,i).state).toBe(s);
  }
  const last=s.league.results[s.league.results.length-1]!;
  const altered={...s,league:{...s.league,results:[...s.league.results.slice(0,-1),{...last,skillXp:{power_hitting:999}}]}};
  expect(parseAndVerifyEnvelope(serializeEnvelope(altered,3000)).state).toBeNull();
  const legacyEvents=last.match.events.map(({learningContext:_,...rest})=>rest);
  expect(validMatchSkillXp(undefined,legacyEvents)).toBe(true);
  expect(validMatchSkillXp({power_hitting:5},legacyEvents)).toBe(false);
  s=ready(enterCup(s).state);expect(s.story.cup).toBeDefined();
  const season=s.story.cup!.latest.season;
  const cup=playCup(s,season,0,5000);
  expect(cup.receipt).toBeDefined();
  expect(cup.receipt!.skillXp).toEqual(matchSkillExperience(cup.receipt!.match.events));
  expect(cup.state.skills).toEqual(addSkillXp(s.skills,cup.receipt!.skillXp!));
  const restored=parseAndVerifyEnvelope(serializeEnvelope(cup.state,6000)).state!;
  expect(restored.skills).toEqual(cup.state.skills);
  expect(playCup(restored,season,0,7000).state).toBe(restored);
 });
});
