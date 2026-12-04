import { describe, expect, it } from 'vitest';
import { createInitialAthleteState } from '../../src/core/engine';
import { learnPerk, equipPerk, unequipPerk } from '../../src/core/builds/builds';
import { settleTechniqueMastery, MASTERY_THRESHOLD } from '../../src/core/builds/mastery';
import { simulatePracticeMatch } from '../../src/core/match/practiceMatch';
import { playLocalFixture } from '../../src/core/match/localLeague';
import { parseAndVerifyEnvelope, serializeEnvelope } from '../../src/adapters/storage/saveStorage';
import type { MatchScoreEvent } from '../../src/core/match/contracts';

const start = () => ({ ...createInitialAthleteState('cafe_runner', 1000), careerStarted: true });
describe('Technique paths and mastery', () => {
  it('learns separately from equipment and preserves learned techniques', () => {
    const s = start(), id = 'perk_patient_bandeja';
    const learned = learnPerk(s, id).state;
    expect(learned.perkMastery[id]).toEqual({level:1,xp:0});
    expect(learned.loadout).toEqual(s.loadout);
    expect(learned.economy).toEqual(s.economy);
    expect(learnPerk(learned,id).state).toBe(learned);
    expect(learnPerk(s,'perk_vibora_bite').error).toBeDefined();
    const equipped=equipPerk(learned,id).state;
    expect(equipped.loadout.equippedPerkIds).toContain(id);
    expect(unequipPerk(equipped,id).state.perkMastery[id]).toEqual(learned.perkMastery[id]);
  });
  it('bounds actual activation credit, deduplicates events and preserves mastery', () => {
    const s=start(),id=s.loadout.equippedPerkIds[0]!;
    const near={...s,perkMastery:{...s.perkMastery,[id]:{level:1,xp:MASTERY_THRESHOLD-2}}};
    const sample=simulatePracticeMatch(s,'fixture').events[0]!;
    const events: MatchScoreEvent[]=Array.from({length:20},(_,eventIndex)=>({
      ...sample,eventIndex,shotType:'glass_return',
      perkActivation:{eventIndex,perkId:id,athleteId:'hero',triggerContext:'glass_return',effectNote:'Fixture'},
    }));
    expect(settleTechniqueMastery(near,events)[id]).toEqual({level:2,xp:1});
    expect(settleTechniqueMastery(s,[events[0]!,events[0]!])[id]?.xp).toBe(1);
    expect(near.perkMastery[id]?.level).toBe(1);
    expect(settleTechniqueMastery({...near,loadout:{...near.loadout,equippedPerkIds:[]}},events)).toBe(near.perkMastery);
    const maxed={...s,perkMastery:{...s.perkMastery,[id]:{level:5,xp:0}}};
    expect(settleTechniqueMastery(maxed,events)[id]).toEqual({level:5,xp:0});
  });
  it('credits real career activations once, keeps practice pure and survives reload', () => {
    let checked=0;
    for(let seed=0;seed<20;seed++){
      const s={...start(),createdAtMs:1000+seed};
      const before=JSON.stringify(s);
      simulatePracticeMatch(s,'free');
      expect(JSON.stringify(s)).toBe(before);
      const result=playLocalFixture(s,'court_opening',2000,0,'patient_defense');
      expect(result.receipt).toBeDefined();
      const expected=settleTechniqueMastery(s,result.receipt!.match.events);
      expect(result.state.perkMastery).toEqual(expected);
      if(JSON.stringify(expected)!==JSON.stringify(s.perkMastery))checked++;
      const loaded=parseAndVerifyEnvelope(serializeEnvelope(result.state,2000)).state!;
      expect(loaded.perkMastery).toEqual(expected);
      expect(playLocalFixture(loaded,'court_opening',3000,0).state).toBe(loaded);
    }
    expect(checked).toBeGreaterThan(0);
  });
});
