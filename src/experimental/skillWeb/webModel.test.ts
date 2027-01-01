import { describe, expect, it } from 'vitest';
import { courtHooks } from './courtHooks';
import { NODES, nodeOf, purchasable, type SkillNode } from './manifest';
import { buySkillRank, type SkillWebCareerV1 } from './careerPlan';
import { SKILL_THRESHOLDS, costOf, type Athlete, type Build } from './progression';
import { EMBLEM_IDS } from './nodeArt';
import { SKETCH } from './courtSketch';
import { WRITTEN, milestone, needsOf, onCourt, routeTo, schoolProgress, stateOf, type WebAthlete } from './webModel';
import type { SkillTestContact } from '../livePractice/skillTestHooks';

const athlete = (level: number, own = { power: 5, agility: 5, control: 5, endurance: 5 }): Athlete => ({ level, own });
const web = (ranks: Build, level = 6, own?: Athlete['own']): WebAthlete => ({ athlete: athlete(level, own), ranks, points: level - costOf(ranks) });
const node = (id: string) => nodeOf(id)!;

describe('skill web screen model', () => {
  it('has an emblem, a court sketch and plain words for every node and rank', () => {
    expect(NODES).toHaveLength(34);
    expect([...EMBLEM_IDS].sort()).toEqual(NODES.map(n => n.id).sort());
    expect(Object.keys(SKETCH).sort()).toEqual(NODES.map(n => n.id).sort());
    expect([...WRITTEN].sort()).toEqual(NODES.filter(purchasable).map(n => n.id).sort());
    for (const n of NODES) for (let rank = 1; rank <= n.costs.length; rank++) expect(onCourt(n, rank).length, n.id).toBeGreaterThan(10);
  });

  it('quotes the sizes the court hooks really use', () => {
    const base: SkillTestContact = { action: 'bandeja', ballY: 2, stretch: .2, preparation: 1, offGlass: false, loft: false, crosscourt: false, actorSpeed: 0, stamina: 1 };
    const hit = (id: string, rank: number, over: Partial<SkillTestContact>) => courtHooks({ [id]: rank }).contact!({ ...base, ...over });
    const percent = (factor: number) => Math.round((1 - factor) * 100);
    const says = (id: string, rank: number, text: string) => expect(onCourt(node(id), rank), `${id} ${rank}`).toContain(text);
    for (const rank of [1, 2, 3]) {
      says('fire_clean_transfer', rank, `${percent(hit('fire_clean_transfer', rank, { action: 'smash' }).spread)}% less`);
      says('fire_heavy_contact', rank, `${percent(hit('fire_heavy_contact', rank, {}).arc)}% flatter`);
      says('water_line_discipline', rank, `${percent(hit('water_line_discipline', rank, { crosscourt: true }).spread)}% less`);
      says('water_calm_hands', rank, `${percent(hit('water_calm_hands', rank, {}).spread)}% less`);
      says('earth_grounded_stance', rank, `${percent(hit('earth_grounded_stance', rank, { stretch: .8, stamina: .5 }).spread)}% less`);
      says('earth_rally_reserve', rank, `${percent(courtHooks({ earth_rally_reserve: rank }).movementDrain!(.5))}% less`);
      says('hybrid_sustained_attack', rank, `${percent(hit('hybrid_sustained_attack', rank, { stamina: .5 }).arc)}% flatter`);
      says('hybrid_moving_placement', rank, `${percent(hit('hybrid_moving_placement', rank, { actorSpeed: 3 }).spread)}% less`);
      // The kernel steps 60 times a second.
      says('air_quick_recovery', rank, `${(hit('air_quick_recovery', rank, {}).recoveryCut / 60).toFixed(2)} s sooner`);
    }
    for (const id of ['fire_efficient_drive', 'air_light_feet', 'water_easy_touch', 'earth_economy_lob']) {
      says(id, 1, `${percent(hit(id, 1, { technique: node(id).technique }).energy)}% less energy`);
    }
    says('water_fine_touch', 1, `${percent(hit('water_fine_touch', 1, { technique: 'soft_angle' }).spread)}% less`);
    says('air_first_step', 1, `${Math.round(courtHooks({ air_first_step: 1 }).rushWindow! * 100)}% further`);
  });

  it('tells ready, short of points, locked, the other version and unbuilt apart', () => {
    const w = web({ air_foundation: 1, air_net_rush: 1 });
    expect(stateOf(node('air_foundation'), w)).toBe('ready');
    expect(stateOf(node('fire_flat_drive'), w)).toBe('locked');
    expect(stateOf(node('fire_vibora'), w)).toBe('soon');
    expect(stateOf(node('air_foundation'), { ...w, points: 0 })).toBe('short');
    const busy = { ...w, blocked: true };
    expect(stateOf(node('air_foundation'), busy)).toBe('paused');
    expect(schoolProgress('air', busy).ready).toBe(0);
    expect(routeTo(node('air_foundation'), busy).next).toBeUndefined();
    expect(milestone(busy)?.ready).not.toBe(true);
    expect(stateOf(node('air_light_feet'), web({ air_first_step: 1 }, 40))).toBe('other');
    expect(stateOf(node('air_foundation'), web({ air_foundation: 5 }, 40))).toBe('maxed');
    expect(schoolProgress('air', w)).toMatchObject({ got: 2, skills: 7 });
  });

  it('lists what a locked skill asks and the road to it', () => {
    const w = web({ water_foundation: 1 }, 14);
    expect(needsOf(node('water_fine_touch'), w).filter(n => !n.ok).map(n => n.label))
      .toEqual(['Level 30 · you 14', 'Control 15 · you 5', 'Soft Angle II']);
    const route = routeTo(node('water_fine_touch'), w);
    expect(route.steps).toEqual([
      { id: 'water_foundation', from: 1, to: 3, cost: 3 },
      { id: 'water_soft_angle', from: 0, to: 2, cost: 3 },
      { id: 'water_fine_touch', from: 0, to: 1, cost: 3 },
    ]);
    expect(route.cost).toBe(9);
    expect(route.train).toEqual(['Reach level 30 (you are 14)', 'Train Control to 15 (you have 5)']);
    expect(route.next).toEqual({ id: 'water_foundation', rank: 2, cost: 1 });
    // A hybrid walks both of its schools.
    expect(routeTo(node('hybrid_overhead_finish'), web({}, 20)).steps.map(s => s.id))
      .toEqual(['fire_foundation', 'air_foundation', 'fire_flat_drive', 'air_net_rush', 'hybrid_overhead_finish']);
  });

  it('every road, followed step by step, is accepted by the plan rules and reaches its skill', () => {
    const own = { power: 30, agility: 30, control: 30, endurance: 30 }, xp = SKILL_THRESHOLDS[99]!;
    for (const goal of NODES.filter(purchasable) as SkillNode[]) {
      let state: SkillWebCareerV1 = { v: 1, ranks: {} };
      for (let i = 0; i < 40 && !state.ranks[goal.id]; i++) {
        const next = routeTo(goal, web(state.ranks, 100, own)).next;
        expect(next, goal.id).toBeDefined();
        const bought = buySkillRank(state, xp, own, next!.id, next!.rank);
        expect(bought, `${goal.id} via ${next!.id} ${next!.rank}`).not.toBeNull();
        state = bought!;
      }
      expect(state.ranks[goal.id], goal.id).toBe(1);
    }
  });

  it('points at something to learn now, else at the nearest technique', () => {
    expect(milestone(web({ water_foundation: 2 }))?.ready).toBe(true);
    const saved = { ...web({}), points: 0 };
    expect(milestone(saved)).toMatchObject({ ready: false });
  });
});
