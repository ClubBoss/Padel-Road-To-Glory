import { describe, expect, it } from 'vitest';
import { allocate, creditSet, creditTraining, freshRpg } from '../../lib/legacies/progression';
import { createArchiveCareer } from '../v10g/sportFirst';
import { allocatePreviewNode, freshTalentBuildV1 } from './planner';
import { closestMasteryRoute, engineGateOf, masteryRouteOf } from './masteryPath';
import { findTalentNode } from './schema';

const delta = createArchiveCareer(1000, 'sport-stable');
const node = (id: string) => findTalentNode(id)!;

describe('mastery route (read-only precise gates)', () => {
  it('orders unmet parents before the target and shares one rank requirement per axis', () => {
    const rpg = creditSet(freshRpg(), { id: 's1', won: true });
    const route = masteryRouteOf(node('fire_vibora_finish'), rpg, delta, freshTalentBuildV1());
    expect(route.steps.map(n => n.id)).toEqual(['fire_heavy_contact', 'fire_bandeja_bite', 'fire_vibora_finish']);
    expect(route.rankDeficit.power).toMatchObject({ need: 9 });
    expect(route.talentPoints.need).toBe(4);
    expect(route.unlocked).toBe(false);
  });

  it('names what only a separate authority can open instead of a player action', () => {
    expect(engineGateOf(node('water_soft_angle'))).toBe('live');
    expect(engineGateOf(node('water_line_discipline'))).toBe('concept');
    expect(engineGateOf(node('earth_deep_reset'))).toBe('earth_hold');
    expect(engineGateOf(node('hybrid_court_wall'))).toBe('earth_hold');
  });

  it('drops unlocked ancestors and finds a closest route without writing state', () => {
    let rpg = creditSet(freshRpg(), { id: 's1', won: true });
    for (let i = 0; i < 4; i++) rpg = allocate(rpg, 'power');
    const plan = allocatePreviewNode(freshTalentBuildV1(), 'fire_heavy_contact', rpg, delta)!;
    const snapshot = JSON.stringify([rpg, plan]);
    const route = masteryRouteOf(node('fire_bandeja_bite'), rpg, delta, plan);
    expect(route.steps.map(n => n.id)).toEqual(['fire_bandeja_bite']);
    const closest = closestMasteryRoute(rpg, delta, plan);
    expect(closest).toBeDefined();
    expect(closest!.unlocked).toBe(false);
    expect(JSON.stringify([rpg, plan])).toBe(snapshot);
  });
});

describe('live technique route matches its actual eligibility', () => {
  it('does not count base Control or an Endurance point toward live Soft Angle', () => {
    const rpg = allocate(creditSet(freshRpg(), { id: 's1', won: true }), 'endurance');
    const soft = node('water_soft_angle');
    const route = masteryRouteOf(soft, rpg, delta, freshTalentBuildV1());
    expect(route.rankDeficit.control).toEqual({ need: 1, have: 0, missing: 1 });
    expect(route.totalRankMissing).toBe(1);
    expect(route.liveSetsMissing).toBe(0);
    expect(closestMasteryRoute(rpg, delta, freshTalentBuildV1())?.node.id).toBe('water_soft_angle');
  });
  it('surfaces the first-set requirement even when Control is trained first', () => {
    const rpg = creditTraining(freshRpg(), { id: 'drill', axis: 'control', effort: 30 });
    const route = masteryRouteOf(node('water_soft_angle'), rpg, delta, freshTalentBuildV1());
    expect(route.totalRankMissing).toBe(0);
    expect(route.liveSetsMissing).toBe(1);
  });
});
