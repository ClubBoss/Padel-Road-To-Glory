import { describe, expect, it } from 'vitest';
import { buildPointPlan, pointPlanPreview, POINT_PLAN_IDS } from './pointPlans';
import { applyRpg, availableSp, creditSet, freshRpg } from './progression';
import { stageSetup } from '../../experimental/livePractice/careerSetup';
import { CONVERGENCE_SCALE, setupBuilds } from '../../experimental/livePractice/sportingSetup';
import { DEFAULT_SEED, PracticePoint, RACKET_CONVERGENCE_V1, type ScenarioId } from '../../experimental/livePractice/simulation';

const earned = creditSet(creditSet(freshRpg(), { id: 'first', won: false }), { id: 'second', won: false });
const stage = stageSetup('early').setup;
function compare(scenario: ScenarioId) {
  return POINT_PLAN_IDS.map(plan => {
    const setup = applyRpg(stage, buildPointPlan(earned, plan)!);
    const point = new PracticePoint(scenario, DEFAULT_SEED, setup.styles, setupBuilds(setup, CONVERGENCE_SCALE),
      'near', undefined, RACKET_CONVERGENCE_V1);
    let movement = 0;
    let hit;
    while (point.tick < 1200 && !point.result) {
      point.step(null);
      hit = point.events.find(event => event.kind === 'stroke' && event.actor === 'alex');
      if (hit) break;
      const hero = point.athletes[0]!;
      movement = Math.max(movement, Math.hypot(hero.vx, hero.vz));
    }
    if (!hit || hit.kind !== 'stroke') throw new Error('Expected actual Alex contact');
    return { movement, hit };
  });
}
describe('earned equal-budget Live attribute plans', () => {
  it('projects exactly two permanent points, never rewrites source or technique entitlement', () => {
    const before = structuredClone(earned);
    expect(availableSp(earned)).toBe(2);
    expect(POINT_PLAN_IDS.map(id => pointPlanPreview(earned, id)?.ranks)).toEqual([
      { power: 2, agility: 0 }, { power: 1, agility: 1 }, { power: 0, agility: 2 },
    ]);
    for (const id of POINT_PLAN_IDS) {
      const next = buildPointPlan(earned, id)!;
      expect(availableSp(next)).toBe(0);
      expect(next).toEqual({ ...before, ranks: next.ranks });
      const after = applyRpg(stage, next);
      expect(after.athletes.slice(1)).toEqual(stage.athletes.slice(1));
    }
    expect(earned).toEqual(before);
    expect(buildPointPlan(freshRpg(), 'mixed')).toBeNull();
    expect(buildPointPlan(earned, 'endurance')).toBeNull();
  });
  it('moves in two dimensions at the same budget: shot pace on a matched overhead and court movement on a reach feed', () => {
    const [p,m,a] = compare('high');
    // No inferred shot power if the compared shot or incoming geometry did not match.
    const contact = (sample: typeof p) => {
      const { action, tick, x, y, z, incoming } = sample!.hit;
      return [action,tick,x,y,z,incoming];
    };
    expect(contact(p)).toEqual(contact(m));
    expect(contact(m)).toEqual(contact(a));
    expect(p!.hit.speed).toBeGreaterThan(m!.hit.speed);

    expect(m!.hit.speed).toBeGreaterThan(a!.hit.speed);
    const [pr,mr,ar] = compare('reach');
    expect(ar!.movement).toBeGreaterThan(mr!.movement);

    expect(mr!.movement).toBeGreaterThan(pr!.movement);
  });
});
