import { NODES, SCHOOL_AXIS, SCHOOL_NAME, nodeOf, type School, type SkillNode } from './manifest';

export type SkillWebScope = 'all' | School;

export interface SchoolTheme {
  readonly id: School;
  readonly name: string;
  readonly axis: string;
  readonly shortAxis: string;
  readonly color: string;
  readonly motto: string;
}

export const SCHOOL_ORDER: readonly School[] = ['fire', 'air', 'water', 'earth'] as const;

export const SCHOOL_THEMES: Readonly<Record<School, SchoolTheme>> = {
  fire: {
    id: 'fire',
    name: SCHOOL_NAME.fire,
    axis: 'Power',
    shortAxis: 'Pow',
    color: '#ff9b79',
    motto: 'Heavy pace & finishing drives',
  },
  air: {
    id: 'air',
    name: SCHOOL_NAME.air,
    axis: 'Agility',
    shortAxis: 'Agi',
    color: '#79e5c6',
    motto: 'First-step reach & net pressure',
  },
  water: {
    id: 'water',
    name: SCHOOL_NAME.water,
    axis: 'Control',
    shortAxis: 'Ctrl',
    color: '#79c4f5',
    motto: 'Angles, touch & court geometry',
  },
  earth: {
    id: 'earth',
    name: SCHOOL_NAME.earth,
    axis: 'Endurance',
    shortAxis: 'End',
    color: '#efcb8a',
    motto: 'Rally poise & defensive resets',
  },
};

export interface NodeVisualMeta {
  readonly shortLabel: string;
  readonly overviewPos: readonly [x: number, y: number];
  readonly schoolPos?: Readonly<Partial<Record<School, readonly [x: number, y: number]>>>;
  readonly oppositeBridge?: boolean;
}

/**
 * Pure presentation layout for the exact 34 nodes in manifest.ts.
 * Never defines costs, gates, or effects — all gameplay authority lives in manifest.ts & careerPlan.ts.
 */
export const NODE_VISUALS: Readonly<Record<string, NodeVisualMeta>> = {
  // ==================== FIRE (7) ====================
  fire_foundation: { shortLabel: 'Fire', overviewPos: [50, 17], schoolPos: { fire: [50, 31] } },
  fire_clean_transfer: { shortLabel: 'Transfer', overviewPos: [38, 10], schoolPos: { fire: [18, 51] } },
  fire_flat_drive: { shortLabel: 'Flat Drive', overviewPos: [50, 5], schoolPos: { fire: [50, 51] } },
  fire_heavy_contact: { shortLabel: 'Heavy Hit', overviewPos: [62, 10], schoolPos: { fire: [82, 51] } },
  fire_deep_pressure: { shortLabel: 'Deep Press', overviewPos: [42, 4], schoolPos: { fire: [28, 71] } },
  fire_efficient_drive: { shortLabel: 'Eff. Drive', overviewPos: [58, 4], schoolPos: { fire: [72, 71] } },
  fire_vibora: { shortLabel: 'Vibora', overviewPos: [32, 6], schoolPos: { fire: [50, 89] } },

  // ==================== AIR (7) ====================
  air_foundation: { shortLabel: 'Air', overviewPos: [82, 50], schoolPos: { air: [50, 31] } },
  air_split_step: { shortLabel: 'Split-Step', overviewPos: [89, 39], schoolPos: { air: [18, 51] } },
  air_net_rush: { shortLabel: 'Net Rush', overviewPos: [95, 50], schoolPos: { air: [50, 51] } },
  air_quick_recovery: { shortLabel: 'Recovery', overviewPos: [89, 61], schoolPos: { air: [82, 51] } },
  air_first_step: { shortLabel: 'First Step', overviewPos: [95, 42], schoolPos: { air: [28, 71] } },
  air_light_feet: { shortLabel: 'Light Feet', overviewPos: [95, 58], schoolPos: { air: [72, 71] } },
  air_net_poach: { shortLabel: 'Net Poach', overviewPos: [94, 67], schoolPos: { air: [50, 89] } },

  // ==================== WATER (7) ====================
  water_foundation: { shortLabel: 'Water', overviewPos: [18, 50], schoolPos: { water: [50, 31] } },
  water_line_discipline: { shortLabel: 'Lines', overviewPos: [11, 39], schoolPos: { water: [18, 51] } },
  water_soft_angle: { shortLabel: 'Soft Angle', overviewPos: [5, 50], schoolPos: { water: [50, 51] } },
  water_calm_hands: { shortLabel: 'Calm Hands', overviewPos: [11, 61], schoolPos: { water: [82, 51] } },
  water_fine_touch: { shortLabel: 'Fine Touch', overviewPos: [5, 42], schoolPos: { water: [28, 71] } },
  water_easy_touch: { shortLabel: 'Easy Touch', overviewPos: [5, 58], schoolPos: { water: [72, 71] } },
  water_chiquita: { shortLabel: 'Chiquita', overviewPos: [6, 67], schoolPos: { water: [50, 89] } },

  // ==================== EARTH (7) ====================
  earth_foundation: { shortLabel: 'Earth', overviewPos: [50, 83], schoolPos: { earth: [50, 31] } },
  earth_grounded_stance: { shortLabel: 'Grounded', overviewPos: [62, 90], schoolPos: { earth: [18, 51] } },
  earth_reset_lob: { shortLabel: 'Reset Lob', overviewPos: [50, 95], schoolPos: { earth: [50, 51] } },
  earth_rally_reserve: { shortLabel: 'Reserve', overviewPos: [38, 90], schoolPos: { earth: [82, 51] } },
  earth_deep_reset: { shortLabel: 'Deep Reset', overviewPos: [58, 96], schoolPos: { earth: [28, 71] } },
  earth_economy_lob: { shortLabel: 'Eco. Lob', overviewPos: [42, 96], schoolPos: { earth: [72, 71] } },
  earth_iron_rhythm: { shortLabel: 'Iron Rhythm', overviewPos: [68, 94], schoolPos: { earth: [50, 89] } },

  // ==================== 6 HYBRIDS (4 adjacent + 2 opposite) ====================
  hybrid_overhead_finish: {
    shortLabel: 'Overhead',
    overviewPos: [79, 22],
    schoolPos: { fire: [82, 12], air: [18, 12] },
  },
  hybrid_court_wall: {
    shortLabel: 'Glass Ctr',
    overviewPos: [79, 78],
    schoolPos: { air: [82, 12], earth: [18, 12] },
  },
  hybrid_patient_bandeja: {
    shortLabel: 'Bandeja',
    overviewPos: [21, 78],
    schoolPos: { earth: [82, 12], water: [82, 12] },
  },
  hybrid_heavy_angle: {
    shortLabel: 'Heavy Ang',
    overviewPos: [21, 22],
    schoolPos: { water: [18, 12], fire: [18, 12] },
  },
  hybrid_sustained_attack: {
    shortLabel: 'Sustained',
    overviewPos: [50, 40],
    schoolPos: { fire: [50, 12], earth: [50, 12] },
    oppositeBridge: true,
  },
  hybrid_moving_placement: {
    shortLabel: 'Move Place',
    overviewPos: [50, 60],
    schoolPos: { air: [50, 12], water: [50, 12] },
    oppositeBridge: true,
  },
};

export interface PrerequisiteEdge {
  readonly id: string;
  readonly from: string;
  readonly to: string;
  readonly kind: 'required' | 'hybrid-required' | 'hybrid-opposite';
  readonly school: School | 'hybrid';
}

/**
 * True prerequisite edges derived strictly from each node's `gates[].nodes` in manifest.ts.
 * Never fabricates thematic links as prerequisites.
 */
export const REQUIRED_EDGES: readonly PrerequisiteEdge[] = (() => {
  const seen = new Set<string>();
  const edges: PrerequisiteEdge[] = [];
  for (const node of NODES) {
    const parentIds = new Set<string>();
    for (const gate of node.gates) {
      for (const req of gate.nodes ?? []) parentIds.add(req.id);
    }
    const isHybrid = node.kind === 'hybrid';
    const isOpposite = Boolean(NODE_VISUALS[node.id]?.oppositeBridge);
    for (const parentId of parentIds) {
      const key = `${parentId}->${node.id}`;
      if (seen.has(key)) continue;
      seen.add(key);
      edges.push({
        id: key,
        from: parentId,
        to: node.id,
        kind: isHybrid ? (isOpposite ? 'hybrid-opposite' : 'hybrid-required') : 'required',
        school: isHybrid ? 'hybrid' : node.schools[0]!,
      });
    }
  }
  return edges;
})();

/** Mutually exclusive variant pairs derived directly from `node.exclusiveWith`. */
export const EXCLUSIVE_PAIRS: readonly (readonly [string, string])[] = (() => {
  const seen = new Set<string>();
  const pairs: [string, string][] = [];
  for (const node of NODES) {
    if (!node.exclusiveWith) continue;
    const key = [node.id, node.exclusiveWith].sort().join('|');
    if (seen.has(key)) continue;
    seen.add(key);
    pairs.push([node.id, node.exclusiveWith]);
  }
  return pairs;
})();

export function nodesForScope(scope: SkillWebScope): readonly SkillNode[] {
  if (scope === 'all') return NODES;
  return NODES.filter(n => n.schools.includes(scope));
}

export function nodeCoords(node: SkillNode, scope: SkillWebScope): readonly [number, number] {
  const visual = NODE_VISUALS[node.id];
  if (!visual) return [50, 50];
  if (scope !== 'all' && visual.schoolPos?.[scope]) return visual.schoolPos[scope]!;
  return visual.overviewPos;
}

/** Direct required node prerequisites for a specific target rank (cumulative up to `rank`). */
export function requiredNodesForRank(node: SkillNode, rank: number): ReadonlyMap<string, number> {
  const reqs = new Map<string, number>();
  for (const gate of node.gates.slice(0, rank)) {
    for (const req of gate.nodes ?? []) {
      reqs.set(req.id, Math.max(reqs.get(req.id) ?? 0, req.rank));
    }
  }
  return reqs;
}

/** Full transitive ancestor IDs (plus self) derived strictly from `gates[].nodes`. */
export function requiredAncestorIds(nodeId: string): Set<string> {
  const visited = new Set<string>();
  const stack = [nodeId];
  while (stack.length) {
    const cur = stack.pop()!;
    if (visited.has(cur)) continue;
    visited.add(cur);
    const node = nodeOf(cur);
    if (!node) continue;
    for (const gate of node.gates) {
      for (const req of gate.nodes ?? []) stack.push(req.id);
    }
  }
  return visited;
}

export function axisDisplayName(axis: string): string {
  switch (axis) {
    case 'power': return 'Power';
    case 'agility': return 'Agility';
    case 'control': return 'Control';
    case 'endurance': return 'Endurance';
    default: return axis;
  }
}

export function schoolPairLabel(schools: readonly School[]): string {
  return schools.map(s => SCHOOL_NAME[s]).join(' × ');
}

export function schoolAxisOf(school: School) {
  return SCHOOL_AXIS[school];
}
