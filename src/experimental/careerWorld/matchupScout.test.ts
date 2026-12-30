import { describe, expect, it } from 'vitest';
import { PLAN_EDGE_SKILL, planFit, LAW_STYLES } from '../livePractice/courtLaw';
import { createDelta } from '../w19/deltaEngine';
import { freshArchive } from '../bplus/archive';
import { counterPracticeFor, partnerFitNote, planMatchupRead, rivalRecordSummary, rivalTendency, seasonEventReadiness } from './matchupScout';
import type { RivalMemory } from './model';

describe('authentic doubles and rival matchup scouting', () => {
  it('distinguishes contrasting club opponents strictly from measured court law & habits', () => {
    const rushers = rivalTendency('Inez & Dani');
    const lobbers = rivalTendency('Valeria & Tomas');
    expect(rushers?.label).toBe('Net rushers');
    expect(rushers?.stats).toContain('50%');
    expect(lobbers?.label).toBe('Deep lobbers');
    expect(lobbers?.stats).toContain('25% lobs');

    // Verify matchup reads mirror actual courtLaw.planFit & active PLAN_EDGE_SKILL table
    const defVsRushers = planMatchupRead('Inez & Dani', 'patient_defense');
    const aggVsRushers = planMatchupRead('Inez & Dani', 'net_pressure');
    const aggVsLobbers = planMatchupRead('Valeria & Tomas', 'net_pressure');
    expect(defVsRushers?.fit).toBe(planFit('defensive', LAW_STYLES['Inez & Dani']!));
    expect(defVsRushers?.fit).toBe(1);
    expect(PLAN_EDGE_SKILL[LAW_STYLES['Inez & Dani']!].defensive).toBeGreaterThan(0);
    expect(aggVsRushers?.fit).toBe(-1);
    expect(aggVsLobbers?.fit).toBe(1);
    expect(PLAN_EDGE_SKILL[LAW_STYLES['Valeria & Tomas']!].attacking).toBeGreaterThan(0);
  });

  it('surfaces real rematch plan history after a defeat without fabricating records', () => {
    const memory: RivalMemory = {
      first: [2, 0, 2, 4],
      last: [4, 0, 2, 4],
      run: -2,
      plans: { net_pressure: [0, 2] },
    };
    const same = planMatchupRead('Inez & Dani', 'net_pressure', memory);
    const fresh = planMatchupRead('Inez & Dani', 'patient_defense', memory);
    expect(same?.historyNote).toBe('Aggression: 0–2');
    expect(fresh?.historyNote).toContain('Untried plan · 2 straight losses vs them');
    expect(rivalRecordSummary(memory)).toEqual({ won: 0, lost: 2 });
  });

  it('does not convert lifetime plan records into the current loss streak or a total match count', () => {
    const memory: RivalMemory = { first: [2,0,2,4], last: [40,0,2,4], run: -2, plans: { net_pressure: [4,12], balanced:[8,1] } };
    expect(planMatchupRead('Inez & Dani', 'patient_defense', memory)?.historyNote).toBe('Untried plan · 2 straight losses vs them');
  });

  it('describes authentic complementary doubles fit for Mateo, Sofia, and Lucas', () => {
    expect(partnerFitNote('partner_sofia', { power: 18, agility: 10, control: 10 })).toContain('Complements your Power');
    expect(partnerFitNote('partner_mateo', { power: 10, agility: 10, control: 18 })).toContain('Complements your Control');
    expect(partnerFitNote('partner_lucas', { power: 10, agility: 18, control: 10 })).toContain('Complements your Agility');
  });

  it('reads world-pair styles truthfully and distinguishes eligible from competitively ready on court', () => {
    expect(rivalTendency('Generated Pair', 'power')?.label).toBe('Net rushers');
    expect(rivalTendency('Generated Pair', 'agility')?.label).toBe('Deep lobbers');
    expect(rivalTendency('Unknown Unscouted Pair')).toBeUndefined();

    const base = { ...createDelta(1796800400000), cleared: 4, titles: 4, matchSeq: 120, archive: freshArchive('sport-stable') };
    const weak = seasonEventReadiness(base, undefined, 'world');
    expect(weak.band).toBe('uphill');
    expect(weak.label).toContain('below tour benchmark');
    const strong = seasonEventReadiness({
      ...base,
      athlete: { ...base.athlete, axes: { power: 30, agility: 30, control: 30 } },
      archive: { ...base.archive, rarityOverlapV1: 1, owned: ['4:racket:legendary', '4:shoes:legendary'], equipped: { racket: '4:racket:legendary', shoes: '4:shoes:legendary' } },
    }, undefined, 'open');
    expect(strong.label).toContain('tour benchmark');
    expect(strong.gap).toBeGreaterThan(weak.gap);
    expect(strong.detail).toContain('Reference build only');
  });
});

it('recommends an existing counter drill only for known opposing court styles', () => {
  expect(counterPracticeFor(rivalTendency('Camila & Diego'))).toBe('lob');
  expect(counterPracticeFor(rivalTendency('Nora & Sam'))).toBe('volley');
  expect(counterPracticeFor(rivalTendency('Mia & Leo'))).toBeUndefined();
  expect(counterPracticeFor(rivalTendency('unknown'))).toBeUndefined();
});
