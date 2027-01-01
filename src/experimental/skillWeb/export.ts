/** The manifest as the UI gets it (docs/skill-web/nodes.json). */
import { fullCost, NODES, SCHOOL_AXIS, SCHOOL_NAME } from './manifest';
import { ACTIVE_SLOTS, buyableCost, MAX_LEVEL } from './progression';

export function manifestJson(): string {
  const requires = (gate: (typeof NODES)[number]['gates'][number]) => ({
    level: gate.level, ownAttributes: gate.own ?? {}, nodes: (gate.nodes ?? []).map(n => ({ id: n.id, rank: n.rank })),
  });
  return JSON.stringify({
    version: 'skill-web-test-1',
    note: 'Developer TEST. Costs, gates and effect sizes are proposals. A node with status "proposal" has no effect and cannot be bought.',
    language: 'en', maxLevel: MAX_LEVEL, activeTechniqueSlots: ACTIVE_SLOTS, buyablePoints: buyableCost(),
    schools: Object.entries(SCHOOL_NAME).map(([id, name]) => ({ id, name, attribute: SCHOOL_AXIS[id as keyof typeof SCHOOL_AXIS] })),
    nodes: NODES.map(n => ({
      id: n.id, name: n.name, schools: n.schools, hybrid: n.schools.length === 2, kind: n.kind, status: n.status, icon: n.icon, activeSlot: n.active,
      ranks: n.costs.length, costs: n.costs, totalCost: fullCost(n),
      prerequisiteIds: [...new Set(n.gates.flatMap(g => (g.nodes ?? []).map(x => x.id)))],
      requiresByRank: n.gates.map(requires),
      ...(n.exclusiveWith ? { exclusiveWith: n.exclusiveWith } : {}),
      description: n.short, effect: n.effect,
    })),
  }, null, 2) + '\n';
}
