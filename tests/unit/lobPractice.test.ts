import { describe, expect, it } from 'vitest';
import { createInitialAthleteState, startActivity, processClockTick, stopActiveActivity } from '../../src/core/engine';
import { learnPerk, equipPerk } from '../../src/core/builds/builds';
import { HOME_CONTROL_DRILL, LOB_PERK_ID, lobPracticeProgress, lobTrainingOptions, settleLobPractice } from '../../src/core/builds/techniquePractice';
import { simulatePracticeMatch } from '../../src/core/match/practiceMatch';
import { parseAndVerifyEnvelope, serializeEnvelope } from '../../src/adapters/storage/saveStorage';
import type { AthleteState } from '../../src/core/types';

const ready=(s:AthleteState)=>({...s,readiness:{energy:100,nutrition:100,morale:100,fatigue:0}});
const initial=()=>ready({...createInitialAthleteState('club_intern',1000),careerStarted:true});
function complete(s:AthleteState,id:string):AthleteState{
  const started=startActivity(ready(s),id,s.lastTickAtMs).state;
  expect(started.activeActivity?.activityId).toBe(id);
  return processClockTick(started,started.activeActivity!.endsAtMs);
}
describe('Precision Lob practical learning',()=>{
  it('needs actual practice; home cannot finish learning, court can',()=>{
    let s=initial();
    expect(learnPerk(s,LOB_PERK_ID).error).toBeDefined();
    expect(equipPerk(s,LOB_PERK_ID).error).toBeDefined();
    s=complete(s,HOME_CONTROL_DRILL);
    expect(lobPracticeProgress(s)).toBe(4);
    s=complete(s,HOME_CONTROL_DRILL);
    expect(lobPracticeProgress(s)).toBe(4);
    s=complete(s,'train_wall_drills');
    expect(lobPracticeProgress(s)).toBe(8);
    expect(s.perkMastery[LOB_PERK_ID]?.level).toBe(0);
    const learned=learnPerk(s,LOB_PERK_ID).state;
    expect(learned.perkMastery[LOB_PERK_ID]).toEqual({level:1,xp:0});
    expect(learned.loadout).toEqual(s.loadout);
    const equipped=equipPerk(s,LOB_PERK_ID).state;
    expect(equipped.perkMastery[LOB_PERK_ID]).toEqual({level:1,xp:0});
    expect(equipped.loadout.equippedPerkIds).toContain(LOB_PERK_ID);
  });
  it('credits completed units only, persists and cannot duplicate on reload',()=>{
    const started=startActivity(initial(),HOME_CONTROL_DRILL,1000).state;
    const stopped=stopActiveActivity(started,9000).state;
    expect(lobPracticeProgress(stopped)).toBe(2);
    expect(lobPracticeProgress(stopActiveActivity(stopped,9000).state)).toBe(2);
    const loaded=parseAndVerifyEnvelope(serializeEnvelope(stopped,9000)).state!;
    expect(lobPracticeProgress(loaded)).toBe(2);
    expect(settleLobPractice(loaded,'work_cafe_shift',4).earned).toBe(0);
  });
  it('compares free and paid routes using actual settled effort, with a viable free path',()=>{
    const s=initial(), routes=lobTrainingOptions(s);
    expect(routes.map(r=>[r.activity.id,r.earned,r.activity.costCents])).toEqual([
      [HOME_CONTROL_DRILL,4,0],['train_wall_drills',4,0],['train_bandeja_clinic',8,1200],
    ]);
    const paid=complete(s,'train_bandeja_clinic');
    expect(lobPracticeProgress(paid)).toBe(8);
    expect(s.economy.cashCents-paid.economy.cashCents).toBe(1200);
    expect(paid.lastActivityReceipt?.techniquePracticeEarned).toBe(8);
    const free=complete(complete(s,'train_wall_drills'),'train_wall_drills');
    expect(lobPracticeProgress(free)).toBe(8);
    expect(free.economy.cashCents).toBe(s.economy.cashCents);
    const mastered={...s,perkMastery:{...s.perkMastery,[LOB_PERK_ID]:{level:4,xp:11}}};
    expect(lobTrainingOptions(mastered).map(r=>r.earned)).toEqual([1,1]);
    expect(settleLobPractice(mastered,'train_bandeja_clinic',4).earned).toBe(1);
  });
  it('court drills and real match contexts matter, not endless home farming',()=>{
    let s=complete(complete(initial(),'train_wall_drills'),'train_wall_drills');
    s=equipPerk(s,LOB_PERK_ID).state;
    const home=complete(s,HOME_CONTROL_DRILL);
    expect(home.perkMastery[LOB_PERK_ID]).toEqual(s.perkMastery[LOB_PERK_ID]);
    const trained=complete(home,'train_wall_drills');
    expect(trained.perkMastery[LOB_PERK_ID]?.xp).toBe(4);
    const before=JSON.stringify(trained);
    const events=Array.from({length:20},(_,i)=>simulatePracticeMatch(trained,'lob-'+i,undefined,'patient_defense').events).flat();
    expect(events.some(e=>e.perkActivation?.perkId===LOB_PERK_ID)).toBe(true);
    expect(JSON.stringify(trained)).toBe(before);
  });
});
