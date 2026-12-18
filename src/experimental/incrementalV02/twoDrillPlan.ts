import { AXES, HOME_MS, validDrillId } from '../v10c/development';
import type { DeltaState } from '../w19/deltaEngine';
import type { PrimaryAxisId } from '../../core/types';

export type DrillPlan = {
  id: string; career: number; seq: number; axes: readonly [PrimaryAxisId, PrimaryAxisId]; target: string; attempted?: 0 | 1;
};
export const drillLeg = (plan: DrillPlan, leg: 0 | 1) => plan.id + ':' + leg;

export function phaseOf(plan: DrillPlan, state: DeltaState) {
  const development = state.development;
  if (!validDrillId(drillLeg(plan, 0)) || !development || plan.career !== state.athlete.createdAtMs || plan.seq !== state.matchSeq ||
      state.draft || state.tour?.active) return 'invalid';
  const witness = development.homeCompletion;
  const receipt = witness?.career === plan.career && witness.seq === plan.seq ? witness : undefined;
  const home = development.home;
  if (receipt?.id === drillLeg(plan, 1) && receipt.axis === plan.axes[1]) return 'done';
  if (home?.durationMs === HOME_MS && home.drillId === drillLeg(plan, 1) && home.axis === plan.axes[1]) return 'second-active';
  if (home?.durationMs === HOME_MS && home.drillId === drillLeg(plan, 0) && home.axis === plan.axes[0]) return 'first-active';
  if (receipt?.id === drillLeg(plan, 0) && receipt.axis === plan.axes[0]) return 'second';
  return 'first';
}

const key = (namespace: string) => 'padel:two-drill-plan:v1:' + namespace;
export function readDrillPlan(namespace: string): DrillPlan | undefined {
  try {
    const raw = sessionStorage.getItem(key(namespace));
    if (!raw || raw.length > 1200) return;
    const p = JSON.parse(raw) as DrillPlan;
    if (p && (p.attempted === undefined || p.attempted === 0 || p.attempted === 1) && typeof p.id === 'string' && validDrillId(drillLeg(p, 0)) &&
      Number.isSafeInteger(p.career) && Number.isSafeInteger(p.seq) &&
      typeof p.target === 'string' && p.target.length <= 500 &&
      Array.isArray(p.axes) && p.axes.length === 2 && p.axes[0] !== p.axes[1] && p.axes.every(a => AXES.includes(a))) return p;
  } catch { /* Optional preference, never save authority. */ }
}
export function persistDrillPlan(namespace: string, plan?: DrillPlan): boolean {
  try {
    if (plan) sessionStorage.setItem(key(namespace), JSON.stringify(plan));
    else sessionStorage.removeItem(key(namespace));
    return true;
  } catch { return false; }
}
