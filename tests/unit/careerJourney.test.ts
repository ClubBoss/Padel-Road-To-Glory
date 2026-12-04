import { describe, expect, it } from 'vitest';
import { createInitialAthleteState, processClockTick, startActivity } from '../../src/core/engine';
import { careerMilestones } from '../../src/core/progression/careerMilestones';
import { selectPrimaryRecommendation, selectIdleAlternatives } from '../../src/core/discovery/recommendation';
import { nextLocalFixture, playLocalFixture } from '../../src/core/match/localLeague';
describe('Career journey', () => {
  it('tracks real season progress and suggests season prep rather than restarting onboarding', () => {
    let s = {...createInitialAthleteState('cafe_runner',1000),careerStarted:true,discovery:{unlockedIds:[],seenIds:[],guidanceSkipped:true}} as ReturnType<typeof createInitialAthleteState>;
    for(let i=0;i<3;i++){
      s={...s,readiness:{energy:100,nutrition:100,morale:100,fatigue:0}};
      s=playLocalFixture(s,nextLocalFixture(s).id,1000,i).state;
    }
    s={...s,readiness:{energy:100,nutrition:100,morale:100,fatigue:0}};
    expect(careerMilestones(s)).toMatchObject({season:2,played:0,preparation:true});
    const rec=selectPrimaryRecommendation(s,1000);
    expect(rec.id).toBe('season_prep');
    expect(selectIdleAlternatives(s,rec).length).toBe(2);
    const start=startActivity(s,'train_wall_drills',1000);
    expect(start.error).toBeUndefined();
    s=processClockTick(start.state,20000);
    expect(careerMilestones(s).preparation).toBe(false);
    expect(selectPrimaryRecommendation(s,20000).id).not.toBe('first_work_shift');
  });
});
