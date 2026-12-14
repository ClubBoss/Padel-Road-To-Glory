import type { MatchPlan } from '../../core/match/rallyTrace';
import { DELTA_PLANS, type DeltaState } from '../w19/deltaEngine';
import { matchIntent, rematchSelection, type MatchChoice } from './waveX2Model';

export type PreparationTarget = Readonly<{
  career: number; seq: number; frontier: number; rival: string; champion: boolean; plan?: MatchPlan;
}>;

const key = (namespace: string) => namespace + ':rematch-preparation-v1';

/** A tab-local navigation hint, never a draft or sporting input. */
export function readPreparationTarget(namespace: string, storage?: Pick<Storage, 'getItem'>): PreparationTarget | undefined {
  try {
    const x: unknown = JSON.parse((storage ?? window.sessionStorage).getItem(key(namespace)) ?? 'null');
    if (!x || typeof x !== 'object' || !('career' in x) || !('seq' in x) || !('frontier' in x) ||
        !('rival' in x) || !('champion' in x) || typeof x.career !== 'number' || typeof x.seq !== 'number' ||
        typeof x.frontier !== 'number' || typeof x.rival !== 'string' || typeof x.champion !== 'boolean') return;
    const plan = 'plan' in x ? DELTA_PLANS.find(plan => plan === x.plan) : undefined;
    return { career: x.career, seq: x.seq, frontier: x.frontier, rival: x.rival, champion: x.champion, ...(plan ? { plan } : {}) };
  } catch { return; }
}

export function writePreparationTarget(namespace: string, target?: PreparationTarget, storage?: Pick<Storage, 'setItem' | 'removeItem'>) {
  try {
    const store = storage ?? window.sessionStorage;
    if (target) store.setItem(key(namespace), JSON.stringify(target));
    else store.removeItem(key(namespace));
  } catch { /* Keep navigation usable when tab storage is unavailable. */ }
}

export function preparationChoice(state: DeltaState, target?: PreparationTarget): MatchChoice | undefined {
  if (!target || state.draft || target.career !== state.athlete.createdAtMs ||
      target.seq !== state.matchSeq || target.frontier !== state.cleared) return;
  if (!rematchSelection(state, target, true)) return;
  const choice: MatchChoice = target.champion ? { kind: 'title' } : { kind: 'ordinary', name: target.rival };
  const intent = matchIntent(state, choice);
  return intent?.live && intent.rivalName === target.rival ? choice : undefined;
}
