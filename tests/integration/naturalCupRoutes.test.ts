import {describe,it,expect} from 'vitest';
import {createInitialAthleteState,allocateAxisPoint,processClockTick,startActivity} from '../../src/core/engine';
import {canOrderEquipment,orderEquipment} from '../../src/core/delivery/delivery';
import {canPlayLocalFixture,nextLocalFixture,playLocalFixture} from '../../src/core/match/localLeague';
import {cupEntryAvailable,enterCup,playCup,cupFinished,eliteQualified,cupBlocker,cupBracket,withdrawCup} from '../../src/core/match/regionalCup';
import {signSeasonContract,contractOfferAvailable} from '../../src/core/progression/seasonContracts';
import {serializeEnvelope,parseAndVerifyEnvelope} from '../../src/adapters/storage/saveStorage';
import {careerHonors} from '../../src/core/progression/careerHonors';
import type {AthleteState} from '../../src/core/types';
const policies=[
 {axis:'power',drill:'train_strength_circuit',racket:'racket_heavy_power',plan:'net_pressure'},
 {axis:'agility',drill:'train_park_run',racket:'racket_light_control',plan:'patient_defense'},
 {axis:'control',drill:'train_wall_drills',racket:'racket_light_control',plan:'balanced'},
] as const;
describe('Natural career-to-cup progression',()=>{
 it('uses only legal activities, purchases and earned axis points for 18 careers of 24 league matches',()=>{
  const summary:Record<string,{careers:number;regionalEntries:number;regionalTitles:number;eliteEntries:number;eliteTitles:number;activitySeconds:number}>={};
  for(const policy of policies)for(let seed=0;seed<6;seed++){
   const initial=1000+seed*1000000;
   let now=initial,s:AthleteState={...createInitialAthleteState('cafe_runner',initial),careerStarted:true};
   let regionalEntries=0,regionalTitles=0,eliteEntries=0,eliteTitles=0;
   const act=(id:string)=>{
    const r=startActivity(s,id,now);expect(r.error,id).toBeUndefined();
    now=r.state.activeActivity!.endsAtMs;s=processClockTick(r.state,now);expect(s.activeActivity).toBeNull();
   };
   const recover=()=>{act('rest_bed_recovery');act('eat_pantry_bowl');act('rest_stretch_walk');};
   const allocate=()=>{while(s.unspentAxisPoints>0){s=allocateAxisPoint(s,policy.axis).state;}};
   const reload=()=>{s=parseAndVerifyEnvelope(serializeEnvelope(s,now)).state!;expect(s).not.toBeNull();};
   for(let i=0;i<24;i++){
    if(i%3===0){
     if(contractOfferAvailable(s))s=signSeasonContract(s,'development').state;
     recover();act('work_cafe_shift');recover();
     const item=[policy.racket,'bed_recovery_daybed','gear_mobility_kit','desk_tactics_board'].find(id=>canOrderEquipment(s,id).allowed);
     if(item){const r=orderEquipment(s,item,now);expect(r.error).toBeUndefined();s=r.state;}
    }
    recover();act(policy.drill);recover();allocate();
    const fixture=nextLocalFixture(s);expect(canPlayLocalFixture(s,fixture.id)).toBeUndefined();
    const r=playLocalFixture(s,fixture.id,now,i,policy.plan);expect(r.receipt).toBeDefined();s=r.state;reload();
    if((i+1)%3===0&&cupEntryAvailable(s)){
     const tier=eliteQualified(s)?'elite':'regional';
     const entered=enterCup(s,tier);expect(entered.error).toBeUndefined();s=entered.state;
     if(tier==='elite')eliteEntries++;else regionalEntries++;
     const standings=JSON.stringify(s.league);
     const edition=s.story.cup!.latest.season;
     while(!cupFinished(s.story.cup!.latest)){
      recover();allocate();expect(cupBlocker(s)).toBeUndefined();
      const result=playCup(s,edition,s.story.cup!.latest.results.length,now,policy.plan);
      expect(result.receipt).toBeDefined();s=result.state;reload();
      expect(JSON.stringify(s.league)).toBe(standings);
     }
     const last=s.story.cup!.latest.results.at(-1)!;
     if(last.cashCents>0){if(tier==='elite')eliteTitles++;else regionalTitles++;}
    }
   }
   expect(s.league.totalPlayed).toBe(24);expect(s.economy.cashCents).toBeGreaterThanOrEqual(0);
   expect(s.ownedItemIds).toContain(policy.racket);
   const a=summary[policy.axis]??{careers:0,regionalEntries:0,regionalTitles:0,eliteEntries:0,eliteTitles:0,activitySeconds:0};
   a.careers++;a.regionalEntries+=regionalEntries;a.regionalTitles+=regionalTitles;a.eliteEntries+=eliteEntries;a.eliteTitles+=eliteTitles;a.activitySeconds+=(now-initial)/1000;summary[policy.axis]=a;
  }
  console.log('NATURAL CUP ROUTES: '+JSON.stringify(summary));
  expect(Object.values(summary).every(a=>a.regionalEntries>0)).toBe(true);
  expect(Object.values(summary).some(a=>a.eliteEntries>0)).toBe(true);
 },30000);
 it('derives honors without granting rewards or changing state',()=>{
  const s=createInitialAthleteState('cafe_runner',1000),before=JSON.stringify(s);
  expect(careerHonors(s).filter(x=>x.achieved)).toHaveLength(0);expect(JSON.stringify(s)).toBe(before);
 });
 it('shows all bracket slots and consumes a withdrawn entry without payout',()=>{
  const s={...createInitialAthleteState('cafe_runner',1000),careerStarted:true,league:{...createInitialAthleteState('cafe_runner',1000).league,totalPlayed:6,totalWins:3}};
  const entered=enterCup(s).state,entry=entered.story.cup!.latest;
  expect(cupBracket(entered,entry).map(r=>r.matches.length)).toEqual([2,1]);
  const withdrawn=withdrawCup(entered);expect(cupFinished(withdrawn.story.cup!.latest)).toBe(true);
  expect(withdrawn.economy).toBe(entered.economy);expect(cupEntryAvailable(withdrawn)).toBe(false);
  expect(playCup(withdrawn,2,0,2000).state).toBe(withdrawn);
 });
});
