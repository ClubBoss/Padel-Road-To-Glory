import { primeLevel } from './athletePrime';
import type { RpgState } from '../../lib/legacies/progression';
/** TEST: XP-derived recovery of the same Unified reserve between attempts, not a rank. Integer per-mille
 * keeps the frozen projection bounded and exactly reproducible. No effect before Prime or without investment. */
export function primeRecoveryPermille(rpg:RpgState):number {
  const specialization=Math.min(1,Math.max(0,rpg.ranks.endurance/4));
  return 1000+Math.round(250*specialization*(1-0.5**(primeLevel(rpg)/30)));
}
export const validPrimeRecovery=(value:unknown):value is number=>
  typeof value==='number'&&Number.isSafeInteger(value)&&value>=1000&&value<=1250;
