import { effortRank, type RpgState } from '../../lib/legacies/progression';
import type { PrimaryAxisId } from '../../core/types';
import { advanceDevelopment, AXES, type EffortCurve, type Program } from '../v10c/development';
import type { DeltaState } from '../w19/deltaEngine';

export type DrillReceipt = { axis: PrimaryAxisId | 'endurance'; gain: number; effort: number };

/** Never infer +1 from a disappearing timer (it might be a user cancellation).
 * Use the actual development projection to identify the committed change.
 * Deliberately omit a toast when two axes finish together; totals stay authoritative.
 */
export function completedDrill(before: DeltaState, after: DeltaState, curve?: EffortCurve): DrillReceipt | undefined {
  const prev = before.development, now = after.development;
  if (!prev || !now || before.matchSeq !== after.matchSeq || before.draft || after.draft) return;
  const ended = [!now.coach && prev.coach, !now.home && prev.home]
    .filter((p): p is Program => Boolean(p && !p.paused));
  const axis = ended[0]?.axis;
  if (!axis || ended.some(p => p.axis !== axis)) return;
  const projected = advanceDevelopment(before, ended.reduce((n,p) => n+p.remainingMs,0), false, curve);
  if (AXES.some(a => after.athlete.axes[a] !== projected.athlete.axes[a] ||
      now.effort[a] !== projected.development?.effort[a])) return;
  const gain = after.athlete.axes[axis] - before.athlete.axes[axis];
  if (!gain && now.effort[axis] === prev.effort[axis]) return;
  const bonus = curve ? ended.reduce((n,p) => n+Math.max(0, Math.floor(curve.bonus(p, p === prev.home ? 'home' : 'coach'))),0) : 0;
  return { axis, gain, effort: ended.reduce((n,p) => n+p.effort,0) + bonus };
}

export type EarthDrillState = { rpg: RpgState; sessionId?: string };

/** Only the committed, previously active Earth claim can produce a receipt.
 * With no prior active session (e.g. initial load), show the saved totals only.
 */
export function completedEarthDrill(before: DeltaState, after: DeltaState, previous?: EarthDrillState, current?: EarthDrillState): DrillReceipt | undefined {
  const id = previous?.sessionId;
  if (!id || !previous || !current || current.sessionId || before.draft || after.draft ||
      before.athlete.createdAtMs !== after.athlete.createdAtMs || before.matchSeq !== after.matchSeq) return;
  const prior = previous.rpg, now = current.rpg;
  if (prior.claimedTraining.includes(id) || now.claimedTraining.length !== prior.claimedTraining.length + 1 ||
      now.claimedTraining.at(-1) !== id || prior.claimedTraining.some((claim, i) => now.claimedTraining[i] !== claim)) return;
  const effort = now.effort.endurance - prior.effort.endurance;
  if (!Number.isSafeInteger(effort) || effort <= 0) return;
  return { axis: 'endurance', effort, gain: effortRank(now, 'endurance') - effortRank(prior, 'endurance') };
}
