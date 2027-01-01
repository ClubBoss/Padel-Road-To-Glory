import { describe, expect, it } from 'vitest';
import { PracticePoint, replayPoint, RACKET_SPORTING_CHOICE_CAREER_V1, type Build } from '../livePractice/simulation';
import { fullStamina } from '../livePractice/unifiedStamina';
import { heroBuild } from './courtHooks';

const base = heroBuild({ ranks: {}, active: [] }, { power: 8, agility: 8, control: 8, endurance: 8 });
const point = (hero: Build) => new PracticePoint('serve', 16, { near:'balanced', far:'balanced' }, { alex:hero }, 'near', { server:'mia', deuce:true, attempt:1 }, RACKET_SPORTING_CHOICE_CAREER_V1, undefined, { version:1, far:['all_rounder','defensive_retriever'] }, fullStamina());
const { skillTest: _test, ...ordinary } = base;
describe('TEST replay boundary', () => {
  it('does not export a live hooked point', () => expect(() => point(base).replayData()).toThrow(/TEST.*replay/i));
  it('rejects both in-memory and JSON-partial hooks before replay', () => {
    const raw = point(ordinary).replayData();
    for (const hook of [base.skillTest, JSON.parse(JSON.stringify(base.skillTest)), undefined]) {
      expect(() => replayPoint({ ...raw, builds: {alex:{ ...ordinary, skillTest:hook }} })).toThrow(/TEST.*replay/i);
    }
  });
  it('keeps ordinary no-hook replay identical', () => {
    const p = point(ordinary);
    for (let i=0;i<100&&!p.result;i++) p.step(null);
    expect(replayPoint(p.replayData()).replayData()).toEqual(p.replayData());
  });
});

import { comparisonCases, matchedBuilds } from './contextualComparison';
import { validTechniqueLoadoutV1 } from '../athleteMastery9/techniqueRegistryV1';
import { glassCounterContact, playAuthoredContact } from '../livePractice/ordinaryTechniqueContactFixture';

describe('matched contextual vs fixed slots', () => {
  it('uses identical real points, own endurance, legal three-slot base and bought passives', () => {
    for (const c of comparisonCases) {
      const {slots,contextual,spent,owned}=matchedBuilds(c);
      expect(spent).toBeLessThanOrEqual(c.level);
      expect(slots.progression?.endurance).toBeGreaterThanOrEqual(c.own.endurance);
      expect(validTechniqueLoadoutV1(slots.techniqueLoadoutV1)).toBe(true);
      expect(contextual.techniqueLoadoutV1).toEqual(slots.techniqueLoadoutV1);
      const all=contextual.skillTest!.contextualTechniques!();
      expect(all.length).toEqual(owned.length);
      expect(validTechniqueLoadoutV1({...slots.techniqueLoadoutV1,active:all})).toBe(all.length<=3);
      expect(()=>point(contextual)).not.toThrow();
      if(all.length<=3){
        const a=point(contextual), b=point(slots);
        while(!a.result&&!b.result&&a.tick<12000){a.step(null);b.step(null);}
        expect(a.result).toBeDefined();expect(a.events).toEqual(b.events);expect(a.result).toEqual(b.result);
      }
    }
  });
  it('rejects a malformed ephemeral list without weakening the saved catalogue cap',()=>{
    const b=matchedBuilds(comparisonCases[1]).contextual;
    const hook=b.skillTest!;
    const all=hook.contextualTechniques!();
    expect(()=>point({...b,skillTest:{...hook,contextualTechniques:()=>[...all,all[0]!]}})).toThrow(/Invalid contextual TEST/);
    expect(()=>point({...b,skillTest:{...hook,contextualTechniques:()=>all.filter(e=>e.id!=='net_rush')}})).toThrow(/Invalid contextual TEST/);
  });
  it('an extra Glass Counter may execute a real explicit Manual pressure contact, never redirect its aim or replace a requested lob',()=>{
    const {slots,contextual}=matchedBuilds(comparisonCases[3]);
    const fixture={...glassCounterContact,power:slots.power,agility:slots.agility,control:slots.control};
    const command={explicit:true as const,aim:{x:.82,y:-.82}};
    const b=playAuthoredContact(fixture,RACKET_SPORTING_CHOICE_CAREER_V1,slots,command);
    const a=playAuthoredContact(fixture,RACKET_SPORTING_CHOICE_CAREER_V1,contextual,command);
    expect(a.own).toMatchObject({technique:'glass_counter',requested:'pressure',resolved:'pressure',target:b.own.target,tick:b.own.tick});
    expect(b.own.technique).not.toBe('glass_counter');
    const lob={explicit:true as const,aim:{x:.82,y:.82}};
    const al=playAuthoredContact(fixture,RACKET_SPORTING_CHOICE_CAREER_V1,contextual,lob), bl=playAuthoredContact(fixture,RACKET_SPORTING_CHOICE_CAREER_V1,slots,lob);
    expect(al.own.target).toEqual(bl.own.target);expect(al.own.requested).toBe(bl.own.requested);expect(al.own.technique).not.toBe('glass_counter');
  });
});
