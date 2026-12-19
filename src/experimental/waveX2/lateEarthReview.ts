import { permanentRank, type RpgState } from '../../lib/legacies/progression';
import { advanceStamina } from '../livePractice/unifiedStamina';
import { sameOrdinaryLivePreparation, type PreparationTarget } from './rematchPreparation';

type EarthMark = Readonly<{
  version: 1;
  target: PreparationTarget;
  session: string;
  beforeEffort: number;
  beforeRank: number;
  beforeAllocated: number;
  beforeClaims: number;
}>;
export const lateEarthMark = (target: PreparationTarget, session: string, rpg: RpgState): EarthMark => ({
  version: 1, target, session,
  beforeEffort: rpg.effort.endurance, beforeRank: permanentRank(rpg, 'endurance'),
  beforeAllocated: rpg.ranks.endurance, beforeClaims: rpg.claimedTraining.length,
});
const key = (namespace: string) => namespace + ':late-earth-review-v1';
const nonnegative = (n: unknown): n is number => typeof n === 'number' && Number.isSafeInteger(n) && n >= 0;
export function readLateEarth(namespace?: string, store?: Pick<Storage,'getItem'>): EarthMark | undefined {
  if (!namespace) return;
  try {
    const x = JSON.parse((store ?? window.sessionStorage).getItem(key(namespace)) ?? 'null') as EarthMark | null;
    if (x?.version === 1 && typeof x.session === 'string' && x.session.length > 0 && x.session.length < 256 &&
        nonnegative(x.beforeAllocated) && nonnegative(x.beforeClaims) && nonnegative(x.beforeEffort) && nonnegative(x.beforeRank) &&
        x.target && nonnegative(x.target.career) && nonnegative(x.target.seq) && nonnegative(x.target.frontier) &&
        typeof x.target.rival === 'string' && x.target.development === 'live' && x.target.champion === false) return x;
  } catch { /* A presentation hint is not needed to open the career. */ }
}
export function rememberLateEarth(namespace: string, mark: EarthMark, store?: Pick<Storage,'setItem'>) {
  try { (store ?? window.sessionStorage).setItem(key(namespace), JSON.stringify(mark)); }
  catch { /* No save or sporting write depends on this presentation hint. */ }
}

/** A cancelled timer, a different set or a later allocation is not a training receipt. */
export function lateEarthEffect(mark: EarthMark | undefined, current: PreparationTarget | undefined, rpg: RpgState, session?: string) {
  if (!mark || !sameOrdinaryLivePreparation(mark.target, current)) return;
  if (session === mark.session) return {kind:'active'} as const;
  if (session || rpg.ranks.endurance !== mark.beforeAllocated || rpg.claimedTraining.length !== mark.beforeClaims + 1 ||
      rpg.claimedTraining[mark.beforeClaims] !== mark.session ||
      !Number.isSafeInteger(rpg.effort.endurance) || rpg.effort.endurance <= mark.beforeEffort) return;
  const rank = permanentRank(rpg,'endurance');
  if (rank < mark.beforeRank) return;
  return {kind:'completed', effort:rpg.effort.endurance - mark.beforeEffort, before:mark.beforeRank, rank,
    // Reflect the exact current Stamina cost rule, not a prediction of match outcome.
    lowerCost:advanceStamina(1,rank,1)>advanceStamina(1,mark.beforeRank,1)} as const;
}
