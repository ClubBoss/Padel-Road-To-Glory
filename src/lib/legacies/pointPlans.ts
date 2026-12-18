import { allocate, availableSp, permanentRank, type RpgState } from './progression';

export const POINT_PLAN_IDS = ['power', 'mixed', 'agility'] as const;
export type PointPlanId = typeof POINT_PLAN_IDS[number];
export const POINT_PLAN_COST = 2;
const plans = {
  power: ['power', 'power'],
  mixed: ['power', 'agility'],
  agility: ['agility', 'agility'],
} as const;

export function buildPointPlan(rpg: RpgState, id: unknown): RpgState | null {
  if (availableSp(rpg) < POINT_PLAN_COST || (id !== 'power' && id !== 'mixed' && id !== 'agility')) return null;
  const [first, second] = plans[id];
  return allocate(allocate(rpg, first), second);
}

export function pointPlanPreview(rpg: RpgState, id: PointPlanId) {
  const next = buildPointPlan(rpg, id);
  return next && {
    ranks: { power: permanentRank(next, 'power'), agility: permanentRank(next, 'agility') },
    remaining: availableSp(next),
  };
}

/** Review changes invalidate intent, even if a queued write picks up a newer row.
 * Routine clocks do not change it. The authority still compare-and-swaps the row. */
export function pointPlanReviewKey(rpg: RpgState, createdAtMs: number, matchSeq: number): string {
  return JSON.stringify([createdAtMs, matchSeq, rpg.xp, rpg.sets,
    ...(['power', 'agility', 'control', 'endurance'] as const).flatMap(axis => [rpg.ranks[axis], rpg.effort[axis]]),
    rpg.learnedAngle, rpg.activeAngle]);
}
