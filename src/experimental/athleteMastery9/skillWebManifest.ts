import type { Axis } from '../../lib/legacies/progression';
import type { TechniqueIdV1 } from './techniqueRegistryV1';

export type SkillWebSchoolId = Axis;
export type SkillWebViewMode = 'all' | SkillWebSchoolId;
export type SkillWebNodeKind = 'core' | 'branch' | 'capstone' | 'hybrid';
export type SkillWebIconId =
  | 'flame'
  | 'wind'
  | 'mountain'
  | 'droplets'
  | 'zap'
  | 'footprints'
  | 'target'
  | 'shield'
  | 'compass'
  | 'crosshair'
  | 'swords'
  | 'feather'
  | 'anchor'
  | 'activity'
  | 'eye'
  | 'clock'
  | 'crown'
  | 'award'
  | 'sparkles'
  | 'corner-up-left'
  | 'corner-up-right'
  | 'arrow-up'
  | 'arrow-up-right'
  | 'layers'
  | 'heart-pulse'
  | 'navigation'
  | 'refresh'
  | 'sliders'
  | 'trending-up';

export interface SkillWebSchoolSpec {
  readonly id: SkillWebSchoolId;
  readonly name: string;
  readonly axisLabel: string;
  readonly shortAxis: string;
  readonly motto: string;
  readonly color: string;
  readonly glow: string;
  readonly icon: SkillWebIconId;
  /** Anchor position (0..100%) on the overview constellation canvas. */
  readonly overviewAnchor: readonly [x: number, y: number];
}

export interface SkillWebNodeSpec {
  readonly id: string;
  readonly label: string;
  readonly shortLabel: string;
  readonly school: SkillWebSchoolId | 'hybrid';
  readonly axes: readonly SkillWebSchoolId[];
  readonly kind: SkillWebNodeKind;
  readonly tier: 1 | 2 | 3;
  readonly icon: SkillWebIconId;
  /** Live engine binding when this node is backed by a real registered technique. */
  readonly technique?: TechniqueIdV1;
  /** Concept-only summary shown when no admitted live technique is bound. */
  readonly conceptSummary?: string;
  /** Prerequisite node IDs within this manifest for organic path illumination. */
  readonly parents: readonly string[];
  /** True for the 2 opposite-school crossing hybrids (Fire×Earth, Air×Water). */
  readonly oppositeBridge?: boolean;
  /** Position (0..100%) on the Full Web overview canvas. */
  readonly overviewPos: readonly [x: number, y: number];
  /** Position (0..100%) when viewing this node's school in Focused School mode. */
  readonly schoolPos?: Readonly<Partial<Record<SkillWebSchoolId, readonly [x: number, y: number]>>>;
}

export interface SkillWebEdgeSpec {
  readonly id: string;
  readonly from: string;
  readonly to: string;
  readonly school: SkillWebSchoolId | 'hybrid';
  readonly kind: 'branch' | 'hybrid-ring' | 'hybrid-opposite';
}

export const SKILL_WEB_SCHOOLS: readonly SkillWebSchoolSpec[] = [
  {
    id: 'power',
    name: 'Fire',
    axisLabel: 'Power',
    shortAxis: 'Pow',
    motto: 'Heavy pace & finishing drives',
    color: '#ff9b79',
    glow: 'rgba(255, 155, 121, 0.34)',
    icon: 'flame',
    overviewAnchor: [50, 17],
  },
  {
    id: 'agility',
    name: 'Air',
    axisLabel: 'Agility',
    shortAxis: 'Agi',
    motto: 'First-step reach & net pressure',
    color: '#79e5c6',
    glow: 'rgba(121, 229, 198, 0.32)',
    icon: 'wind',
    overviewAnchor: [83, 50],
  },
  {
    id: 'endurance',
    name: 'Earth',
    axisLabel: 'Endurance',
    shortAxis: 'End',
    motto: 'Rally poise & defensive resets',
    color: '#efcb8a',
    glow: 'rgba(239, 203, 138, 0.32)',
    icon: 'mountain',
    overviewAnchor: [50, 83],
  },
  {
    id: 'control',
    name: 'Water',
    axisLabel: 'Control',
    shortAxis: 'Ctrl',
    motto: 'Angles, touch & court geometry',
    color: '#79c4f5',
    glow: 'rgba(121, 196, 245, 0.34)',
    icon: 'droplets',
    overviewAnchor: [17, 50],
  },
] as const;

export const SKILL_WEB_SCHOOL_BY_ID: Readonly<Record<SkillWebSchoolId, SkillWebSchoolSpec>> = {
  power: SKILL_WEB_SCHOOLS[0]!,
  agility: SKILL_WEB_SCHOOLS[1]!,
  endurance: SKILL_WEB_SCHOOLS[2]!,
  control: SKILL_WEB_SCHOOLS[3]!,
};

/**
 * Data-driven 34-node Skill Web manifest (4 schools × 7 nodes + 6 hybrid routes).
 * Future confirmed techniques from Claude can bind to any node by adding `technique: '<id>'`
 * without redesigning the view or layout. Only nodes whose bound `technique` is admitted by
 * the live registry can ever expose a learn/equip/unequip action.
 */
export const SKILL_WEB_NODES: readonly SkillWebNodeSpec[] = [
  // ==================== FIRE / POWER (7 nodes) ====================
  {
    id: 'flat_drive',
    label: 'Flat Drive',
    shortLabel: 'Fire',
    school: 'power',
    axes: ['power'],
    kind: 'core',
    tier: 1,
    icon: 'flame',
    technique: 'flat_drive',
    parents: [],
    overviewPos: [50, 17],
    schoolPos: { power: [50, 32] },
  },
  {
    id: 'fire_clean_transfer',
    label: 'Clean Transfer',
    shortLabel: 'Transfer',
    school: 'power',
    axes: ['power'],
    kind: 'branch',
    tier: 1,
    icon: 'trending-up',
    conceptSummary: 'Sharper weight transfer on chest-high drives from the backcourt.',
    parents: ['flat_drive'],
    overviewPos: [38, 10],
    schoolPos: { power: [23, 51] },
  },
  {
    id: 'fire_heavy_baseline',
    label: 'Heavy Baseline',
    shortLabel: 'Baseline',
    school: 'power',
    axes: ['power'],
    kind: 'branch',
    tier: 1,
    icon: 'crosshair',
    conceptSummary: 'Deeper backcourt pace that pushes opponents off the service line.',
    parents: ['flat_drive'],
    overviewPos: [62, 10],
    schoolPos: { power: [77, 51] },
  },
  {
    id: 'fire_bandeja_bite',
    label: 'Bandeja Bite',
    shortLabel: 'Bandeja',
    school: 'power',
    axes: ['power'],
    kind: 'branch',
    tier: 2,
    icon: 'swords',
    conceptSummary: 'Low-skidding overhead slice to keep rivals pinned behind the glass.',
    parents: ['fire_clean_transfer'],
    overviewPos: [32, 5],
    schoolPos: { power: [18, 70] },
  },
  {
    id: 'fire_kick_pressure',
    label: 'Kick Pressure',
    shortLabel: 'Kick',
    school: 'power',
    axes: ['power'],
    kind: 'branch',
    tier: 2,
    icon: 'arrow-up-right',
    conceptSummary: 'High-bouncing top-spin overhead aimed toward the side fence.',
    parents: ['fire_heavy_baseline'],
    overviewPos: [68, 5],
    schoolPos: { power: [82, 70] },
  },
  {
    id: 'fire_corner_crush',
    label: 'Corner Crush',
    shortLabel: 'Crush',
    school: 'power',
    axes: ['power'],
    kind: 'branch',
    tier: 3,
    icon: 'corner-up-right',
    conceptSummary: 'Follow-up drive into the exposed corner after a forced high reply.',
    parents: ['fire_bandeja_bite', 'fire_kick_pressure'],
    overviewPos: [44, 4],
    schoolPos: { power: [50, 64] },
  },
  {
    id: 'fire_vibora_finish',
    label: 'Vibora Whip',
    shortLabel: 'Vibora',
    school: 'power',
    axes: ['power'],
    kind: 'capstone',
    tier: 3,
    icon: 'award',
    conceptSummary: 'Signature Fire finisher: side-spin overhead with steep skid off the corner glass.',
    parents: ['fire_bandeja_bite', 'fire_corner_crush', 'fire_kick_pressure'],
    overviewPos: [56, 4],
    schoolPos: { power: [50, 88] },
  },

  // ==================== AIR / AGILITY (7 nodes) ====================
  {
    id: 'net_rush',
    label: 'Net Rush',
    shortLabel: 'Air',
    school: 'agility',
    axes: ['agility'],
    kind: 'core',
    tier: 1,
    icon: 'footprints',
    technique: 'net_rush',
    parents: [],
    overviewPos: [82, 50],
    schoolPos: { agility: [50, 32] },
  },
  {
    id: 'air_split_step',
    label: 'Early Split-Step',
    shortLabel: 'Split-Step',
    school: 'agility',
    axes: ['agility'],
    kind: 'branch',
    tier: 1,
    icon: 'activity',
    conceptSummary: 'Earlier first-step read off the opponent contact for quicker court coverage.',
    parents: ['net_rush'],
    overviewPos: [89, 39],
    schoolPos: { agility: [23, 51] },
  },
  {
    id: 'air_net_intercept',
    label: 'Net Intercept',
    shortLabel: 'Intercept',
    school: 'agility',
    axes: ['agility'],
    kind: 'branch',
    tier: 1,
    icon: 'navigation',
    conceptSummary: 'Stepping across the center seam to cut off floating cross-court balls.',
    parents: ['net_rush'],
    overviewPos: [89, 61],
    schoolPos: { agility: [77, 51] },
  },
  {
    id: 'air_boast_counter',
    label: 'Boast Counter',
    shortLabel: 'Boast',
    school: 'agility',
    axes: ['agility'],
    kind: 'branch',
    tier: 2,
    icon: 'corner-up-left',
    conceptSummary: 'Fast transition shot off the side glass to retake the front half.',
    parents: ['air_split_step'],
    overviewPos: [95, 34],
    schoolPos: { agility: [18, 70] },
  },
  {
    id: 'air_quick_recovery',
    label: 'Quick Recovery',
    shortLabel: 'Recovery',
    school: 'agility',
    axes: ['agility'],
    kind: 'branch',
    tier: 2,
    icon: 'refresh',
    conceptSummary: 'Tighter recovery stride back to the volley line after chasing wide.',
    parents: ['air_net_intercept'],
    overviewPos: [95, 66],
    schoolPos: { agility: [82, 70] },
  },
  {
    id: 'air_side_fence',
    label: 'Fence Rescue',
    shortLabel: 'Rescue',
    school: 'agility',
    axes: ['agility'],
    kind: 'branch',
    tier: 3,
    icon: 'zap',
    conceptSummary: 'Last-stride scoop off awkward side-mesh deflections to stay alive.',
    parents: ['air_boast_counter', 'air_quick_recovery'],
    overviewPos: [95, 45],
    schoolPos: { agility: [50, 64] },
  },
  {
    id: 'air_net_flash',
    label: 'Net Rush Poach',
    shortLabel: 'Poach',
    school: 'agility',
    axes: ['agility'],
    kind: 'capstone',
    tier: 3,
    icon: 'award',
    conceptSummary: 'Signature Air finisher: decisive mid-court poach volley into open space.',
    parents: ['air_boast_counter', 'air_side_fence', 'air_quick_recovery'],
    overviewPos: [95, 55],
    schoolPos: { agility: [50, 88] },
  },

  // ==================== EARTH / ENDURANCE (7 nodes) ====================
  {
    id: 'reset_lob',
    label: 'Reset Lob',
    shortLabel: 'Earth',
    school: 'endurance',
    axes: ['endurance'],
    kind: 'core',
    tier: 1,
    icon: 'mountain',
    technique: 'reset_lob',
    parents: [],
    overviewPos: [50, 83],
    schoolPos: { endurance: [50, 32] },
  },
  {
    id: 'earth_steady_base',
    label: 'Grounded Stance',
    shortLabel: 'Stance',
    school: 'endurance',
    axes: ['endurance'],
    kind: 'branch',
    tier: 1,
    icon: 'anchor',
    conceptSummary: 'Calmer balance under repeated lateral chases in long points.',
    parents: ['reset_lob'],
    overviewPos: [62, 90],
    schoolPos: { endurance: [23, 51] },
  },
  {
    id: 'earth_deep_anchor',
    label: 'Deep Anchor',
    shortLabel: 'Anchor',
    school: 'endurance',
    axes: ['endurance'],
    kind: 'branch',
    tier: 1,
    icon: 'shield',
    conceptSummary: 'Composure defending the back corners without conceding easy volleys.',
    parents: ['reset_lob'],
    overviewPos: [38, 90],
    schoolPos: { endurance: [77, 51] },
  },
  {
    id: 'earth_rally_wall',
    label: 'Rally Wall',
    shortLabel: 'Wall',
    school: 'endurance',
    axes: ['endurance'],
    kind: 'branch',
    tier: 2,
    icon: 'layers',
    conceptSummary: 'Consistent high-margin returns that absorb pace and extend the point.',
    parents: ['earth_steady_base'],
    overviewPos: [68, 95],
    schoolPos: { endurance: [18, 70] },
  },
  {
    id: 'earth_second_wind',
    label: 'Second Wind',
    shortLabel: 'Wind',
    school: 'endurance',
    axes: ['endurance'],
    kind: 'branch',
    tier: 2,
    icon: 'heart-pulse',
    conceptSummary: 'Steadier late-set footing when stamina is tested in deciding games.',
    parents: ['earth_deep_anchor'],
    overviewPos: [32, 95],
    schoolPos: { endurance: [82, 70] },
  },
  {
    id: 'earth_glass_patience',
    label: 'Glass Patience',
    shortLabel: 'Patience',
    school: 'endurance',
    axes: ['endurance'],
    kind: 'branch',
    tier: 3,
    icon: 'clock',
    conceptSummary: 'Reading double-glass rebounds calmly to neutralize heavy overheads.',
    parents: ['earth_rally_wall', 'earth_second_wind'],
    overviewPos: [56, 96],
    schoolPos: { endurance: [50, 64] },
  },
  {
    id: 'earth_long_rally',
    label: 'Iron Rhythm',
    shortLabel: 'Rhythm',
    school: 'endurance',
    axes: ['endurance'],
    kind: 'capstone',
    tier: 3,
    icon: 'crown',
    conceptSummary: 'Signature Earth capstone: unshakable poise across marathon rallies.',
    parents: ['earth_rally_wall', 'earth_glass_patience', 'earth_second_wind'],
    overviewPos: [44, 96],
    schoolPos: { endurance: [50, 88] },
  },

  // ==================== WATER / CONTROL (7 nodes) ====================
  {
    id: 'soft_angle',
    label: 'Soft Angle',
    shortLabel: 'Water',
    school: 'control',
    axes: ['control'],
    kind: 'core',
    tier: 1,
    icon: 'target',
    technique: 'soft_angle',
    parents: [],
    overviewPos: [18, 50],
    schoolPos: { control: [50, 32] },
  },
  {
    id: 'water_line_discipline',
    label: 'Line Discipline',
    shortLabel: 'Lines',
    school: 'control',
    axes: ['control'],
    kind: 'branch',
    tier: 1,
    icon: 'compass',
    conceptSummary: 'Steadier cross-court placement windows with smaller margin drift.',
    parents: ['soft_angle'],
    overviewPos: [11, 39],
    schoolPos: { control: [23, 51] },
  },
  {
    id: 'water_serve_read',
    label: 'Return Read',
    shortLabel: 'Return',
    school: 'control',
    axes: ['control'],
    kind: 'branch',
    tier: 1,
    icon: 'eye',
    conceptSummary: 'Cleaner return placement down the center or low at the server feet.',
    parents: ['soft_angle'],
    overviewPos: [11, 61],
    schoolPos: { control: [77, 51] },
  },
  {
    id: 'water_drop_touch',
    label: 'Soft Touch',
    shortLabel: 'Touch',
    school: 'control',
    axes: ['control'],
    kind: 'branch',
    tier: 2,
    icon: 'feather',
    conceptSummary: 'Deadened front-court drop volley that dies short of the service line.',
    parents: ['water_line_discipline'],
    overviewPos: [5, 34],
    schoolPos: { control: [18, 70] },
  },
  {
    id: 'water_precision_lob',
    label: 'Precision Lob',
    shortLabel: 'Lob',
    school: 'control',
    axes: ['control'],
    kind: 'branch',
    tier: 2,
    icon: 'arrow-up',
    conceptSummary: 'Targeted high lob aimed into the back-glass corner to turn defense into control.',
    parents: ['water_serve_read'],
    overviewPos: [5, 66],
    schoolPos: { control: [82, 70] },
  },
  {
    id: 'water_cross_seam',
    label: 'Cross Seam',
    shortLabel: 'Seam',
    school: 'control',
    axes: ['control'],
    kind: 'branch',
    tier: 3,
    icon: 'sliders',
    conceptSummary: 'Threading the gap between rivals to force awkward middle-court replies.',
    parents: ['water_drop_touch', 'water_precision_lob'],
    overviewPos: [5, 45],
    schoolPos: { control: [50, 64] },
  },
  {
    id: 'water_tempo_chiquita',
    label: 'Chiquita Dip',
    shortLabel: 'Chiquita',
    school: 'control',
    axes: ['control'],
    kind: 'capstone',
    tier: 3,
    icon: 'sparkles',
    conceptSummary: 'Signature Water capstone: soft dipping ball below net height at rival feet.',
    parents: ['water_drop_touch', 'water_cross_seam', 'water_precision_lob'],
    overviewPos: [5, 55],
    schoolPos: { control: [50, 88] },
  },

  // ==================== 6 HYBRID ROUTES (4 adjacent + 2 opposite) ====================
  {
    id: 'overhead_finish',
    label: 'Overhead Finish',
    shortLabel: 'Fire × Air',
    school: 'hybrid',
    axes: ['power', 'agility'],
    kind: 'hybrid',
    tier: 2,
    icon: 'swords',
    technique: 'overhead_finish',
    parents: ['flat_drive', 'net_rush'],
    overviewPos: [79, 22],
    schoolPos: { power: [82, 12], agility: [18, 12] },
  },
  {
    id: 'glass_counter',
    label: 'Glass Counter',
    shortLabel: 'Air × Earth',
    school: 'hybrid',
    axes: ['agility', 'endurance'],
    kind: 'hybrid',
    tier: 2,
    icon: 'corner-up-left',
    technique: 'glass_counter',
    parents: ['net_rush', 'reset_lob'],
    overviewPos: [79, 78],
    schoolPos: { agility: [82, 12], endurance: [18, 12] },
  },
  {
    id: 'patient_bandeja',
    label: 'Patient Bandeja',
    shortLabel: 'Earth × Water',
    school: 'hybrid',
    axes: ['endurance', 'control'],
    kind: 'hybrid',
    tier: 2,
    icon: 'feather',
    technique: 'patient_bandeja',
    parents: ['reset_lob', 'soft_angle'],
    overviewPos: [21, 78],
    schoolPos: { endurance: [82, 12], control: [82, 12] },
  },
  {
    id: 'heavy_angle',
    label: 'Heavy Angle',
    shortLabel: 'Water × Fire',
    school: 'hybrid',
    axes: ['control', 'power'],
    kind: 'hybrid',
    tier: 2,
    icon: 'compass',
    conceptSummary: 'Proposed faster diagonal groundstroke blending Fire pace with Water angle setup.',
    parents: ['soft_angle', 'flat_drive'],
    overviewPos: [21, 22],
    schoolPos: { control: [18, 12], power: [18, 12] },
  },
  {
    id: 'sustained_attack',
    label: 'Sustained Attack',
    shortLabel: 'Fire × Earth',
    school: 'hybrid',
    axes: ['power', 'endurance'],
    kind: 'hybrid',
    tier: 3,
    icon: 'zap',
    oppositeBridge: true,
    conceptSummary: 'Proposed opposite-school route: sustained pressure drive built for long rallies.',
    parents: ['flat_drive', 'reset_lob'],
    overviewPos: [50, 40],
    schoolPos: { power: [50, 12], endurance: [50, 12] },
  },
  {
    id: 'moving_placement',
    label: 'Moving Placement',
    shortLabel: 'Air × Water',
    school: 'hybrid',
    axes: ['agility', 'control'],
    kind: 'hybrid',
    tier: 3,
    icon: 'navigation',
    oppositeBridge: true,
    conceptSummary: 'Proposed opposite-school route: contextual placement aid on a moving volley.',
    parents: ['net_rush', 'soft_angle'],
    overviewPos: [50, 60],
    schoolPos: { agility: [50, 12], control: [50, 12] },
  },
] as const;

export const SKILL_WEB_NODE_BY_ID: Readonly<Record<string, SkillWebNodeSpec>> = Object.fromEntries(
  SKILL_WEB_NODES.map(node => [node.id, node]),
);

export const SKILL_WEB_EDGES: readonly SkillWebEdgeSpec[] = SKILL_WEB_NODES.flatMap(node =>
  node.parents.map(parentId => ({
    id: `${parentId}->${node.id}`,
    from: parentId,
    to: node.id,
    school: node.school,
    kind: node.kind === 'hybrid'
      ? (node.oppositeBridge ? 'hybrid-opposite' : 'hybrid-ring')
      : 'branch',
  })),
);

export function schoolNodesForView(view: SkillWebViewMode): readonly SkillWebNodeSpec[] {
  if (view === 'all') return SKILL_WEB_NODES;
  return SKILL_WEB_NODES.filter(
    node => node.school === view || (node.kind === 'hybrid' && node.axes.includes(view)),
  );
}

/** Return the set of ancestor node IDs (and self) for prerequisite path highlighting. */
export function prerequisitePathIds(nodeId: string): Set<string> {
  const visited = new Set<string>();
  const stack = [nodeId];
  while (stack.length) {
    const current = stack.pop()!;
    if (visited.has(current)) continue;
    visited.add(current);
    const spec = SKILL_WEB_NODE_BY_ID[current];
    if (spec) {
      for (const parent of spec.parents) stack.push(parent);
    }
  }
  return visited;
}
