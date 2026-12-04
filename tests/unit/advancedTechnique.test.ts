import {describe,it,expect} from 'vitest';
import {createInitialAthleteState,startActivity,processClockTick,stopActiveActivity} from '../../src/core/engine';
import {learnPerk,equipPerk,unequipPerk} from '../../src/core/builds/builds';
import {OVERHEAD_PERK_ID,NET_PATTERN_DRILL,techniquePracticeProgress,techniqueTrainingOptions} from '../../src/core/builds/techniquePractice';
import {techniqueAdvantage} from '../../src/core/builds/techniqueEffects';
import {simulatePracticeMatch} from '../../src/core/match/practiceMatch';
import {parseAndVerifyEnvelope,serializeEnvelope} from '../../src/adapters/storage/saveStorage';
import type {AthleteState} from '../../src/core/types';
const ready=(s:AthleteState)=>({...s,readiness:{energy:100,nutrition:100,morale:100,fatigue:0}});
const initial=()=>{const s=createInitialAthleteState('weekend_recreational',1000);return ready({...s,careerStarted:true,axes:{...s.axes,power:8}});};
function complete(s:AthleteState,id:string){
  const started=startActivity(ready(s),id,s.lastTickAtMs).state;
  expect(started.activeActivity?.activityId).toBe(id);
  return processClockTick(started,started.activeActivity!.endsAtMs);
}
describe('Advanced Power path',()=>{
  it('has a genuine mastery dependency, free route and distinct learn/equip steps',()=>{
    let s=initial();
    expect(learnPerk(s,OVERHEAD_PERK_ID).error).toMatch(/Net Poach/);
    s=complete(complete(s,NET_PATTERN_DRILL),NET_PATTERN_DRILL);
    expect(techniquePracticeProgress(s,OVERHEAD_PERK_ID)).toBe(8);
    expect(learnPerk(s,OVERHEAD_PERK_ID).error).toMatch(/Net Poach/);
    s=complete(s,NET_PATTERN_DRILL);
    expect(s.perkMastery.perk_net_poach).toEqual({level:2,xp:0});
    const learned=learnPerk(s,OVERHEAD_PERK_ID).state;
    expect(learned.loadout).toEqual(s.loadout);
    const equipped=equipPerk(learned,OVERHEAD_PERK_ID).state;
    expect(equipped.loadout.equippedPerkIds).toContain(OVERHEAD_PERK_ID);
    expect(unequipPerk(equipped,'perk_net_poach').state.perkMastery[OVERHEAD_PERK_ID]?.level).toBe(1);
  });
  it('home/gym build foundations but not full placement; credit survives stop/reload',()=>{
    let s=complete(initial(),'train_strength_circuit');
    expect(techniquePracticeProgress(s,OVERHEAD_PERK_ID)).toBe(3);
    s=complete(s,'train_explosive_gym');
    expect(techniquePracticeProgress(s,OVERHEAD_PERK_ID)).toBe(4);
    const routes=techniqueTrainingOptions(s,OVERHEAD_PERK_ID);
    expect(routes.map(r=>r.activity.id)).toEqual([NET_PATTERN_DRILL]);
    const active=startActivity(ready(s),NET_PATTERN_DRILL,s.lastTickAtMs).state;
    const stopped=stopActiveActivity(active,active.activeActivity!.startedAtMs+10000).state;
    expect(stopped.lastActivityReceipt?.techniquePracticeGains).toEqual({[OVERHEAD_PERK_ID]:2,perk_net_poach:2});
    expect(techniquePracticeProgress(stopped,OVERHEAD_PERK_ID)).toBe(6);
    const loaded=parseAndVerifyEnvelope(serializeEnvelope(stopped,stopped.lastTickAtMs)).state!;
    expect(loaded.perkMastery).toEqual(stopped.perkMastery);
    expect(stopActiveActivity(loaded,loaded.lastTickAtMs).state).toBe(loaded);
  });
  it('mastery improves real contextual advantage, rival coverage/fatigue counters it',()=>{
    const rival={power:6,agility:6,control:6};
    expect(techniqueAdvantage(OVERHEAD_PERK_ID,5,rival,0)).toBeGreaterThan(techniqueAdvantage(OVERHEAD_PERK_ID,1,rival,0));
    expect(techniqueAdvantage(OVERHEAD_PERK_ID,3,{...rival,agility:12},0)).toBeLessThan(techniqueAdvantage(OVERHEAD_PERK_ID,3,rival,0));
    expect(techniqueAdvantage(OVERHEAD_PERK_ID,3,rival,2)).toBeLessThan(techniqueAdvantage(OVERHEAD_PERK_ID,3,rival,0));
    let s=initial();for(let i=0;i<3;i++)s=complete(s,NET_PATTERN_DRILL);
    s=equipPerk(s,OVERHEAD_PERK_ID).state;
    const before=JSON.stringify(s);
    let activations=0;
    for(let i=0;i<40;i++){
      const m=simulatePracticeMatch(s,'advanced-'+i,undefined,'net_pressure');
      const a=m.events.filter(e=>e.perkActivation?.perkId===OVERHEAD_PERK_ID);
      expect(a.every(e=>e.perkActivation?.triggerContext==='smash'&&e.shotType!=='unforced_error')).toBe(true);
      activations+=a.length;
    }
    expect(activations).toBeGreaterThan(0);
    expect(JSON.stringify(s)).toBe(before);
  });
});
