import {describe,it,expect} from 'vitest';
import {createInitialAthleteState,allocateAxisPoint,processClockTick,startActivity} from '../../src/core/engine';
import {orderEquipment,canOrderEquipment} from '../../src/core/delivery/delivery';
import {playLocalFixture,nextLocalFixture,canPlayLocalFixture,needsSeasonPreparation} from '../../src/core/match/localLeague';
import {signSeasonContract,contractOfferAvailable} from '../../src/core/progression/seasonContracts';
import {preparationPlan,startPreparationPlan} from '../../src/core/progression/preparation';
import {parseAndVerifyEnvelope,serializeEnvelope} from '../../src/adapters/storage/saveStorage';
import type {AthleteState,PrimaryAxisId} from '../../src/core/types';
import type {MatchPlan} from '../../src/core/match/rallyTrace';
const routes=[
  {name:'power',axes:['power'],drill:'train_strength_circuit',work:'work_cafe_shift',items:['racket_heavy_power','gear_mobility_kit','bed_recovery_daybed'],plan:'net_pressure',contract:'performance'},
  {name:'agility',axes:['agility'],drill:'train_park_run',work:'work_courier_run',items:['racket_light_control','bed_recovery_daybed','gear_mobility_kit'],plan:'patient_defense',contract:'club_ambassador'},
  {name:'control',axes:['control'],drill:'train_wall_drills',work:'work_cafe_shift',items:['racket_light_control','gear_mobility_kit','desk_tactics_board'],plan:'balanced',contract:'development'},
  {name:'hybrid',axes:['power','agility','control'],drill:'train_wall_drills',work:'work_cafe_shift',items:['racket_balanced_hybrid','bed_recovery_daybed','gear_mobility_kit'],plan:'balanced',contract:'club_ambassador'},
] as const;
describe('Economy-inclusive career routes',()=>{
  it('compares four routes over 192 matches with purchases, real recovery and optional contracts',()=>{
    const aggregate:Record<string,{wins:number;seconds:number;spent:number;earned:number;cash:number;installed:number;training:number;contracts:number}>={};
    for(const route of routes)for(let seed=0;seed<4;seed++){
      const initial=1000+seed*1000000;
      let now=initial,allocation=0,spent=0,contractCash=0;
      let s:AthleteState={...createInitialAthleteState('cafe_runner',now),careerStarted:true};
      const startingCash=s.economy.cashCents;
      const act=(id:string)=>{
        const r=startActivity(s,id,now);expect(r.error,id).toBeUndefined();
        now=r.state.activeActivity!.endsAtMs;s=processClockTick(r.state,now);
        expect(s.activeActivity).toBeNull();
      };
      const recover=()=>{
        if(s.readiness.energy<60)act('rest_bed_recovery');
        if(s.readiness.fatigue>35)act('rest_stretch_walk');
        if(s.readiness.nutrition<55)act('eat_pantry_bowl');
      };
      for(let i=0;i<12;i++){
        if(i%3===0){
          if(contractOfferAvailable(s))s=signSeasonContract(s,route.contract).state;
          recover();act(route.work);recover();
          const item=route.items.find(id=>canOrderEquipment(s,id).allowed);
          if(item){const r=orderEquipment(s,item,now);expect(r.error).toBeUndefined();spent+=r.order!.priceCents;s=r.state;expect(s.economy.cashCents).toBeGreaterThanOrEqual(s.economy.protectedLivingCents);}
          act(route.drill);
          if(route.contract==='development'&&i>0){recover();act(route.drill);recover();act(route.drill);}
        }
        recover();
        if(needsSeasonPreparation(s)){recover();act(route.drill);}
        const prep=preparationPlan(s,'fresh',now);
        if(prep){const r=startPreparationPlan(s,'fresh',now);expect(r.error).toBeUndefined();now+=prep.seconds*1000;s=processClockTick(r.state,now);}
        recover();
        while(s.unspentAxisPoints>0){s=allocateAxisPoint(s,route.axes[allocation++%route.axes.length] as PrimaryAxisId).state;}
        const f=nextLocalFixture(s);expect(canPlayLocalFixture(s,f.id)).toBeUndefined();
        const r=playLocalFixture(s,f.id,now,i,route.plan as MatchPlan);
        expect(r.error).toBeUndefined();s=r.state;contractCash+=r.receipt?.contractReward?.cashCents??0;
        expect(s.economy.cashCents).toBeGreaterThanOrEqual(0);
        s=parseAndVerifyEnvelope(serializeEnvelope(s,now)).state!;expect(s).not.toBeNull();
      }
      expect(s.league.totalPlayed).toBe(12);
      const installed=route.items.filter(id=>s.ownedItemIds.includes(id)).length;
      expect(installed).toBeGreaterThan(0);
      expect(s.economy.cashCents).toBe(s.economy.lifetimeEarnedCents-s.economy.lifetimeSpentCents);
      const stats={wins:s.league.totalWins,seconds:(now-initial)/1000,spent,earned:s.economy.lifetimeEarnedCents-startingCash,cash:s.economy.cashCents,installed,training:s.story.completedTrainingSessions,contracts:contractCash};
      const a=aggregate[route.name]??{wins:0,seconds:0,spent:0,earned:0,cash:0,installed:0,training:0,contracts:0};
      for(const k of Object.keys(stats) as (keyof typeof stats)[])a[k]+=stats[k];
      aggregate[route.name]=a;
    }
    console.log('ECONOMY ROUTES: '+JSON.stringify(aggregate));
    expect(Object.values(aggregate).every(a=>a.wins>0&&a.installed>=4&&a.seconds>0)).toBe(true);
  });
});
