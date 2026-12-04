import {describe,it,expect} from 'vitest';
import {createInitialAthleteState,startActivity,processClockTick,stopActiveActivity,selectPartner,canStartActivity} from '../../src/core/engine';
import {playLocalFixture,nextLocalFixture} from '../../src/core/match/localLeague';
import {pairRecord,partnerMilestone,PARTNER_DRILLS,partnerActivityBlocker} from '../../src/core/world/pairHistory';
import {parseAndVerifyEnvelope,serializeEnvelope} from '../../src/adapters/storage/saveStorage';
import type {AthleteState} from '../../src/core/types';
const ready=(s:AthleteState):AthleteState=>({...s,readiness:{energy:100,nutrition:100,morale:100,fatigue:0}});
describe('Shared career and earned partner activities',()=>{
 it('records competitive matches and fully completed joint sessions for the starting partner only',()=>{
  let s={...createInitialAthleteState('cafe_runner',1000),careerStarted:true};
  const id=s.selectedPartnerId,other=id==='partner_mateo'?'partner_sofia':'partner_mateo',drill=PARTNER_DRILLS[id]!;
  expect(canStartActivity(s,drill).allowed).toBe(false);
  for(let i=0;i<2;i++)s=playLocalFixture(ready(s),nextLocalFixture(s).id,2000+i,i).state;
  expect(pairRecord(s,id).played).toBe(2);
  const partial=startActivity(ready(s),'train_partner_session',3000).state;
  s=stopActiveActivity(partial,8000).state;expect(pairRecord(s,id).sessions).toBe(0);
  for(let i=0;i<3;i++){
   const started=startActivity(ready(s),'train_partner_session',10000+i*25000);
   expect(started.error).toBeUndefined();
   const switched=selectPartner(started.state,other).state;
   s=processClockTick(switched,started.state.activeActivity!.endsAtMs);
   expect(pairRecord(s,other).sessions).toBe(0);
   s=selectPartner(s,id).state;
  }
  expect(pairRecord(s,id).sessions).toBe(3);
  expect(partnerMilestone(s,id).drillUnlocked).toBe(true);
  expect(canStartActivity(ready(s),drill).allowed).toBe(true);
  expect(partnerActivityBlocker(selectPartner(s,other).state,drill)).toMatch(/another partner/);
  const trained=startActivity(ready(s),drill,100000);
  s=processClockTick(trained.state,trained.state.activeActivity!.endsAtMs);
  expect(pairRecord(s,id).sessions).toBe(4);
  const loaded=parseAndVerifyEnvelope(serializeEnvelope(s,130000)).state;
  expect(loaded?.story.pairHistory).toEqual(s.story.pairHistory);
 });
 it('preserves old saves and rejects history beyond actual matches or sessions',()=>{
  const s=createInitialAthleteState('cafe_runner',1000);
  expect(parseAndVerifyEnvelope(serializeEnvelope(s,1000)).state).not.toBeNull();
  const bad={...s,story:{...s.story,pairHistory:{[s.selectedPartnerId]:{played:1,wins:1,sessions:0}}}};
  expect(parseAndVerifyEnvelope(serializeEnvelope(bad,1000)).state).toBeNull();
 });
});
