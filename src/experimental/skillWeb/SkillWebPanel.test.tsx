import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { NODES, purchasable } from './manifest';
import { SkillWebPanel } from './SkillWebPanel';
import { EXCLUSIVE_PAIRS, NODE_VISUALS, REQUIRED_EDGES, nodesForScope } from './skillWebLayout';
import { freshRpg, type RpgState } from '../../lib/legacies/progression';
import { type DeltaState } from '../w19/deltaEngine';
import { freshLiving } from '../livingHome/rules';

function makeFixture({
  xp = 96,
  ranks = { air_foundation: 1, air_net_rush: 1 },
  cleared = 0,
  resetAt,
  clockMs = Date.UTC(2026, 11, 28, 16),
}: {
  xp?: number;
  ranks?: Record<string, number>;
  cleared?: number;
  resetAt?: number;
  clockMs?: number;
} = {}): { rpg: RpgState; delta: DeltaState } {
  const rpg: RpgState = {
    ...freshRpg(),
    xp,
    skillWebV1: resetAt !== undefined ? { v: 1, ranks, resetAt } : { v: 1, ranks },
  };
  const delta = {
    cleared,
    clockMs,
    athlete: { axes: { power: 4, agility: 6, control: 5 } },
    livingV1: freshLiving(),
  } as DeltaState;
  return { rpg, delta };
}

describe('SkillWebPanel native authored UI', () => {
  it('maps all 34 manifest nodes without inventing nodes or fake prerequisite edges', () => {
    expect(NODES).toHaveLength(34);
    expect(Object.keys(NODE_VISUALS).sort()).toEqual(NODES.map(n => n.id).sort());
    expect(NODES.filter(n => !purchasable(n))).toHaveLength(6);
    expect(EXCLUSIVE_PAIRS).toHaveLength(4);

    for (const s of ['fire', 'air', 'water', 'earth'] as const) {
      // 7 school nodes + 3 connected hybrid paths = 10 nodes per focused school view.
      expect(nodesForScope(s)).toHaveLength(10);
    }

    // Every edge in REQUIRED_EDGES must correspond to an actual gate.nodes prerequisite in manifest.ts.
    for (const edge of REQUIRED_EDGES) {
      const target = NODES.find(n => n.id === edge.to);
      expect(target).toBeDefined();
      const declaredParents = new Set(target!.gates.flatMap(g => (g.nodes ?? []).map(r => r.id)));
      expect(declaredParents.has(edge.from)).toBe(true);
    }
  });

  it('renders visual overview, 100-point budget, true gates, and zero equip/slot UI', () => {
    const { rpg, delta } = makeFixture();
    const html = renderToStaticMarkup(<SkillWebPanel rpg={rpg} delta={delta} blocked={false} act={vi.fn()} />);

    expect(html).toContain('data-testid="skill-web-panel"');
    expect(html).toContain('Lv 6/100');
    expect(html).toContain('<strong>4</strong> SP');
    expect(html).toContain('data-testid="sw-scope-all"');
    expect(html).toContain('data-testid="sw-scope-air"');
    expect(html).toContain('data-testid="sw-node-air_foundation"');
    expect(html).toContain('data-testid="skill-buy-air_foundation"');
    expect(html).toContain('Improve to 2/5 · 1 SP');
    expect(html).toContain('Locked until first club title');
    // No equipment slots or mandatory equip flow in the 100-point skill web.
    expect(html).not.toMatch(/Unequip|Equip ·|On court 0\/3|Loadout/i);
  });

  it('reflects blocked preparation state and post-title reset / 24h cooldown truthfully', () => {
    const blockedFixture = makeFixture();
    const blockedHtml = renderToStaticMarkup(
      <SkillWebPanel rpg={blockedFixture.rpg} delta={blockedFixture.delta} blocked={true} act={vi.fn()} />,
    );
    expect(blockedHtml).toContain('Finish your active session or match before investing points.');
    expect(blockedHtml).toContain('Locked during session · 1 SP');

    const titleFixture = makeFixture({ cleared: 1 });
    const titleHtml = renderToStaticMarkup(
      <SkillWebPanel rpg={titleFixture.rpg} delta={titleFixture.delta} blocked={false} act={vi.fn()} />,
    );
    expect(titleHtml).toContain('Free · ready');
    expect(titleHtml).toContain('Reset with mentor');

    const cooldownFixture = makeFixture({
      cleared: 1,
      clockMs: Date.UTC(2026, 11, 28, 16),
      resetAt: Date.UTC(2026, 11, 28, 10),
    });
    const cooldownHtml = renderToStaticMarkup(
      <SkillWebPanel rpg={cooldownFixture.rpg} delta={cooldownFixture.delta} blocked={false} act={vi.fn()} />,
    );
    expect(cooldownHtml).toContain('18h left');
    expect(cooldownHtml).toContain('Available in 18h');
  });
});
