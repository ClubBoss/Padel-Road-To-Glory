import {describe,it,expect} from 'vitest';
import {createInitialAthleteState,canStartActivity,startActivity,processClockTick} from '../../src/core/engine';
import {getUnlockedNavTabs} from '../../src/core/discovery/discovery';
import {selectPrimaryRecommendation,selectIdleAlternatives} from '../../src/core/discovery/recommendation';
import {nextLocalFixture,canPlayLocalFixture,playLocalFixture} from '../../src/core/match/localLeague';
import type {AthleteState} from '../../src/core/types';

describe('First-session agency without discovery bypass',()=>{
  it('opens the first competition through three different legal routes and backgrounds',()=>{
    const routes=[
      {background:'cafe_runner',activities:['train_wall_drills']},
      {background:'club_intern',activities:['work_cafe_shift','train_strength_circuit']},
      {background:'weekend_recreational',activities:['work_cafe_shift','work_courier_run']},
    ] as const;
    for(const route of routes){
      let now=1000;
      let s:AthleteState={...createInitialAthleteState(route.background,now),careerStarted:true};
      for(const id of route.activities){
        const result=startActivity(s,id,now);
        expect(result.error,id).toBeUndefined();
        now=result.state.activeActivity!.endsAtMs;
        s=processClockTick(result.state,now);
      }
      expect(s.discovery.guidanceSkipped).toBe(false);
      expect(getUnlockedNavTabs(s)).toContain('court');
      expect(selectPrimaryRecommendation(s,now).id).toBe('first_league_opportunity');
      expect(selectIdleAlternatives(s,selectPrimaryRecommendation(s,now)).length).toBe(2);
      expect(canPlayLocalFixture(s,nextLocalFixture(s).id)).toBeUndefined();
      const result=playLocalFixture(s,nextLocalFixture(s).id,now,0);
      expect(result.error).toBeUndefined();
      expect(result.state.league.totalPlayed).toBe(1);
      expect(result.receipt?.xp).toBeGreaterThan(0);
      expect(now-1000).toBeLessThan(60000);
    }
  });
  it('never recommends a blocked primary activity or duplicate idle alternatives over a readiness matrix',()=>{
    const base=createInitialAthleteState('cafe_runner',1000);
    for(const energy of [0,20,25,50,100])for(const nutrition of [0,25,50,100])for(const fatigue of [0,50,68,90,100]){
      const s={...base,readiness:{energy,nutrition,fatigue,morale:50}};
      const primary=selectPrimaryRecommendation(s,1000);
      if(primary.command.type==='start_activity')expect(canStartActivity(s,primary.command.activityId).allowed).toBe(true);
      const alt=selectIdleAlternatives(s,primary);
      expect(new Set(alt.map(a=>a.id)).size).toBe(alt.length);
      for(const a of alt)if(a.command.type==='start_activity'){
        expect(canStartActivity(s,a.command.activityId).allowed).toBe(true);
        if(primary.command.type==='start_activity')expect(a.command.activityId).not.toBe(primary.command.activityId);
      }
    }
  });
});
