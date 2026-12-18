import { describe, expect, it } from 'vitest';
import { stageSetup } from './careerSetup';
import { physicalBuildsV1 } from './physicalV1';
import {
  firstPairReply, pairRehearsalHref, pairRehearsalSetup, practicePairPlan, practiceRehearsal, PRACTICE_FEEDS,
} from './practiceRehearsal';
import { PracticePoint, RACKET_COORDINATION_V1, replayPoint } from './simulation';

const context = (plan: 'net_pressure' | 'patient_defense') => {
  const [path, query] = pairRehearsalHref('en', plan).split('?');
  return [path!, new URLSearchParams(query)] as const;
};

describe('fixed no-reward pair-plan rehearsal', () => {
  it('opts in only with the exact standalone fixed-early coverage feed', () => {
    const [path, params] = context('net_pressure');
    expect(practiceRehearsal(path, params, false, 'early')).toBe('pair');
    expect(practicePairPlan(path, params, false, 'early')).toBe('net_pressure');
    expect(practicePairPlan('/career/live', params, false, 'early')).toBeUndefined();
    expect(practicePairPlan(path, params, true, 'early')).toBeUndefined();
    expect(practicePairPlan(path, params, false, 'career')).toBeUndefined();
    expect(practicePairPlan(path, params, false, 'intermediate')).toBeUndefined();
    for (const extra of ['pairplan=patient_defense', 'specialize=power', 'upgrade=power', 'build=power', 'seed=1', 'entry=career', 'savekey=x', 'rehearsal=glass']) {
      expect(practicePairPlan(path, new URLSearchParams(params.toString() + '&' + extra), false, 'early')).toBeUndefined();
    }
    for (const [key, value] of [['pairplan', 'balanced'], ['rehearsal', 'overhead']] as const) {
      const invalid = new URLSearchParams(params);
      invalid.set(key, value);
      expect(practiceRehearsal(path, invalid, false, 'early')).toBeUndefined();
    }
    params.delete('pairplan');
    expect(practiceRehearsal(path, params, false, 'early')).toBeUndefined();
  });

  it('changes one existing tactical input, leaving player capability, partner identities, and far tactic identical', () => {
    const base = stageSetup('early').setup;
    expect(pairRehearsalSetup(base, 'net_pressure')).toEqual({...base, styles: {...base.styles, near:'attacking'}});
    expect(pairRehearsalSetup(base, 'patient_defense')).toEqual({...base, styles: {...base.styles, near:'defensive'}});
  });

  it('records the actual partner depth at first opponent reply on the same coverage feed', () => {
    const run = (plan: 'net_pressure' | 'patient_defense') => {
      const setup = pairRehearsalSetup(stageSetup('early').setup, plan);
      const p = new PracticePoint(PRACTICE_FEEDS.pair, undefined, setup.styles, physicalBuildsV1(setup),
        'near', undefined, RACKET_COORDINATION_V1);
      let actualReply: ReturnType<typeof firstPairReply>;
      while (!actualReply && p.tick < 1800 && !p.result) {
        const offset = p.events.length;
        p.step(null);
        actualReply = firstPairReply(p.events, offset, p.athletes[1]!.z);
      }
      expect(actualReply?.partnerDepth).toBeGreaterThan(0);
      expect(replayPoint(p.replayData()).events).toEqual(p.events);
      return { actualReply, first: p.events.find(e => e.kind === 'stroke'), seed:p.seed };
    };
    const net = run('net_pressure'); const defend = run('patient_defense');
    expect(net.seed).toBe(defend.seed);
    expect(net.first).toMatchObject({tick:95, actor:'alex', action:'backhand'});
    expect(defend.first).toMatchObject({tick:95, actor:'alex', action:'backhand'});
    expect(defend.actualReply!.partnerDepth - net.actualReply!.partnerDepth).toBeGreaterThan(1.5);
    expect(firstPairReply([], 0, 5)).toBeUndefined();
  });
});
