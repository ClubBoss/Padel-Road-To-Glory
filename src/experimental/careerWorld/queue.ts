import type { EffortCurve } from '../v10c/development';
import { advanceDevelopment, AXES, startHomeProgram } from '../v10c/development';
import { DELTA_CAP_MS, type DeltaState } from '../w19/deltaEngine';
import { FOCUSED_HOME_MS } from '../v10c/development';
import type { DrillChoice, WorldBlock } from './model';
import { dailyContext, dailyDay, drillDaily } from './daily';

/**
 * The home drill queue. A bigger home lets the athlete line up the next drills in advance, so they follow each other
 * while the player is away. Every queued drill is the ordinary free home drill: same length, same effort, same trainer.
 */
export const queueSlots = (homeTier: number) => homeTier >= 6 ? 3 : homeTier >= 4 ? 2 : homeTier >= 2 ? 1 : 0;
/** The home (tier index) where the next place in the queue appears. */
export const nextQueueHome = (homeTier: number) => [2, 4, 6].find(tier => tier > homeTier);

const startQueued = (d: DeltaState, queue: readonly DrillChoice[]): { delta: DeltaState; queue: DrillChoice[] } | undefined => {
  for (let i = 0; i < queue.length; i++) {
    const [axis, long] = queue[i]!, next = startHomeProgram(d, axis, long === 1);
    if (next !== d) return { delta: next, queue: queue.slice(i + 1) };
  }
  return undefined;
};

type Host = { delta: DeltaState; earth?: unknown; inc?: { world?: WorldBlock } };
/**
 * Follows a home drill the authority has just finished: remembers it and runs the queue with the time that was left.
 * `credited` lets the caller record the trainer's bonus for each finished drill exactly as for the first one.
 */
export function followDrills<H extends Host>(before: H, after: H, curveOf: (h: H) => EffortCurve, credited: (before: H, after: H) => H): H {
  const first = before.delta.development?.home;
  if (!first || first.paused || !after.inc?.world || after.delta.development?.home !== null) return after;
  const finish = (h: H, drill: DrillChoice, queue: DrillChoice[]): H => {
    const world = h.inc!.world!, drills = { ...world.drills, [drill[0]]: world.drills[drill[0]] + 1 };
    const daily = drillDaily(world.daily, dailyContext(h.delta, world.rivals), dailyDay(h.delta.clockMs));
    return { ...h, inc: { ...h.inc!, world: { ...world, drills, lastDrill: drill, queue, drilled: AXES.filter(a => a === drill[0] || world.drilled.includes(a)), ...(daily ? { daily } : {}) } } };
  };
  const choice = (p: { axis: DrillChoice[0]; durationMs: number }): DrillChoice => [p.axis, p.durationMs >= FOCUSED_HOME_MS ? 1 : 0];
  // Unified career only records the drill the normal authority just completed. Idle time
  // is not a request to start another, even if a stale backlog was supplied.
  if (after.inc.world.singleDrillOnly || before.inc?.world?.singleDrillOnly) return finish(after, choice(first), []);
  let left = Math.min(DELTA_CAP_MS, after.delta.clockMs - before.delta.clockMs) - (before.delta.development?.coach?.remainingMs ?? 0) - first.remainingMs;
  let cur = finish(after, choice(first), after.inc.world.queue);
  while (cur.inc!.world!.queue.length && !cur.earth && !cur.delta.draft && !cur.delta.training && !cur.delta.development?.coach) {
    const started = startQueued(cur.delta, cur.inc!.world!.queue);
    if (!started) return { ...cur, inc: { ...cur.inc!, world: { ...cur.inc!.world!, queue: [] } } };
    const from = { ...cur, delta: started.delta } as H, program = started.delta.development!.home!;
    if (left <= 0) return { ...from, inc: { ...from.inc!, world: { ...from.inc!.world!, queue: started.queue } } };
    // Coach visits already recharged for the whole absence; only the drill itself is advanced here.
    const { appointments, rechargeMs } = started.delta.development!;
    const run = advanceDevelopment(started.delta, left, false, curveOf(from));
    const moved = { ...from, delta: { ...run, development: { ...run.development!, appointments, rechargeMs } } } as H;
    if (moved.delta.development!.home) return { ...moved, inc: { ...moved.inc!, world: { ...moved.inc!.world!, queue: started.queue } } };
    left -= program.remainingMs;
    cur = finish(credited(from, moved), choice(program), started.queue);
  }
  return cur;
}

/** Sets the whole queue. With no drill running, its first entry starts at once. Null when a slot is not earned. */
export function setQueue(h: Host & { inc: { tier: number; world?: WorldBlock } }, queue: readonly DrillChoice[]): { delta: DeltaState; world: WorldBlock } | null {
  const world = h.inc.world, d = h.delta;
  if (!world || world.singleDrillOnly || !d.development || d.draft || queue.some(([axis]) => !AXES.includes(axis))) return null;
  const copy = queue.map(([axis, long]) => [axis, long] as const);
  if (d.development.home) return copy.length <= queueSlots(h.inc.tier) ? { delta: d, world: { ...world, queue: copy } } : null;
  if (!copy.length || copy.length > queueSlots(h.inc.tier) + 1 || h.earth || d.development.coach || d.training) return null;
  const started = startQueued(d, copy);
  return started ? { delta: started.delta, world: { ...world, queue: started.queue } } : null;
}
