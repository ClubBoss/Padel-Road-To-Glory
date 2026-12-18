// Pure read-only route planner over the existing talent graph. It never writes state and never
// promises a sporting effect: it only names the exact remaining gates between the athlete and a node.
import { axes, type RpgState } from '../../lib/legacies/progression';
import type { DeltaState } from '../w19/deltaEngine';
import { permanentAxesOf, talentBudgetOf, type TalentBuildStateV1 } from './planner';
import { TALENT_GRAPH_V1, findTalentNode, type FamilyId, type TalentGraphConfigV1, type TalentNodeDef } from './schema';

export type EngineGate = 'live' | 'concept' | 'earth_hold';

export interface MasteryRoute {
  readonly node: TalentNodeDef;
  /** Unfulfilled prerequisite nodes in unlock order, ending with the target itself when it is not yet unlocked. */
  readonly steps: readonly TalentNodeDef[];
  /** Highest permanent rank the whole route needs per axis, and how far the athlete is from it. */
  readonly rankDeficit: Readonly<Partial<Record<FamilyId, { need: number; have: number; missing: number }>>>;
  readonly totalRankMissing: number;
  readonly talentPoints: { need: number; free: number; short: number };
  /** Gate beyond the player's control: live ability, concept-only (no court effect), or Endurance HOLD. */
  readonly engineGate: EngineGate;
  readonly unlocked: boolean;
}

const needsEndurance = (n: TalentNodeDef) => n.family === 'endurance' || n.minPermanent.endurance !== undefined;

export function engineGateOf(node: TalentNodeDef): EngineGate {
  if (node.effectKind === 'live_working') return 'live';
  return needsEndurance(node) ? 'earth_hold' : 'concept';
}

function satisfied(id: string, rpg: RpgState, plan: TalentBuildStateV1) {
  return id === 'water_soft_angle' ? rpg.learnedAngle : plan.allocatedIds.includes(id);
}

export function masteryRouteOf(
  node: TalentNodeDef,
  rpg: RpgState,
  delta: DeltaState,
  plan: TalentBuildStateV1,
  graph: TalentGraphConfigV1 = TALENT_GRAPH_V1,
): MasteryRoute {
  const order: TalentNodeDef[] = [];
  const seen = new Set<string>();
  const visit = (n: TalentNodeDef) => {
    if (seen.has(n.id)) return;
    seen.add(n.id);
    for (const pid of n.requiresNodes) {
      const parent = findTalentNode(pid, graph);
      if (parent && !satisfied(pid, rpg, plan)) visit(parent);
    }
    if (!satisfied(n.id, rpg, plan)) order.push(n);
  };
  visit(node);
  const perm = permanentAxesOf(rpg, delta);
  const rankDeficit: Partial<Record<FamilyId, { need: number; have: number; missing: number }>> = {};
  for (const step of order) {
    for (const axis of axes) {
      const need = step.minPermanent[axis];
      if (need === undefined) continue;
      const prev = rankDeficit[axis]?.need ?? 0;
      if (need > prev) rankDeficit[axis] = { need, have: perm[axis], missing: Math.max(0, need - perm[axis]) };
    }
  }
  const totalRankMissing = Object.values(rankDeficit).reduce((s, d) => s + d.missing, 0);
  const need = order.filter(n => n.liveBinding !== 'soft_angle').reduce((s, n) => s + n.talentPointCost, 0);
  const free = talentBudgetOf(rpg, plan, graph).freeTp;
  return {
    node, steps: order, rankDeficit, totalRankMissing,
    talentPoints: { need, free, short: Math.max(0, need - free) },
    engineGate: engineGateOf(node), unlocked: order.length === 0,
  };
}

/**
 * Closest not-yet-unlocked node by remaining permanent rank, then by number of steps.
 * Ties keep graph order, so the answer is stable between renders. Nodes the athlete can already
 * unlock count as distance 0, which is exactly what "ready now" should mean.
 */
export function closestMasteryRoute(
  rpg: RpgState,
  delta: DeltaState,
  plan: TalentBuildStateV1,
  graph: TalentGraphConfigV1 = TALENT_GRAPH_V1,
): MasteryRoute | undefined {
  let best: MasteryRoute | undefined;
  for (const node of graph.nodes) {
    const route = masteryRouteOf(node, rpg, delta, plan, graph);
    if (route.unlocked) continue;
    if (!best || route.totalRankMissing < best.totalRankMissing ||
      (route.totalRankMissing === best.totalRankMissing && route.steps.length < best.steps.length)) best = route;
  }
  return best;
}
