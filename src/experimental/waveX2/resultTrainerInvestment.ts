import type { PrimaryAxisId } from '../../core/types';
import { trainingBonus } from '../incrementalV02/economy';
import { INC_VERSION_V2, quote, trackYield, type IncState } from '../incrementalV02/state';
import { AXES, DEVELOPMENT_CAP, homeEffort } from '../v10c/development';
import type { DeltaState } from '../w19/deltaEngine';

export type ResultTrainerInvestment = Readonly<{
  track: PrimaryAxisId;
  cost: number;
  remaining: number;
  from: number;
  to: number;
}>;

/** Show one genuinely actionable trainer quote, not a recommendation or
 * causal claim about the last set. Cash includes whatever the player kept. */
export function resultTrainerInvestment(state: DeltaState, inc: IncState, cashCents: number,
  matchCash: number): ResultTrainerInvestment | undefined {
  if (inc.version !== INC_VERSION_V2 || cashCents !== state.athlete.economy.cashCents ||
      !Number.isSafeInteger(matchCash) || matchCash <= 0 || state.draft || state.training || state.tour?.active ||
      !state.development || state.development.home || state.development.coach) return;
  return AXES.flatMap(track => {
    if (state.athlete.axes[track] >= DEVELOPMENT_CAP) return [];
    const next = quote(inc, cashCents, track, 1);
    if (next.count !== 1 || next.cost <= 0) return [];
    const base = homeEffort(state, track);
    const from = base + trainingBonus(base, trackYield(inc, track));
    const to = base + trainingBonus(base, next.afterYield);
    return to > from ? [{track, cost:next.cost, remaining:cashCents - next.cost, from, to}] : [];
  }).sort((a,b) => a.cost - b.cost)[0];
}
