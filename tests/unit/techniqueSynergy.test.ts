import {describe,it,expect} from 'vitest';
import {createInitialAthleteState} from '../../src/core/engine';
import {getAllPerksByArchetype,getTechniqueBranches} from '../../src/core/builds/builds';
import {RECOVERY_RESET,recoveryResetAdvantage,recoveryResetEquipped} from '../../src/core/builds/techniqueEffects';
import {simulatePracticeMatch} from '../../src/core/match/practiceMatch';
import {validRecordedMatch} from '../../src/core/match/recordedMatchValidation';
import type {AthleteState} from '../../src/core/types';

const initial=()=>createInitialAthleteState('cafe_runner',1000);
const both=():AthleteState=>{const s=initial();return {...s,
  loadout:{...s.loadout,equippedPerkIds:[...RECOVERY_RESET.perks]},
  perkMastery:{...s.perkMastery,perk_glass_retriever:{level:1,xp:0},perk_precision_lob:{level:1,xp:0}},
};};
describe('Technique graph and hybrid build',()=>{
  it('renders each catalog node exactly once, only a true prerequisite creates an edge',()=>{
    for(const path of ['power_attacker','mobile_defender','technical_controller'] as const){
      const branches=getTechniqueBranches(path);
      const actual=branches.flatMap(b=>[b.root,...b.children]);
      expect(actual.map(p=>p.id).sort()).toEqual(getAllPerksByArchetype()[path].map(p=>p.id).sort());
      for(const b of branches) for(const child of b.children) expect(child.prerequisitePerk?.id).toBe(b.root.id);
    }
    expect(getTechniqueBranches('power_attacker').find(b=>b.root.id==='perk_net_poach')?.children.map(p=>p.id)).toEqual(['perk_overhead_placement']);
  });
  it('requires learned and equipped techniques and actual coordinated lob context',()=>{
    const s=both(),rivals={power:6,agility:6,control:6};
    expect(recoveryResetEquipped(s)).toBe(true);
    const v=recoveryResetAdvantage(s,'perk_precision_lob','lob_reset',rivals);
    expect(v).toBeGreaterThan(0);expect(v).toBeLessThanOrEqual(0.3);
    expect(recoveryResetAdvantage(s,'perk_precision_lob','lob_reset',{...rivals,power:12})).toBeLessThan(v);
    expect(recoveryResetAdvantage(s,'perk_precision_lob','side_gap',rivals)).toBe(0);
    expect(recoveryResetAdvantage(s,'perk_glass_retriever','lob_reset',rivals)).toBe(0);
    expect(recoveryResetAdvantage({...s,loadout:{...s.loadout,equippedPerkIds:['perk_precision_lob']}},'perk_precision_lob','lob_reset',rivals)).toBe(0);
    expect(recoveryResetEquipped({...s,perkMastery:{...s.perkMastery,perk_glass_retriever:{level:0,xp:3}}})).toBe(false);
  });
  it('records only legitimate hybrid activations, replays deterministically and keeps free practice pure',()=>{
    const s=both(),before=JSON.stringify(s);
    let triggers=0;
    for(let i=0;i<40;i++){
      const seed='hybrid-'+i,m=simulatePracticeMatch(s,seed,undefined,'patient_defense');
      expect(validRecordedMatch(m)).toBe(true);
      expect(simulatePracticeMatch(s,seed,undefined,'patient_defense')).toEqual(m);
      for(const e of m.events.filter(e=>e.perkActivation?.synergyId)){
        expect(e.perkActivation?.perkId).toBe('perk_precision_lob');
        expect(e.coordination?.kind).toBe('lob_reset');
        expect(e.shotType).not.toBe('unforced_error');
        triggers++;
      }
      const single=simulatePracticeMatch({...s,loadout:{...s.loadout,equippedPerkIds:['perk_precision_lob']}},seed,undefined,'patient_defense');
      expect(single.events.some(e=>e.perkActivation?.synergyId)).toBe(false);
    }
    expect(triggers).toBeGreaterThan(0);
    expect(JSON.stringify(s)).toBe(before);
  });
});
