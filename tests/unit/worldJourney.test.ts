import {describe,it,expect} from 'vitest';
import {createInitialAthleteState,canStartActivity,startActivity,processClockTick,stopActiveActivity} from '../../src/core/engine';
import {worldJourney,COASTAL_EXCHANGE,ARENA_EXCHANGE,careerVenue,partnershipMemories,maraAdvice,rafiAdvice} from '../../src/core/world/worldJourney';
import {playLocalFixture,nextLocalFixture} from '../../src/core/match/localLeague';
import {parseAndVerifyEnvelope,serializeEnvelope} from '../../src/adapters/storage/saveStorage';
import type {AthleteState} from '../../src/core/types';
const ready=(s:AthleteState)=>({...s,readiness:{energy:100,nutrition:100,morale:100,fatigue:0}});
const initial=()=>ready({...createInitialAthleteState('cafe_runner',1000),careerStarted:true});
function qualified(count=6){
 let s=initial();
 for(let i=0;i<count;i++){
  s=ready({...s,axes:{power:25,agility:25,control:25},story:{...s.story,completedTrainingSessions:i+1}});
  const r=playLocalFixture(s,nextLocalFixture(s).id,2000+i,i);
  expect(r.receipt).toBeDefined();s=r.state;
 }
 return ready(s);
}
describe('Regional journey and story',()=>{
 it('discloses story after first real match; does not gate existing play or unlock academy early',()=>{
  const s=initial();expect(worldJourney(s).visible).toBe(false);
  expect(canStartActivity(s,COASTAL_EXCHANGE).allowed).toBe(false);
  const r=playLocalFixture(s,nextLocalFixture(s).id,2000,0);
  expect(r.receipt).toBeDefined();expect(worldJourney(r.state).visible).toBe(true);
  expect(worldJourney(r.state).chapter).toBe('A photograph at the club');
  expect(worldJourney(r.state).open).toBe(false);
 });
 it('qualifies via actual league results, offers free practice and saves earned clue only on completion',()=>{
  const s=qualified();
  expect(worldJourney(s).open).toBe(true);expect(worldJourney(s).venue).toBe('Coastal Academy');
  expect(canStartActivity(s,COASTAL_EXCHANGE).allowed).toBe(true);
  const active=startActivity(s,COASTAL_EXCHANGE,s.lastTickAtMs).state;
  expect(active.activeActivity?.activityId).toBe(COASTAL_EXCHANGE);
  const partial=stopActiveActivity(active,active.activeActivity!.startedAtMs+6000).state;
  expect(worldJourney(partial).visited).toBe(false);
  const done=processClockTick(active,active.activeActivity!.endsAtMs);
  expect(worldJourney(done).visited).toBe(true);
  expect(worldJourney(done).chapter).toBe('The missing name');
  expect(partnershipMemories(s).map(m=>m.id)).toEqual(['photo','invitation']);
  expect(partnershipMemories(partial)).toEqual(partnershipMemories(s));
  expect(partnershipMemories(done).map(m=>m.id)).toEqual(['photo','invitation','archive']);
  expect(maraAdvice({...done,readiness:{...done.readiness,energy:10}})).toMatch(/Recover first/);
  expect(done.economy.cashCents).toBe(s.economy.cashCents);
  expect(done.story.completedTrainingSessions).toBe(s.story.completedTrainingSessions+1);
  expect(done.skills.tactical_iq).not.toEqual(s.skills.tactical_iq);
  const restored=parseAndVerifyEnvelope(serializeEnvelope(done,3000)).state!;
  expect(worldJourney(restored)).toEqual(worldJourney(done));
  expect(partnershipMemories(restored)).toEqual(partnershipMemories(done));
  expect(stopActiveActivity(restored,restored.lastTickAtMs).state).toBe(restored);
 });
 it('rejects impossible earned story flag and accepts old saves without it',()=>{
  const s=initial();
  expect(parseAndVerifyEnvelope(serializeEnvelope(s,2000)).state).not.toBeNull();
  expect(parseAndVerifyEnvelope(serializeEnvelope({...s,story:{...s.story,coastalAcademyVisited:true}},2000)).state).toBeNull();
  expect(careerVenue('champion')).toBe('Champions Arena');
  expect(parseAndVerifyEnvelope(serializeEnvelope({...s,story:{...s.story,championsArenaVisited:true}},2000)).state).toBeNull();
 });
});

describe('Champions arena and optional story resolution',()=>{
 function visit(s:AthleteState,id:string){
  const active=startActivity(ready(s),id,s.lastTickAtMs).state;
  expect(active.activeActivity?.activityId).toBe(id);
  return processClockTick(active,active.activeActivity!.endsAtMs);
 }
 it('opens independently of story and title, and supports either visit order',()=>{
  const s=qualified(12);
  expect(worldJourney(s).champion).toBe(true);
  expect(worldJourney(s).titleWon).toBe(false);
  expect(canStartActivity(qualified(),ARENA_EXCHANGE).allowed).toBe(false);
  const active=startActivity(s,ARENA_EXCHANGE,s.lastTickAtMs).state;
  const partial=stopActiveActivity(active,active.activeActivity!.startedAtMs+7000).state;
  expect(worldJourney(partial).arenaVisited).toBe(false);
  const arena=visit(s,ARENA_EXCHANGE);
  expect(worldJourney(arena).arenaVisited).toBe(true);
  expect(worldJourney(arena).resolved).toBe(false);
  expect(arena.economy.cashCents).toBe(s.economy.cashCents);
  const both=visit(arena,COASTAL_EXCHANGE);
  const reverse=visit(visit(s,COASTAL_EXCHANGE),ARENA_EXCHANGE);
  expect(worldJourney(both).resolved).toBe(true);
  expect(partnershipMemories(both)).toEqual(partnershipMemories(reverse));
  expect(partnershipMemories(both).map(m=>m.id)).toEqual(['photo','invitation','archive','arena','reunion']);
  const restored=parseAndVerifyEnvelope(serializeEnvelope(both,both.lastTickAtMs)).state!;
  expect(partnershipMemories(restored)).toEqual(partnershipMemories(both));
  expect(rafiAdvice({...restored,readiness:{...restored.readiness,energy:10}})).toMatch(/Rest before/);
  expect(partnershipMemories(visit(restored,ARENA_EXCHANGE))).toEqual(partnershipMemories(both));
  const next=ready(restored);
  expect(playLocalFixture(next,nextLocalFixture(next).id,next.lastTickAtMs+100,next.league.totalPlayed).receipt).toBeDefined();
 });
});
