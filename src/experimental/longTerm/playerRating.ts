import { PARTNERS_CATALOG } from '../../content/catalogs/gameCatalog';
import type { RpgState } from '../../lib/legacies/progression';
import { effectiveAxes, type DeltaState } from '../w19/deltaEngine';
import { primeProjection, PRIME_AXES } from './athletePrime';

/** Partner baseline: fixed partner, earned chemistry worth at most this much team strength. */
export const PARTNER_CHEMISTRY_MAX = 4;
export function partnerChemistry(s: DeltaState): { id: string; name: string; chemistry: number } {
  const id = s.athlete.selectedPartnerId, p = PARTNERS_CATALOG[id];
  return { id, name: p?.name ?? id, chemistry: Math.max(0, Math.min(100, s.athlete.partnerChemistry[id] ?? p?.baseChemistry ?? 0)) };
}
/** World-only projected scale: Power + Agility + Control with gear, optional prime projection, and chemistry.
 * Sporting TEST modes use XP-only form; physical TEST uses the same half weight. The base world scale remains separate, never gameplay authority. */
export function teamRating(s: DeltaState, rpg: RpgState | undefined, bonusEffort: Partial<Record<'power' | 'agility' | 'control', number>> | undefined, prime: boolean|2|3): number {
  const axes = effectiveAxes(s);
  const base = PRIME_AXES.reduce((n, a) => n + axes[a], 0);
  const pr = prime && rpg ? primeProjection(rpg, s.athlete.axes, typeof prime==='number'?undefined:bonusEffort) : undefined;
  const extra = pr ? PRIME_AXES.reduce((n, a) => n + pr.total[a]*(prime===3?.5:1), 0) : 0;
  return Math.round((base + extra + partnerChemistry(s).chemistry / 100 * PARTNER_CHEMISTRY_MAX) * 10) / 10;
}
