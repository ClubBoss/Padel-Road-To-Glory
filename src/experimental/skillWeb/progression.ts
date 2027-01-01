/**
 * Skill web, developer TEST: the proposed level curve, the point budget and what makes a build legal. Pure numbers.
 * Nothing here reads or writes a career, and none of it is a game law yet.
 */
import { LONG_ATHLETE_THRESHOLDS } from '../../lib/legacies/progression';
import { NODES, nodeOf, purchasable, type Axis, type School, type SkillNode } from './manifest';

export const MAX_LEVEL = 100;
export const ACTIVE_SLOTS = 3;
/** Proposal: one point per level, Lv 1 included. XP gives points only, never attributes. */
export const pointsAt = (level: number) => Math.max(0, Math.min(MAX_LEVEL, Math.floor(level)));

/** Growth of the XP needed for the next level: the game's 2% up to Lv 25, easing to 3.5% by Lv 30. */
export const SLOW_FROM = 25, SLOW_TO = 30, EARLY_GROWTH = .02, LATE_GROWTH = .035;
const growthInto = (level: number) => EARLY_GROWTH + (LATE_GROWTH - EARLY_GROWTH) * Math.max(0, Math.min(1, (level - SLOW_FROM) / (SLOW_TO - SLOW_FROM)));
/** XP total needed for level i+1. Lv 1-25 are the thresholds the game already has, so earned XP keeps its level there. */
export const SKILL_THRESHOLDS: readonly number[] = (() => {
  const out = LONG_ATHLETE_THRESHOLDS.slice(0, SLOW_FROM);
  let step = out[SLOW_FROM - 1]! - out[SLOW_FROM - 2]!, xp = out[SLOW_FROM - 1]!;
  for (let level = SLOW_FROM + 1; level <= MAX_LEVEL; level++) {
    step *= 1 + growthInto(level);
    xp += step;
    out.push(Math.ceil(xp));
  }
  return Object.freeze(out);
})();
export const levelAt = (xp: number) => SKILL_THRESHOLDS.filter(n => n <= xp).length;

/** Node id to owned rank. */
export type Build = Readonly<Record<string, number>>;
export type Athlete = Readonly<{
  level: number;
  /** Own trained attributes only. There is no field for equipment, so it cannot qualify anything. */
  own: Readonly<Record<Axis, number>>;
}>;
export type Plan = Readonly<{ ranks: Build; /** Node ids in the three active slots. */ active: readonly string[] }>;

export const costOf = (ranks: Build) => Object.entries(ranks).reduce((sum, [id, rank]) =>
  sum + (nodeOf(id)?.costs.slice(0, rank).reduce((a, b) => a + b, 0) ?? 0), 0);

/** Why a node cannot hold this rank in this build; empty when it can. */
export function blocks(node: SkillNode, rank: number, athlete: Athlete, ranks: Build): string[] {
  const out: string[] = [];
  if (!purchasable(node)) return ['not built yet'];
  if (!Number.isInteger(rank) || rank < 1 || rank > node.costs.length) return ['no such rank'];
  for (const gate of node.gates.slice(0, rank)) {
    if (athlete.level < gate.level) out.push(`level ${gate.level}`);
    for (const [axis, min] of Object.entries(gate.own ?? {}) as [Axis, number][]) if (athlete.own[axis] < min) out.push(`own ${axis} ${min}`);
    for (const n of gate.nodes ?? []) if ((ranks[n.id] ?? 0) < n.rank) out.push(`${n.id} ${n.rank}`);
  }
  if (node.exclusiveWith && ranks[node.exclusiveWith]) out.push(`excludes ${node.exclusiveWith}`);
  return [...new Set(out)];
}

/** Every reason a plan is not legal for this athlete; empty when it is. */
export function planProblems(plan: Plan, athlete: Athlete): string[] {
  const out: string[] = [];
  for (const [id, rank] of Object.entries(plan.ranks)) {
    const node = nodeOf(id);
    if (!node) { out.push(`${id}: unknown node`); continue; }
    for (const why of blocks(node, rank, athlete, plan.ranks)) out.push(`${id} ${rank}: ${why}`);
  }
  const spent = costOf(plan.ranks);
  if (spent > pointsAt(athlete.level)) out.push(`costs ${spent} of ${pointsAt(athlete.level)} points`);
  if (plan.active.length > ACTIVE_SLOTS) out.push('more than three active techniques');
  if (new Set(plan.active).size !== plan.active.length) out.push('the same technique twice');
  for (const id of plan.active) if (!nodeOf(id)?.active || !plan.ranks[id]) out.push(`${id}: not an owned technique`);
  return out;
}

/** The most points a build can ever spend: every node that works, one of each exclusive pair. */
export function buyableCost(includeProposals = false): number {
  const taken = new Set<string>();
  return NODES.reduce((sum, n) => {
    if (!includeProposals && !purchasable(n)) return sum;
    if (n.exclusiveWith && taken.has(n.exclusiveWith)) return sum;
    taken.add(n.id);
    return sum + n.costs.reduce((a, b) => a + b, 0);
  }, 0);
}

/**
 * Buys the wanted ranks in order while they stay legal and affordable, raising each node one rank at a time.
 * Used to turn one build idea into the early, middle and late form of it at the same earned budget.
 */
export function grow(wanted: readonly (readonly [id: string, rank: number])[], athlete: Athlete): Plan {
  const ranks: Record<string, number> = {};
  let bought = true;
  while (bought) {
    bought = false;
    for (const [id, rank] of wanted) {
      const node = nodeOf(id)!;
      while ((ranks[id] ?? 0) < rank) {
        const next = (ranks[id] ?? 0) + 1;
        if (blocks(node, next, athlete, ranks).length || costOf(ranks) + node.costs[next - 1]! > pointsAt(athlete.level)) break;
        ranks[id] = next;
        bought = true;
      }
    }
  }
  const active = wanted.map(([id]) => id).filter((id, i, all) => nodeOf(id)!.active && ranks[id] && all.indexOf(id) === i).slice(0, ACTIVE_SLOTS);
  return { ranks, active };
}

/** Which schools a build is made of, by points spent. Identity comes from the allocation, never from a chosen class. */
export function schoolShares(ranks: Build): Readonly<Record<School, number>> {
  const out: Record<School, number> = { fire: 0, air: 0, water: 0, earth: 0 };
  for (const [id, rank] of Object.entries(ranks)) {
    const node = nodeOf(id);
    if (!node) continue;
    const cost = costOf({ [id]: rank });
    for (const s of node.schools) out[s] += cost / node.schools.length;
  }
  return out;
}
