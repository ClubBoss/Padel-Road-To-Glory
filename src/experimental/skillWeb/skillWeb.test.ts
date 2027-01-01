import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LONG_ATHLETE_THRESHOLDS } from '../../lib/legacies/progression';
import { NEUTRAL_BUILD, PracticePoint, RACKET_SPORTING_CHOICE_CAREER_V1 } from '../livePractice/simulation';
import { playAuthoredContact } from '../livePractice/ordinaryTechniqueContactFixture';
import { fullStamina } from '../livePractice/unifiedStamina';
import { accuracy, contact, CONTACTS, runningCost, type ContactId } from './contacts';
import { courtHooks, heroBuild } from './courtHooks';
import { manifestJson } from './export';
import { NODES, nodeOf, purchasable } from './manifest';
import { buyableCost, costOf, grow, levelAt, planProblems, SKILL_THRESHOLDS, type Athlete, type Plan } from './progression';

const OWN = { power: 8, agility: 8, control: 8, endurance: 2 };
const plan = (ranks: Plan['ranks'] = {}, active: string[] = []): Plan => ({ ranks, active });
const athlete = (level: number, own = 20): Athlete => ({ level, own: { power: own, agility: own, control: own, endurance: own } });

describe('skill web manifest', () => {
  it('keeps the 34 nodes, all six school pairs and a consistent web', () => {
    expect(NODES).toHaveLength(34);
    expect(new Set(NODES.map(n => n.id)).size).toBe(34);
    const pairs = NODES.filter(n => n.kind === 'hybrid').map(n => [...n.schools].sort().join('+')).sort();
    expect(pairs).toEqual(['air+earth', 'air+fire', 'air+water', 'earth+fire', 'earth+water', 'fire+water']);
    for (const n of NODES) {
      expect(n.gates, n.id).toHaveLength(n.costs.length);
      if (n.exclusiveWith) expect(nodeOf(n.exclusiveWith)?.exclusiveWith).toBe(n.id);
      for (const need of n.gates.flatMap(g => g.nodes ?? [])) {
        const other = nodeOf(need.id)!;
        expect(need.rank, n.id).toBeLessThanOrEqual(other.costs.length);
        // Nothing that can be bought may stand on a node that has no effect yet.
        if (purchasable(n)) expect(purchasable(other), `${n.id} needs ${other.id}`).toBe(true);
      }
    }
  });

  it('hands the UI the same manifest the validator reads', () => {
    expect(readFileSync(new URL('../../../docs/skill-web/nodes.json', import.meta.url), 'utf8')).toBe(manifestJson());
  });
});

describe('proposed level curve and budget', () => {
  it('keeps the game curve to level 25, then slows down to level 100', () => {
    expect(SKILL_THRESHOLDS).toHaveLength(100);
    expect(SKILL_THRESHOLDS.slice(0, 25)).toEqual(LONG_ATHLETE_THRESHOLDS.slice(0, 25));
    const steps = SKILL_THRESHOLDS.slice(1).map((xp, i) => xp - SKILL_THRESHOLDS[i]!);
    // From level 9 on each level asks at least as much as the one before (rounding may move it by one XP).
    // The game's own first eight thresholds end on a 35 XP step that drops to 12; they are kept so no level is lost.
    steps.slice(9).forEach((s, i) => expect(s).toBeGreaterThanOrEqual(steps[i + 8]! - 1));
    expect([25, 30, 50, 75, 100].map(l => SKILL_THRESHOLDS[l - 1])).toMatchSnapshot();
    expect(levelAt(SKILL_THRESHOLDS[99]!)).toBe(100);
  });

  it('cannot fill the whole tree with 100 points', () => {
    expect(buyableCost()).toBe(144);
    expect(buyableCost(true)).toBe(168);
  });

  it('asks for level, own attributes, points, one of two versions and three slots', () => {
    const passive = plan({ fire_foundation: 1, fire_clean_transfer: 1 });
    expect(planProblems(passive, athlete(25))).toEqual([]);
    expect(planProblems(passive, athlete(5))).toContain('fire_clean_transfer 1: level 6');
    // An athlete has only level and own attributes: there is nowhere for equipment to count.
    expect(planProblems(passive, athlete(100, 4))).toContain('fire_clean_transfer 1: own power 5');
    expect(planProblems(plan({ fire_foundation: 5 }), athlete(5))).toContain('costs 9 of 5 points');
    const both = plan({ fire_foundation: 3, fire_flat_drive: 2, fire_deep_pressure: 1, fire_efficient_drive: 1 });
    expect(planProblems(both, athlete(100))).toContain('fire_deep_pressure 1: excludes fire_efficient_drive');
    expect(planProblems(plan({ fire_foundation: 1, fire_vibora: 1 }), athlete(100))).toContain('fire_vibora 1: not built yet');
    const four = ['fire_flat_drive', 'air_net_rush', 'water_soft_angle', 'earth_reset_lob'];
    const ranks = Object.fromEntries([...four.map(id => [id, 1]), ...['fire', 'air', 'water', 'earth'].map(s => [`${s}_foundation`, 1])]);
    expect(planProblems(plan(ranks, four), athlete(100))).toEqual(['more than three active techniques']);
  });

  it('grows one build idea into legal early, middle and late forms', () => {
    const wanted = [['fire_foundation', 5], ['air_foundation', 5], ['fire_flat_drive', 3], ['air_net_rush', 3], ['hybrid_overhead_finish', 3],
      ['fire_clean_transfer', 3], ['fire_heavy_contact', 3], ['air_quick_recovery', 3]] as const;
    let last = 0;
    for (const [level, own] of [[25, 8], [55, 14], [100, 20]] as const) {
      const built = grow(wanted, athlete(level, own));
      expect(planProblems(built, athlete(level, own))).toEqual([]);
      expect(costOf(built.ranks)).toBeGreaterThan(last);
      last = costOf(built.ranks);
    }
  });
});

/** The same ball twice, once without and once with the node. Seeds on which either shot missed are skipped. */
function pair(id: ContactId, base: Plan, node: string, rank = 3) {
  const withNode = plan({ ...base.ranks, [node]: rank }, [...base.active]);
  for (let seed = 1; seed < 60; seed++) {
    const off = contact(id, base, OWN, seed), on = contact(id, withNode, OWN, seed);
    if (off.missed || on.missed) continue;
    // The same contact; the recorded position is a hair apart because the ball has already left on its new flight.
    expect(on.own.tick).toBe(off.own.tick);
    for (const key of ['x', 'y', 'z', 'stretch'] as const) expect(on.own[key]).toBeCloseTo(off.own[key], 2);
    return { off, on, accuracy: () => [accuracy(id, base, OWN), accuracy(id, withNode, OWN)] as const };
  }
  throw new Error('every seed missed');
}
type Check = () => void;
const flat = plan({ fire_flat_drive: 1 }, ['fire_flat_drive']), rush = plan({ air_net_rush: 1 }, ['air_net_rush']);
const angle = plan({ water_soft_angle: 1 }, ['water_soft_angle']), lob = plan({ earth_reset_lob: 1 }, ['earth_reset_lob']);
const steadier = (id: ContactId, node: string, base = plan(), fewerMisses = true): Check => () => {
  const p = pair(id, base, node), [off, on] = p.accuracy();
  expect(p.on.own.target).toEqual(p.off.own.target);
  expect(on.spreadX).toBeLessThan(off.spreadX * .9);
  if (fewerMisses) expect(on.missRate).toBeLessThan(off.missRate);
};
const cheaper = (id: ContactId, node: string, base: Plan, technique: string): Check => () => {
  const p = pair(id, base, node, 1);
  expect(p.off.own.technique).toBe(technique);
  expect(p.on.own.speed).toBe(p.off.own.speed);
  expect(p.on.spent).toBeLessThan(p.off.spent * .75);
};

/** One court check for every node that claims a TEST effect. */
const CHECKS: Readonly<Record<string, Check>> = {
  fire_clean_transfer: steadier('smash', 'fire_clean_transfer'),
  fire_heavy_contact: () => {
    const p = pair('bandeja', plan(), 'fire_heavy_contact');
    expect(p.on.own.speed).toBeGreaterThan(p.off.own.speed * 1.1);
    expect(p.on.spent).toBeGreaterThan(p.off.spent);
  },
  fire_deep_pressure: () => {
    const p = pair('drive', flat, 'fire_deep_pressure', 1), [off, on] = p.accuracy();
    expect([p.off.bite, p.on.bite]).toEqual([9, 13]);
    expect([p.on.own.speed, p.on.spent]).toEqual([p.off.own.speed, p.off.spent]);
    expect(on.missRate).toBeGreaterThan(off.missRate);
  },
  fire_efficient_drive: cheaper('drive', 'fire_efficient_drive', flat, 'flat_drive'),
  air_quick_recovery: () => {
    const p = pair('bandeja', plan(), 'air_quick_recovery');
    expect(p.off.recovery - p.on.recovery).toBe(7);
  },
  air_first_step: () => {
    const p = pair('wideDrive', rush, 'air_first_step', 1);
    expect(p.off.own.technique).toBeUndefined();
    expect(p.on.own.technique).toBe('net_rush');
  },
  air_light_feet: cheaper('drive', 'air_light_feet', rush, 'net_rush'),
  water_line_discipline: steadier('drive', 'water_line_discipline', plan(), false),
  water_calm_hands: steadier('volley', 'water_calm_hands'),
  water_fine_touch: steadier('volley', 'water_fine_touch', angle),
  water_easy_touch: cheaper('volley', 'water_easy_touch', angle, 'soft_angle'),
  earth_grounded_stance: steadier('stretched', 'earth_grounded_stance'),
  earth_rally_reserve: () => {
    const reserve = plan({ earth_rally_reserve: 3 });
    expect(runningCost(reserve, OWN, .6)).toBeLessThan(runningCost(plan(), OWN, .6) * .85);
    expect(runningCost(reserve, OWN, .9)).toBe(runningCost(plan(), OWN, .9));
  },
  earth_deep_reset: () => {
    const p = pair('lobMoment', lob, 'earth_deep_reset', 1);
    expect(p.off.own.technique).toBe('reset_lob');
    expect(p.on.own.target).toEqual(p.off.own.target);
    expect(p.on.own.speed).toBeLessThan(p.off.own.speed);
    expect(p.on.launch.vy).toBeGreaterThan(p.off.launch.vy);
  },
  earth_economy_lob: cheaper('lobMoment', 'earth_economy_lob', lob, 'reset_lob'),
  hybrid_sustained_attack: () => {
    const p = pair('tiredBandeja', plan(), 'hybrid_sustained_attack');
    expect(p.on.own.speed).toBeGreaterThan(p.off.own.speed * 1.08);
    expect(p.on.spent).toBeCloseTo(p.off.spent, 4);
  },
  hybrid_moving_placement: steadier('movingBandeja', 'hybrid_moving_placement', plan(), false),
};

describe('TEST effects on the court', () => {
  it('has a court check for every node that claims one', () => {
    expect(Object.keys(CHECKS).sort()).toEqual(NODES.filter(n => n.status === 'test').map(n => n.id).sort());
  });
  it.each(Object.keys(CHECKS))('%s changes a matched contact', id => CHECKS[id]!(), 30_000);

  it('changes nothing when no node is bought', () => {
    for (const id of Object.keys(CONTACTS) as ContactId[]) {
      const build = heroBuild(plan(), OWN), { skillTest: _, ...bare } = build;
      const fixture = { ...CONTACTS[id], power: build.power, agility: build.agility, control: build.control };
      expect(playAuthoredContact(fixture, RACKET_SPORTING_CHOICE_CAREER_V1, build), id)
        .toEqual(playAuthoredContact(fixture, RACKET_SPORTING_CHOICE_CAREER_V1, bare));
    }
  });

  it('never moves a hand-made aim', () => {
    const play = (ranks: Plan['ranks']) => {
      const build = heroBuild(plan(ranks), OWN);
      return playAuthoredContact(CONTACTS.drive, RACKET_SPORTING_CHOICE_CAREER_V1, build, { explicit: true, aim: { x: 1, y: -.6 } });
    };
    const off = play({}), on = play({ water_line_discipline: 3 });
    expect(on.own.target).toEqual(off.own.target);
    expect(on.risk!.lateralHalfSpan).toBeLessThan(off.risk!.lateralHalfSpan);
  });

  it('is refused anywhere but the hero on the ordinary technique kernel', () => {
    const skillTest = courtHooks({});
    expect(() => new PracticePoint('serve', 1, { near: 'balanced', far: 'balanced' }, { alex: { ...NEUTRAL_BUILD, skillTest } })).toThrow('Skill web TEST hooks');
    expect(() => new PracticePoint('serve', 1, { near: 'balanced', far: 'balanced' }, { alex: heroBuild(plan(), OWN), mia: { ...NEUTRAL_BUILD, skillTest } }, 'near',
      { server: 'mia', deuce: true, attempt: 1 }, RACKET_SPORTING_CHOICE_CAREER_V1, undefined, { version: 1, far: ['all_rounder', 'defensive_retriever'] }, fullStamina())).toThrow('Skill web TEST hooks');
  });
});
