import { describe, expect, it } from 'vitest';
import { advanceDelta, buyHomeTrainingEquipment, chooseDeltaPerk, createDelta, deltaTechniqueRank, effectiveAxes, improveDeltaHome, playDeltaMatch, prepareDeltaMatch, respecDeltaAxes, settleDeltaMatch, startDeltaTraining, type DeltaState } from '../w19/deltaEngine';
import { serializeDelta, deserializeDelta } from '../w19/deltaStorage';
import { initializeEquipment } from '../v10b/rewards';
import { careerVariant, PR41_KEY } from '../v8c/variant';
import { COACH_MS, HOME_MS, EXTENDED_HOME_MS, COACH_RECHARGE_MS, HOME_EQUIPMENT_COST, initializeDevelopment, startHomeProgram, startCoach, toggleHomeProgram, effortGoal, homeEffort } from './development';

const now = 1796600000000;
const fresh = () => initializeDevelopment(initializeEquipment(createDelta(now)));
const load = (s: DeltaState) => deserializeDelta(serializeDelta(s))!;
const tick = (s:DeltaState, ms:number) => advanceDelta(s,s.clockMs+ms);
describe('V10.C isolated athlete development',()=>{
  it('preserves PR41 save fields and isolates EN/RU namespace',()=>{
    const old = playDeltaMatch(initializeEquipment(createDelta(now)),false,'balanced');
    const copy = initializeDevelopment(old);
    const {development,...preserved} = copy;
    expect(preserved).toEqual(old);
    expect(load(copy)).toEqual(copy);
    expect(development!.appointments).toBe(2);
    expect(careerVariant('?v10b=1').key).toBe(PR41_KEY);
    const v=careerVariant('?v10c=1&import=pr41');
    expect(v.key).not.toBe(PR41_KEY);
    expect(v.equipment && v.development && v.importPR41).toBe(true);
    expect(v.languageHref(false)).toContain('v10c=1&import=pr41&lang=ru');
  });
  it('earns a real permanent attribute without spending or minting match XP',()=>{
    let s=fresh();
    const before=s;
    for(let i=0;i<12 && s.athlete.axes.power===before.athlete.axes.power;i++){
      const started=startHomeProgram(s,'power');
      expect(startHomeProgram(started,'control')).toBe(started);
      s=load(tick(started,HOME_MS));
    }
    expect(s.athlete.axes.power).toBe(before.athlete.axes.power+1);
    expect(s.athlete.axes.agility).toBe(before.athlete.axes.agility);
    expect(s.xp).toBe(before.xp);
    expect(s.equipment).toEqual(before.equipment);
    expect(effectiveAxes(s).power).toBeGreaterThan(effectiveAxes(before).power);
    expect(respecDeltaAxes(s)).toBe(s);
    expect(startDeltaTraining(s,'power')).toBe(s);
  });
  it('pauses, resumes, caps offline and does not reward reload or backward clocks',()=>{
    const s=startHomeProgram(fresh(),'agility');
    const paused=toggleHomeProgram(tick(s,15_000));
    expect(tick(paused,HOME_MS).development!.home!.remainingMs).toBe(HOME_MS-15_000);
    const resumed=toggleHomeProgram(paused);
    const done=load(tick(resumed,86_400_000));
    expect(done.development!.home).toBeNull();
    expect(done.development!.effort.agility).toBe(12);
    expect(tick(done,HOME_MS).development!.effort).toEqual(done.development!.effort);
    expect(advanceDelta(done,done.clockMs-1)).toBe(done);
  });
  it('extended Home practice grants one finite earned completion across absence',()=>{
    const s = startHomeProgram(fresh(),'power',true);
    expect(s.development!.home!.durationMs).toBe(EXTENDED_HOME_MS);
    expect(s.development!.home!.effort).toBe(60);
    const done = load(tick(s,8*3600000));
    expect(done.development!.home).toBeNull();
    expect(done.athlete.axes.power).toBeGreaterThan(s.athlete.axes.power);
    expect(done.xp).toBe(s.xp);
    expect(tick(done,8*3600000).athlete.axes).toEqual(done.athlete.axes);
  });
  it('coaching uses one shared bank and exclusive physical time',()=>{
    const home=startHomeProgram(fresh(),'power');
    const coach=startCoach(home,'control');
    expect(coach.development!.appointments).toBe(1);
    expect(startCoach(coach,'agility')).toBe(coach);
    const half=tick(coach,COACH_MS/2);
    expect(half.development!.home!.remainingMs).toBe(HOME_MS);
    const done=load(tick(half,COACH_MS/2+1000));
    expect(done.development!.coach).toBeNull();
    expect(done.development!.home!.remainingMs).toBe(HOME_MS-1000);
    const second=startCoach(done,'agility');
    expect(second.development!.appointments).toBe(0);
    const finished=tick(second,COACH_MS);
    expect(startCoach(finished,'power')).toBe(finished);
    expect(tick(finished,COACH_RECHARGE_MS*4).development!.appointments).toBe(2);
    expect(finished.xp).toBe(home.xp);
  });
  it('keeps match traces, settlement and paused training on an unchanged first set',()=>{
    const old=initializeEquipment(createDelta(now));
    const s=startHomeProgram(initializeDevelopment(old),'control');
    const a=prepareDeltaMatch(old,false,'balanced');
    const b=prepareDeltaMatch(s,false,'balanced');
    expect(b.draft).toEqual(a.draft);
    const paused=tick(b,HOME_MS);
    expect(paused.development!.home!.remainingMs).toBe(HOME_MS);
    const result=load(settleDeltaMatch(paused,'balanced'));
    const comparator=settleDeltaMatch(a,'balanced');
    expect(result.last).toEqual(comparator.last);
    expect(result.equipment).toEqual(comparator.equipment);
    expect(result.xp).toBe(comparator.xp);
    expect(settleDeltaMatch(result,'balanced')).toBe(result);
    expect(tick(result,HOME_MS).development!.home).toBeNull();
  });
  it('buys specific infrastructure once and retains it across relocation',()=>{
    let s=fresh();
    for(let i=0;i<12;i++) s=playDeltaMatch(s,false,'balanced');
    const cash=s.athlete.economy.cashCents;
    const paid=buyHomeTrainingEquipment(s,'power');
    expect(paid.athlete.economy.cashCents).toBe(cash-HOME_EQUIPMENT_COST);
    expect(buyHomeTrainingEquipment(paid,'power')).toBe(paid);
    expect(homeEffort(paid,'power')).toBe(18);
    expect(homeEffort(paid,'control')).toBe(12);
    const moved=improveDeltaHome(paid);
    expect(moved.housing).toBeGreaterThan(paid.housing);
    expect(load(moved).development!.equipment).toEqual(['power']);
    expect(startHomeProgram(moved,'power').development!.home!.effort).toBe(18);
  });
  it('keeps learned history, equips once without repeat spend and uses fixed contextual rank',()=>{
    let s=fresh();
    s={...s,athlete:{...s.athlete,axes:{power:20,agility:20,control:20}}};
    for(let i=0;i<15 && !s.cleared;i++) s=playDeltaMatch(s,s.localWins>=2,'balanced');
    expect(s.cleared).toBeGreaterThan(0);
    s=chooseDeltaPerk(s,'power');
    expect(s.learned).toContain('power');
    expect(deltaTechniqueRank(s,'power')).toEqual({level:1,xp:0});
    const old=s;
    expect(chooseDeltaPerk(s,'power')).toBe(s);
    let activations=0;
    for(let i=0;i<10;i++){
      s=playDeltaMatch(s,false,'net_pressure');
      activations+=s.last!.match.events.filter(e=>e.perkActivation?.perkId==='perk_net_poach').length;
    }
    expect(activations).toBeGreaterThan(0);
    expect(s.athlete.perkMastery).toEqual(old.athlete.perkMastery);
  });
  it('rejects malformed effort, overlapping legacy activity and invalid appointments',()=>{
    const s=fresh();
    expect(deserializeDelta(serializeDelta({...s,development:{...s.development!,appointments:3}}))).toBeNull();
    expect(deserializeDelta(serializeDelta({...s,development:{...s.development!,effort:{...s.development!.effort,power:effortGoal(s,'power')}}}))).toBeNull();
    expect(deserializeDelta(serializeDelta({...s,development:{...s.development!,home:{axis:'power',remainingMs:HOME_MS+1,durationMs:HOME_MS,effort:12,paused:false}}}))).toBeNull();
  });
});
