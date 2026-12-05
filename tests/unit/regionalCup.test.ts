import {describe,it,expect} from 'vitest';
import {createInitialAthleteState,selectPartner} from '../../src/core/engine';
import {enterCup,playCup,cupFinished,cupEntryAvailable,eliteQualified,cupBlocker,cupRoundCount} from '../../src/core/match/regionalCup';
import {parseAndVerifyEnvelope,serializeEnvelope} from '../../src/adapters/storage/saveStorage';
import type {AthleteState} from '../../src/core/types';
import {ECONOMY} from '../../src/content/catalogs/economyConfig';
function eligible(seed:number):AthleteState{
 // Qualification fixture: use a coherent empty history only for the qualification gate test; integration below uses actual league receipts.
 return {...createInitialAthleteState('cafe_runner',1000+seed),careerStarted:true};
}
import {nextLocalFixture,playLocalFixture} from '../../src/core/match/localLeague';
function league(seed:number){
 let s=eligible(seed);
 for(let i=0;i<6;i++){
  s={...s,axes:{power:25,agility:25,control:25},readiness:{energy:100,nutrition:100,morale:100,fatigue:0},story:{...s.story,completedTrainingSessions:i+1}};
  const r=playLocalFixture(s,nextLocalFixture(s).id,1000+i,i);expect(r.error).toBeUndefined();s=r.state;
 }
 return s;
}
describe('Regional knockout cup',()=>{
 it('qualifies, persists each round and pays only champions without changing league standings',()=>{
  let champions=0,eliminated=0;
  for(let seed=0;seed<20;seed++){
   let s=league(seed);expect(cupEntryAvailable(s)).toBe(true);
   s=enterCup(s).state;expect(enterCup(s).state).toBe(s);
   const standings=JSON.stringify(s.league),season=s.story.cup!.latest.season;
   if(seed%2===0)s={...s,axes:{power:1,agility:1,control:1}};
   for(let round=0;round<2;round++){
    s={...s,readiness:{energy:100,nutrition:100,morale:100,fatigue:0}};
    const cash=s.economy.cashCents,r=playCup(s,season,round,2000+round);
    expect(r.receipt).toBeDefined();s=r.state;
    expect(s.economy.cashCents-cash).toBe(r.receipt!.cashCents);
    expect(JSON.stringify(s.league)).toBe(standings);
    expect(playCup(s,season,round,3000).state).toBe(s);
    const restored=parseAndVerifyEnvelope(serializeEnvelope(s,3000)).state;expect(restored).not.toBeNull();s=restored!;
    if(cupFinished(s.story.cup!.latest))break;
   }
   expect(cupEntryAvailable(s)).toBe(false);
   expect(cupFinished(s.story.cup!.latest)).toBe(true);
   champions+=s.story.cup!.titles;eliminated+=Number(!s.story.cup!.titles);
  }
  expect(champions).toBeGreaterThan(0);expect(eliminated).toBeGreaterThan(0);
 });
 it('rejects premature entry and altered payouts in saved receipts',()=>{
  const fresh=eligible(0);expect(enterCup(fresh).state).toBe(fresh);
  const s=enterCup(league(1)).state,r=playCup({...s,readiness:{energy:100,nutrition:100,morale:100,fatigue:0}},2,0,2000).state;
  const bad=JSON.parse(JSON.stringify(r)) as AthleteState;
  bad.story.cup!.latest.results[0]!.cashCents=9000;
  expect(parseAndVerifyEnvelope(serializeEnvelope(bad,3000)).state).toBeNull();
 });
});

describe('Champions Cup progression',()=>{
 it('earns qualification through regional title and league progression; preserves registered partner across rounds',()=>{
  let completed=0;
  for(let seed=0;seed<12;seed++){
   let s=league(seed);
   expect(enterCup(s,'elite').state).toBe(s);
   s=enterCup(s).state;
   const originalPartner=s.selectedPartnerId;
   const swapped=selectPartner(s,originalPartner==='partner_mateo'?'partner_sofia':'partner_mateo').state;
   expect(cupBlocker(swapped)).toMatch(/registered cup partner/);
   expect(playCup(swapped,2,0,2000).state).toBe(swapped);
   for(let i=0;i<2;i++){
    s={...s,axes:{power:35,agility:35,control:35},readiness:{energy:100,nutrition:100,morale:100,fatigue:0}};
    const r=playCup(s,2,i,2000+i);expect(r.receipt).toBeDefined();s=r.state;
    if(cupFinished(s.story.cup!.latest))break;
   }
   if(!s.story.cup!.titles)continue;
   for(let i=6;i<12;i++){
    s={...s,readiness:{energy:100,nutrition:100,morale:100,fatigue:0},story:{...s.story,completedTrainingSessions:i+1}};
    const r=playLocalFixture(s,nextLocalFixture(s).id,3000+i,i);expect(r.error).toBeUndefined();s=r.state;
   }
   expect(eliteQualified(s)).toBe(true);
   s=enterCup(s,'elite').state;
   expect(cupRoundCount(s.story.cup!.latest.tier)).toBe(3);
   expect(s.story.cup!.latest.draw).toHaveLength(3);
   for(let i=0;i<3;i++){
    s={...s,readiness:{energy:100,nutrition:100,morale:100,fatigue:0}};
    const r=playCup(s,4,i,4000+i);expect(r.receipt).toBeDefined();s=r.state;
    expect(r.receipt!.cashCents).toBe(i===2&&r.receipt!.match.winner==='player_pair'?ECONOMY.cupPrize.elite:0);
    const restored=parseAndVerifyEnvelope(serializeEnvelope(s,5000)).state;expect(restored).not.toBeNull();s=restored!;
    if(cupFinished(s.story.cup!.latest))break;
   }
   expect(cupFinished(s.story.cup!.latest)).toBe(true);
   if(s.story.cup!.eliteTitles){completed++;expect(s.story.cup!.latest.results).toHaveLength(3);}
  }
  expect(completed).toBeGreaterThan(0);
 });
});
