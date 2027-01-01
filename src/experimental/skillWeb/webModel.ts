/**
 * What the skill web screen shows, worked out from the manifest and the plan rules. Presentation only: nothing here
 * decides a cost, a gate or an effect, and nothing is written to a career.
 */
import { NODES, SCHOOL_AXIS, SCHOOL_NAME, nodeOf, purchasable, type Axis, type School, type SkillNode } from './manifest';
import { blocks, costOf, type Athlete, type Build } from './progression';

export const SCHOOLS: readonly School[] = ['fire', 'air', 'water', 'earth'];
export const ATTRIBUTE: Readonly<Record<Axis, string>> = { power: 'Power', agility: 'Agility', control: 'Control', endurance: 'Endurance' };
export const attributeOf = (school: School) => ATTRIBUTE[SCHOOL_AXIS[school]];
export const SCHOOL_LINE: Readonly<Record<School, string>> = {
  fire: 'Hit harder and finish points',
  air: 'Move faster and take the net',
  water: 'Place the ball where you want',
  earth: 'Last longer and defend better',
};

export type WebAthlete = Readonly<{ athlete: Athlete; ranks: Build; points: number; blocked?: boolean }>;

/**
 * maxed  nothing left to buy;  ready  the next rank can be bought now;  short  only points are missing;
 * paused has its ranks and points but a current activity prevents buying; locked a prerequisite is missing; other  the other version was chosen;  soon  no effect yet.
 */
export type NodeState = 'maxed' | 'ready' | 'paused' | 'short' | 'locked' | 'other' | 'soon';

export const rankOf = (ranks: Build, id: string) => ranks[id] ?? 0;

export function stateOf(node: SkillNode, w: WebAthlete): NodeState {
  if (!purchasable(node)) return 'soon';
  const rank = rankOf(w.ranks, node.id);
  if (rank >= node.costs.length) return 'maxed';
  if (node.exclusiveWith && rankOf(w.ranks, node.exclusiveWith)) return 'other';
  if (blocks(node, rank + 1, w.athlete, w.ranks).length) return 'locked';
  return node.costs[rank]! <= w.points ? w.blocked ? 'paused' : 'ready' : 'short';
}

const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V'];
export const roman = (n: number) => ROMAN[n] ?? String(n);
export const points = (n: number) => `${n} ${n === 1 ? 'point' : 'points'}`;

export type Need = Readonly<{ ok: boolean; label: string }>;

/** Everything the next rank asks, met or not, strictest value of each kind. */
export function needsOf(node: SkillNode, w: WebAthlete): Need[] {
  const rank = rankOf(w.ranks, node.id);
  if (!purchasable(node) || rank >= node.costs.length) return [];
  let level = 0;
  const own: Partial<Record<Axis, number>> = {}, before: Record<string, number> = {};
  for (const gate of node.gates.slice(0, rank + 1)) {
    level = Math.max(level, gate.level);
    for (const [axis, min] of Object.entries(gate.own ?? {}) as [Axis, number][]) own[axis] = Math.max(own[axis] ?? 0, min);
    for (const n of gate.nodes ?? []) before[n.id] = Math.max(before[n.id] ?? 0, n.rank);
  }
  const value = (label: string, need: number, have: number): Need =>
    ({ ok: have >= need, label: have >= need ? `${label} ${need}` : `${label} ${need} · you ${have}` });
  return [
    ...(level > 1 || w.athlete.level < level ? [value('Level', level, w.athlete.level)] : []),
    ...(Object.entries(own) as [Axis, number][]).map(([axis, min]) => value(ATTRIBUTE[axis], min, w.athlete.own[axis])),
    ...Object.entries(before).map(([id, min]) => ({ ok: rankOf(w.ranks, id) >= min, label: `${nodeOf(id)!.name} ${roman(min)}` })),
    { ok: node.costs[rank]! <= w.points, label: points(node.costs[rank]!) },
  ];
}

export type Step = Readonly<{ id: string; from: number; to: number; cost: number }>;
export type Route = Readonly<{
  /** Skills to buy, prerequisites first, the goal last. */
  steps: readonly Step[];
  cost: number;
  /** Level and own attributes still to be earned before the whole route can be bought. */
  train: readonly string[];
  /** The first step that can be bought right now. */
  next?: Readonly<{ id: string; rank: number; cost: number }>;
}>;

/** The road to the next rank of a skill: which ranks to buy first and what has to be trained on the way. */
export function routeTo(goal: SkillNode, w: WebAthlete): Route {
  const wanted = new Map<string, number>(), order: string[] = [];
  let level = 0;
  const own: Partial<Record<Axis, number>> = {};
  const visit = (node: SkillNode, rank: number) => {
    const have = rankOf(w.ranks, node.id);
    for (let r = Math.max(have, wanted.get(node.id) ?? 0) + 1; r <= rank; r++) {
      const gate = node.gates[r - 1]!;
      level = Math.max(level, gate.level);
      for (const [axis, min] of Object.entries(gate.own ?? {}) as [Axis, number][]) own[axis] = Math.max(own[axis] ?? 0, min);
      for (const n of gate.nodes ?? []) visit(nodeOf(n.id)!, n.rank);
      wanted.set(node.id, r);
      const at = order.indexOf(node.id);
      if (at >= 0) order.splice(at, 1);
      order.push(node.id);
    }
  };
  if (purchasable(goal) && !(goal.exclusiveWith && rankOf(w.ranks, goal.exclusiveWith)))
    visit(goal, Math.min(goal.costs.length, rankOf(w.ranks, goal.id) + 1));
  const steps = order.map(id => {
    const node = nodeOf(id)!, from = rankOf(w.ranks, id), to = wanted.get(id)!;
    return { id, from, to, cost: node.costs.slice(from, to).reduce((a, b) => a + b, 0) };
  });
  const train = [
    ...(w.athlete.level < level ? [`Reach level ${level} (you are ${w.athlete.level})`] : []),
    ...(Object.entries(own) as [Axis, number][]).filter(([axis, min]) => w.athlete.own[axis] < min)
      .map(([axis, min]) => `Train ${ATTRIBUTE[axis]} to ${min} (you have ${w.athlete.own[axis]})`),
  ];
  const first = steps.find(s => stateOf(nodeOf(s.id)!, w) === 'ready');
  return {
    steps, train, cost: steps.reduce((sum, s) => sum + s.cost, 0),
    ...(first ? { next: { id: first.id, rank: first.from + 1, cost: nodeOf(first.id)!.costs[first.from]! } } : {}),
  };
}

const KIND_ORDER = { technique: 0, hybrid: 1, foundation: 2, passive: 3, variant: 4, capstone: 5 } as const;
/** Points already put into a school; a hybrid counts for both of its schools. */
export const investedIn = (school: School, ranks: Build) =>
  costOf(Object.fromEntries(Object.entries(ranks).filter(([id]) => nodeOf(id)?.schools.includes(school))));

/** The skill the screen points at: something to learn now, else the nearest technique still closed. */
export function milestone(w: WebAthlete): Readonly<{ node: SkillNode; ready: boolean }> | undefined {
  const lean = (n: SkillNode) => Math.max(...n.schools.map(s => investedIn(s, w.ranks)));
  const ready = NODES.filter(n => stateOf(n, w) === 'ready')
    .sort((a, b) => lean(b) - lean(a) || KIND_ORDER[a.kind] - KIND_ORDER[b.kind])[0];
  if (ready) return { node: ready, ready: true };
  const closed = NODES.filter(n => (n.kind === 'technique' || n.kind === 'hybrid') && ['locked', 'short'].includes(stateOf(n, w)))
    .map(node => ({ node, route: routeTo(node, w) }))
    .sort((a, b) => a.route.train.length - b.route.train.length || a.route.cost - b.route.cost || lean(b.node) - lean(a.node))[0];
  return closed ? { node: closed.node, ready: false } : undefined;
}

export const schoolNodes = (school: School) => NODES.filter(n => n.kind !== 'hybrid' && n.schools[0] === school);
export const hybrids = () => NODES.filter(n => n.kind === 'hybrid');

/** Owned ranks, ranks that can be owned, and how many skills can be bought now, for one school of the wheel. */
export function schoolProgress(school: School, w: WebAthlete) {
  const own = schoolNodes(school).filter(purchasable);
  // Only one of the two versions can be owned.
  const countable = own.filter(n => !(n.exclusiveWith && n.id > n.exclusiveWith));
  return {
    got: own.reduce((sum, n) => sum + rankOf(w.ranks, n.id), 0),
    total: countable.reduce((sum, n) => sum + n.costs.length, 0),
    skills: schoolNodes(school).length,
    ready: own.filter(n => stateOf(n, w) === 'ready').length,
  };
}

export const KIND_LINE: Readonly<Record<SkillNode['kind'], string>> = {
  foundation: 'Foundation · always on',
  passive: 'Passive · works by itself',
  technique: 'Technique · used when the moment fits',
  variant: 'Version · pick one of two',
  capstone: 'Capstone',
  hybrid: 'Hybrid · needs two schools',
};
export const schoolsLabel = (node: SkillNode) => node.schools.map(s => SCHOOL_NAME[s]).join(' + ');

const pick = <T>(rank: number, values: readonly T[]) => values[rank - 1]!;
const TIGHT = [7, 13, 20], FLAT = [5, 10, 15], SOONER = ['0.05', '0.08', '0.12'], CHEAP = [8, 14, 20], TIRED = [4, 8, 12], STEADY = [20, 30, 40];

/** What one rank does on court, in the player's words. The sizes mirror courtHooks.ts and the kernel; a test compares them. */
const ON_COURT: Readonly<Record<string, (rank: number) => string>> = {
  fire_foundation: r => `+${r} Power on court: harder shots and faster smashes.`,
  air_foundation: r => `+${r} Agility on court: faster feet and longer reach.`,
  water_foundation: r => `+${r} Control on court: every shot scatters less.`,
  earth_foundation: r => `+${r} Endurance rank on court: every effort costs less energy.`,
  fire_clean_transfer: r => `Set-up smashes: ${pick(r, TIGHT)}% less scatter and a steadier hand.`,
  fire_heavy_contact: r => `Comfortable bandejas, smashes and drives fly ${pick(r, FLAT)}% flatter, so faster.`,
  air_quick_recovery: r => `After a volley or bandeja you are ready again ${pick(r, SOONER)} s sooner.`,
  water_line_discipline: r => `Cross-court shots scatter ${pick(r, TIGHT)}% less. Your aim is never moved.`,
  water_calm_hands: r => `Volleys and bandejas: ${pick(r, TIGHT)}% less scatter and a steadier hand.`,
  earth_grounded_stance: r => `Stretched and tired returns scatter ${pick(r, TIGHT)}% less.`,
  earth_rally_reserve: r => `Below 70% energy, running costs ${pick(r, CHEAP)}% less.`,
  fire_flat_drive: r => pick(r, ['A low, fast drive into the open corner.', 'Flat Drive also from a more stretched ball.', 'Flat Drive even from a very stretched ball.']),
  air_net_rush: r => pick(r, ['Drive deep while the rivals are back, then take the net.', 'Net Rush also from a more stretched ball.', 'Net Rush even from a very stretched ball.']),
  water_soft_angle: r => pick(r, ['A short, low volley wide of both rivals.', 'Soft Angle from further back and from harder balls.', 'Soft Angle from further still and from very hard balls.']),
  earth_reset_lob: r => `Stretched at the back, a high lob that lands ${pick(r, STEADY)}% closer to your aim${r > 1 ? ', from easier balls too' : ''}.`,
  hybrid_overhead_finish: r => pick(r, ['A comfortable high ball becomes an attacking smash.', 'Smash from harder balls and further back.', 'Smash from most high balls, even deeper.']),
  hybrid_court_wall: r => pick(r, ['Off your own glass, drive a counter instead of a high return.', 'A faster glass counter, even when fully stretched.', 'Faster still, even when the rivals are not at the net.']),
  hybrid_patient_bandeja: r => `A stretched bandeja lands ${pick(r, STEADY)}% closer to your aim.`,
  fire_deep_pressure: () => 'Rivals read your Flat Drive later. It is a little harder to land.',
  fire_efficient_drive: () => 'The same Flat Drive for 30% less energy.',
  air_first_step: () => 'Net Rush from balls stretched 10% further.',
  air_light_feet: () => 'The same Net Rush for 30% less energy.',
  water_fine_touch: () => 'A surer Soft Angle: 20% less scatter and a steadier hand.',
  water_easy_touch: () => 'The same Soft Angle for 30% less energy.',
  earth_deep_reset: () => 'Your Reset Lob flies a little higher, so it is harder to cut off.',
  earth_economy_lob: () => 'The same Reset Lob for 30% less energy.',
  hybrid_sustained_attack: r => `Below 70% energy, bandejas and drives fly ${pick(r, TIRED)}% flatter for the same energy.`,
  hybrid_moving_placement: r => `Volleys and bandejas on the move scatter ${pick(r, TIGHT)}% less.`,
};
const PLANNED: Readonly<Record<string, string>> = {
  fire_vibora: 'A sliced overhead that stays low off the glass.',
  air_split_step: 'A quicker first step after the rivals strike.',
  air_net_poach: 'Recover faster after a clean interception.',
  water_chiquita: 'A soft ball dipping at their feet.',
  earth_iron_rhythm: 'Steady late in the longest rallies.',
  hybrid_heavy_angle: 'A fast diagonal that drags them off court.',
};
export const onCourt = (node: SkillNode, rank: number) =>
  ON_COURT[node.id]?.(Math.min(node.costs.length, Math.max(1, rank))) ?? PLANNED[node.id] ?? node.short;
export const WRITTEN = Object.keys(ON_COURT);
