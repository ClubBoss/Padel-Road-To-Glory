import { preparationChoice, readPreparationTarget, type PreparationTarget } from '../waveX2/rematchPreparation';
import { AXES, HOME_MS, validDrillId } from '../v10c/development';
import type { DeltaState } from '../w19/deltaEngine';
import type { PrimaryAxisId } from '../../core/types';

export type DrillPlan = {
  id: string; career: number; seq: number; axes: readonly [PrimaryAxisId, PrimaryAxisId]; target: string; setup?: PreparationTarget; attempted?: 0 | 1;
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


export const drillTargetKey = (target: PreparationTarget) =>
  JSON.stringify([target.career, target.seq, target.frontier, target.rival, target.plan, target.side]);

export function restorableDrillSetup(state: DeltaState, plan: DrillPlan | undefined, explicitSetup: boolean) {
  const setup = plan?.setup;
  if (explicitSetup || !plan || !setup || setup.champion || setup.development !== 'live' || !setup.plan ||
      drillTargetKey(setup) !== plan.target || phaseOf(plan, state) === 'invalid' ||
      state.tour?.active || !preparationChoice(state, setup, true)) return;
  return setup;
}

const key = (namespace: string) => 'padel:two-drill-plan:v2:' + namespace;
export function readDrillPlan(namespace: string, storage?: Pick<Storage, 'getItem'>): DrillPlan | undefined {
  try {
    const raw = (storage ?? window.localStorage).getItem(key(namespace));
    if (!raw || raw.length > 1500) return;
    const p = JSON.parse(raw) as DrillPlan;
    if (p && (p.attempted === undefined || p.attempted === 0 || p.attempted === 1) && typeof p.id === 'string' && validDrillId(drillLeg(p, 0)) &&
      Number.isSafeInteger(p.career) && Number.isSafeInteger(p.seq) &&
      typeof p.target === 'string' && p.target.length <= 500 &&
      Array.isArray(p.axes) && p.axes.length === 2 && p.axes[0] !== p.axes[1] && p.axes.every(a => AXES.includes(a))) {
      const setup = readPreparationTarget(namespace, { getItem: () => JSON.stringify(p.setup) ?? null });
      if (setup && setup.career === p.career && setup.seq === p.seq && setup.development === 'live' &&
          !setup.champion && drillTargetKey(setup) === p.target) return { ...p, setup };
    }
  } catch { /* Optional preference, never save authority. */ }
}
export function persistDrillPlan(namespace: string, plan: DrillPlan | undefined, expected: DrillPlan | undefined,
  storage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>): boolean {
  try {
    const store = storage ?? window.localStorage;
    const live = readDrillPlan(namespace, store);
    // Advisory preference guard. The game state Start still needs the authoritative revision CAS.
    if (live?.id !== expected?.id || live?.attempted !== expected?.attempted || live?.target !== expected?.target ||
        live?.axes[0] !== expected?.axes[0] || live?.axes[1] !== expected?.axes[1]) return false;
    if (plan) store.setItem(key(namespace), JSON.stringify(plan));
    else store.removeItem(key(namespace));
    return true;
  } catch { return false; }
}
