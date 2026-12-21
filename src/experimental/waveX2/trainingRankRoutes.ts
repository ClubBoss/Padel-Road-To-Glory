import type { PrimaryAxisId } from '../../core/types';
import { effortProgress, startCoach, startHomeProgram, type EffortCurve, type Program } from '../v10c/development';
import type { DeltaState } from '../w19/deltaEngine';

export type TrainingRankRoute = { short: number; focus: number; coach: 0 | 1; ms: number };

const credit = (program: Program, kind: 'home' | 'coach', curve: EffortCurve) =>
  program.effort + Math.max(0, Math.floor(curve.bonus(program, kind)));

/** Read-only plan to the first base-rank threshold. Do not predict a second rank,
 * earnings, auto-starts, future coach recharges, or a sporting outcome. */
export function trainingRankRoutes(state: DeltaState, axis: PrimaryAxisId, curve: EffortCurve, coachAllowed: boolean) {
  const next = effortProgress(state, axis, curve);
  const gap = next.goal - next.effort;
  if (!Number.isSafeInteger(gap) || gap <= 0 || state.trialPartner || state.tour?.active) return;
  const homeShort = startHomeProgram(state, axis);
  const homeFocus = startHomeProgram(state, axis, true);
  if (homeShort === state || homeFocus === state) return;
  const short = homeShort.development!.home!, focus = homeFocus.development!.home!;
  const shortCredit = credit(short, 'home', curve), focusCredit = credit(focus, 'home', curve);
  if (![shortCredit, focusCredit].every(n => Number.isSafeInteger(n) && n > 0)) return;
  // Cap the search and omit the plan on an unsupported future progression scale.
  if (Math.ceil(gap / focusCredit) > 64) return;
  const fastest = (remaining: number, coach: 0 | 1, coachMs: number): TrainingRankRoute => {
    const candidate = (count: number): TrainingRankRoute => {
      const simple = Math.max(0, Math.ceil((remaining - count * focusCredit) / shortCredit));
      return { short: simple, focus: count, coach, ms: simple * short.durationMs + count * focus.durationMs + coachMs };
    };
    let best = candidate(0);
    for (let count = 1; count <= Math.ceil(remaining / focusCredit); count += 1) {
      const route = candidate(count);
      if (route.ms < best.ms || (route.ms === best.ms && route.short + route.focus < best.short + best.focus))
        best = route;
    }
    return best;
  };
  const home = fastest(gap, 0, 0);
  const coached = coachAllowed ? startCoach(state, axis) : state;
  const quote = coached !== state ? coached.development?.coach : undefined;
  const candidate = quote ? fastest(gap - credit(quote,'coach',curve), 1, quote.durationMs) : undefined;
  return {
    nextBaseRank: state.athlete.axes[axis] + 1, home,
    ...(candidate && candidate.ms < home.ms ? { oneVisit: candidate } : {}),
  };
}
