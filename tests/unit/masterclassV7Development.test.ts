import { describe, expect, it } from 'vitest';
import { advanceDelta, canPlayChampion, chooseDeltaPerk, createDelta, deltaTechniqueRank, lockDeltaTactic, playDeltaMatch, prepareDeltaMatch, respecDeltaAxes, settleDeltaMatch, startDeltaTraining, type DeltaState } from '../../src/experimental/w19/deltaEngine';
import { deserializeDelta, serializeDelta } from '../../src/experimental/w19/deltaStorage';
import { validRecordedMatch } from '../../src/core/match/recordedMatchValidation';
import { simulatePracticeMatch } from '../../src/core/match/practiceMatch';
const T = 1765100000000;
function unlocked(): DeltaState {
  const fresh = createDelta(T);
  let s = { ...fresh, athlete: { ...fresh.athlete, axes: {power:30,agility:30,control:30} } };
  for(let i=0;i<60 && !s.cleared;i++) s=playDeltaMatch(s,canPlayChampion(s),'balanced');
  expect(s.cleared).toBe(1);
  return chooseDeltaPerk({...s,xp:300},'control');
}
describe('V7 permanent technique development',()=>{
  it('credits only the recorded selected set, persists, respecs and re-equips free',()=>{
    const s=unlocked();
    const d=prepareDeltaMatch(s,false,'patient_defense');
    expect(chooseDeltaPerk(d,'power')).toBe(d);
    const settled=settleDeltaMatch(lockDeltaTactic(d,'patient_defense'),'patient_defense');
    const credited=Math.min(3,settled.last!.match.events.filter(e=>e.perkActivation?.perkId==='perk_precision_lob').length);
    expect(deltaTechniqueRank(settled,'control').xp).toBe(credited);
    expect(settleDeltaMatch(settled,'patient_defense')).toBe(settled);
    expect(deserializeDelta(serializeDelta(settled))).toEqual(settled);
    const restored=respecDeltaAxes(settled);
    expect(deltaTechniqueRank(restored,'control')).toEqual(deltaTechniqueRank(settled,'control'));
    const reequipped=chooseDeltaPerk(restored,'control');
    expect(reequipped.equipped).toBe('control');
    expect(reequipped.xp).toBe(restored.xp);
  });
  it('credits one explicit matching drill at settlement and never again on return',()=>{
    const s=unlocked();
    const training=startDeltaTraining(s,'control');
    const finished=advanceDelta(training,s.clockMs+60000);
    expect(deltaTechniqueRank(finished,'control')).toEqual({level:1,xp:1});
    expect(deltaTechniqueRank(advanceDelta(finished,s.clockMs+120000),'control').xp).toBe(1);
    expect(startDeltaTraining(finished,'control')).toBe(finished);
  });
  it('legacy learned technique without mastery entry starts at basic',()=>{
    const s=unlocked();
    const perkMastery={...s.athlete.perkMastery};
    delete perkMastery.perk_precision_lob;
    const legacy={...s,athlete:{...s.athlete,perkMastery}};
    expect(deltaTechniqueRank(legacy,'control')).toEqual({level:1,xp:0});
    expect(deserializeDelta(serializeDelta(legacy))).not.toBeNull();
    const bad={...s,athlete:{...s.athlete,perkMastery:{...s.athlete.perkMastery,perk_precision_lob:{level:6,xp:0}}}};
    expect(deserializeDelta(serializeDelta(bad))).toBeNull();
    const badXp={...s,athlete:{...s.athlete,perkMastery:{...s.athlete.perkMastery,perk_precision_lob:{level:5,xp:1}}}};
    expect(deserializeDelta(serializeDelta(badXp))).toBeNull();
  });
  it('crosses the tactical stage on an earned drill and preserves it after respec',()=>{
    const s=unlocked();
    const near={...s,athlete:{...s.athlete,perkMastery:{...s.athlete.perkMastery,perk_precision_lob:{level:2,xp:11}}}};
    const finished=advanceDelta(startDeltaTraining(near,'control'),near.clockMs+60000);
    expect(deltaTechniqueRank(finished,'control')).toEqual({level:3,xp:0});
    expect(deltaTechniqueRank(respecDeltaAxes(finished),'control')).toEqual({level:3,xp:0});
  });
  it('records bounded situational defensive and control specialties and rejects forged effect shapes',()=>{
    const s=unlocked();
    const rival={name:'Power rival',axes:{power:9,agility:7,control:7}};
    for(const [axes,kind] of [[{power:5,agility:13,control:6},'agility_recovery'],[{power:5,agility:6,control:13},'control_setup']] as const){
      const athlete={...s.athlete,axes};
      let seen=0;
      for(let i=0;i<8;i++){
        const match=simulatePracticeMatch(athlete,'specialty:'+i,rival,'patient_defense',undefined,true);
        expect(validRecordedMatch(match)).toBe(true);
        expect(simulatePracticeMatch(athlete,'specialty:'+i,rival,'patient_defense').events.some(e=>e.developmentEffect)).toBe(false);
        const event=match.events.find(e=>e.developmentEffect?.kind===kind);
        if(event){
          seen++;
          const forged={...match,events:match.events.map(e=>e===event?{...e,developmentEffect:{kind,advantage:99}}:e)};
          expect(validRecordedMatch(forged)).toBe(false);
        }
      }
      expect(seen).toBeGreaterThan(0);
    }
  });
  it('signature rank produces real contextual trace evidence without changing canonical default',()=>{
    const s=unlocked();
    const athlete={...s.athlete, axes:{power:8,agility:8,control:8}, loadout:{...s.athlete.loadout,equippedPerkIds:['perk_precision_lob']},perkMastery:{...s.athlete.perkMastery,perk_precision_lob:{level:5,xp:0}}};
    const rival={name:'Counter',axes:{power:12,agility:12,control:12}};
    let supported=0;
    let changed=0;
    for(let i=0;i<12;i++){
      const seed='v7-mastery:'+i;
      const canonical=simulatePracticeMatch(athlete,seed,rival,'patient_defense');
      expect(simulatePracticeMatch(athlete,seed,rival,'patient_defense',undefined,false)).toEqual(canonical);
      const experimental=simulatePracticeMatch(athlete,seed,rival,'patient_defense',undefined,true);
      expect(simulatePracticeMatch(athlete,seed,rival,'patient_defense',undefined,true)).toEqual(experimental);
      supported+=experimental.events.filter(e=>e.perkActivation?.effectNote.includes('Signature response')).length;
      changed+=Number(experimental.events.map(e=>e.winningPair).join()!==canonical.events.map(e=>e.winningPair).join());
    }
    expect(supported).toBeGreaterThan(0);
    expect(changed).toBeGreaterThan(0);
  });
});
