import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { freshRpg, type RpgState } from '../../lib/legacies/progression';
import type { DeltaState } from '../w19/deltaEngine';
import { freshLiving } from '../livingHome/rules';
import { NODES } from './manifest';
import { SkillWebPanel, SchoolView, layoutOf } from './SkillWebPanel';
import type { WebAthlete } from './webModel';

const DAY = 86_400_000;
const career = (cleared = 0, resetAt?: number) => ({
  rpg: { ...freshRpg(), xp: 96, skillWebV1: { v: 1, ranks: { air_foundation: 1, air_net_rush: 1 }, ...(resetAt === undefined ? {} : { resetAt }) } } as RpgState,
  delta: { cleared, clockMs: 10 * DAY, livingV1: freshLiving(), athlete: { axes: { power: 5, agility: 5, control: 5, endurance: 5 } } } as unknown as DeltaState,
});
const panel = (c = career(), blocked = false) => renderToStaticMarkup(<SkillWebPanel {...c} blocked={blocked} act={vi.fn()} />);
const button = (html: string, testid: string) => html.match(new RegExp(`<button[^>]*data-testid="${testid}"[^>]*>`))?.[0];
const athlete: WebAthlete = { athlete: { level: 6, own: { power: 5, agility: 5, control: 5, endurance: 5 } }, ranks: { air_foundation: 1, air_net_rush: 1 }, points: 4 };
const view = (name: string, selected: string, extra: Partial<{ path: boolean; blocked: boolean }> = {}) => renderToStaticMarkup(<SchoolView view={name} selected={selected} path={false} blocked={false}
  w={athlete} setSelected={vi.fn()} setPath={vi.fn()} buy={vi.fn()} close={vi.fn()} {...extra} />);

describe('skill web panel', () => {
  it('is nothing at all in a career without the TEST mark', () => {
    const c = career();
    expect(panel({ rpg: freshRpg(), delta: c.delta })).toBe('');
  });

  it('shows four schools named by their attribute and all six hybrids as buttons', () => {
    const html = panel();
    for (const [school, attribute] of [['fire', 'Power'], ['air', 'Agility'], ['water', 'Control'], ['earth', 'Endurance']]) {
      expect(button(html, `skill-school-${school}`)).toContain(`${attribute}, `);
      expect(html).toContain(`<b>${attribute}</b>`);
    }
    for (const hybrid of NODES.filter(n => n.kind === 'hybrid')) expect(button(html, `skill-node-${hybrid.id}`)).toBeDefined();
    expect(html).toContain('Tap a school or a diamond to see its skills.');
  });

  it('keeps reset in sight and opens it only after a title and once a day', () => {
    expect(button(panel(), 'skill-reset-open')).toContain('disabled');
    expect(panel()).toContain('Opens after your first club title, once a day.');
    expect(button(panel(career(1)), 'skill-reset-open')).not.toContain('disabled');
    expect(panel(career(1, 10 * DAY - 3_600_000))).toContain('Again in 23 h.');
    expect(button(panel(career(1), true), 'skill-reset-open')).toContain('disabled');
  });

  it('lays out all 34 nodes across the four schools and shows each hybrid with both parents', () => {
    const shown = new Set(['fire', 'air', 'water', 'earth'].flatMap(s => layoutOf(s).places.map(p => p.node.id)));
    expect(shown.size).toBe(34);
    for (const hybrid of NODES.filter(n => n.kind === 'hybrid')) {
      const ids = layoutOf(hybrid.id).places.map(p => p.node.id);
      expect(ids).toHaveLength(5);
      expect(ids.every(id => NODES.some(n => n.id === id))).toBe(true);
      expect(new Set(ids.map(id => NODES.find(n => n.id === id)!.schools[0])).size).toBe(2);
    }
  });

  it('gives the chosen skill one action: buy it, or show the road to it', () => {
    const ready = view('water', 'water_foundation');
    expect(button(ready, 'skill-buy-water_foundation')).not.toContain('disabled');
    expect(ready).toContain('+1 Control on court');
    expect(ready).toContain('data-testid="skill-sketch"');
    const busy = view('water', 'water_foundation', { blocked: true });
    expect(button(busy, 'skill-buy-water_foundation')).toContain('disabled');
    expect(button(busy, 'skill-buy-water_foundation')).not.toContain('is-gold');
    expect(busy).toContain('Ready after current activity');
    expect(busy).not.toContain('ready to learn');
    expect(panel(career(), true)).not.toContain('ready to learn');
    expect(panel(career(), true)).not.toContain('Ready to learn');

    const locked = view('water', 'water_fine_touch');
    expect(button(locked, 'skill-show-path')).toBeDefined();
    expect(locked).not.toContain('data-testid="skill-buy-');

    const road = view('water', 'water_fine_touch', { path: true });
    expect(road).toContain('Reach level 30 (you are 6)');
    expect(button(road, 'skill-buy-water_foundation')).toBeDefined();
    expect(road.match(/data-testid="skill-buy-/g)).toHaveLength(1);

    const unbuilt = view('water', 'water_chiquita');
    expect(unbuilt).toContain('Not available yet.');
    expect(unbuilt).not.toContain('data-testid="skill-buy-');
  });
});
