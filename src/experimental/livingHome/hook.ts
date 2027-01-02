import {contentBlocksLivingTraining} from './activity';
import { dailyContext, dailyDay, drillDaily } from '../careerWorld/daily';
import { incCurve, configOf, trackYield, type IncHost, type IncState } from '../incrementalV02/state';
import { advanceLiving, creditSets, drillOf, enduranceEffort, HOME_DRILLS, startLiving, stopLiving, type DrillId, type LivingAxis } from './rules';

/** Commands of the Living Home TEST: start a training, or stop it and keep what it gave. */
export type LivingOp = Readonly<{ op: 'home-train'; drill: DrillId } | { op: 'home-stop' }>;
export const isLivingOp = (o: unknown): o is LivingOp => {
  const x = o as { op?: unknown; drill?: unknown } | null;
  return Boolean(x) && typeof x === 'object' && (x!.op === 'home-stop' || x!.op === 'home-train' && typeof x!.drill === 'string');
};
/** What the home's trainer makes of one effort: x1 at level 1, about x11 at level 200. */
export const trainerTimes = (inc: IncState, axis: LivingAxis): number => Math.max(1000, trackYield(inc, axis)) / 1000;
export const timesOf = (inc: IncState) => (axis: LivingAxis) => trainerTimes(inc, axis);

/** The court reads Endurance from the athlete's record, so its two ranks follow the common scale. */
function withEndurance<H extends IncHost>(h: H): H {
  const level = h.delta.livingV1?.endurance.level, effort = level === undefined ? 0 : enduranceEffort(level);
  return h.rpg && level !== undefined && effort > h.rpg.effort.endurance ? { ...h, rpg: { ...h.rpg, effort: { ...h.rpg.effort, endurance: effort } } } : h;
}
const MINUTE = 60_000, COUNTED = ['power', 'agility', 'control'] as const;
/** Lessons, chapters and daily tasks ask for "a drill": the first full minute of a training is one, for each attribute it works on. */
function countMinute<H extends IncHost>(before: H, after: H): H {
  const from = before.delta.livingV1?.now, to = after.delta.livingV1, world = after.inc?.world;
  if (!from || !world || from.ms >= MINUTE) return after;
  const ms = to?.now ? to.now.ms : to?.last?.ms ?? 0, axes = COUNTED.filter(a => drillOf(from.drill)!.axes.includes(a));
  if (ms < MINUTE) return after;
  const drills = { ...world.drills };
  for (const a of axes) drills[a]++;
  // Skipping rope is a drill for the daily task too, though no attribute counter knows it.
  const daily = drillDaily(world.daily, dailyContext(after.delta, world.rivals), dailyDay(after.delta.clockMs));
  return { ...after, inc: { ...after.inc!, world: { ...world, drills, drilled: COUNTED.filter(a => axes.includes(a) || world.drilled.includes(a)), ...(daily ? { daily } : {}) } } };
}
/** Runs the home after the authority moved the clock. During a match the training waits. */
export function livingAdvanced<H extends IncHost>(before: H, after: H): H {
  const { inc, delta } = after;
  if (!inc || !delta.livingV1 || before.delta.draft || delta.draft) return after;
  const next = advanceLiving(delta, delta.clockMs - before.delta.clockMs, incCurve(configOf(inc), inc), timesOf(inc));
  return next === delta ? after : withEndurance(countMinute(before, { ...after, delta: next }));
}
/** Gives each newly settled set its effort, once: the block remembers the last set it has seen. */
export function livingSettled<H extends IncHost>(before: H, after: H): H {
  const { inc, delta } = after, seen = before.inc?.seen.matchSeq;
  if (!inc || !delta.livingV1 || seen === undefined || inc.seen.matchSeq <= seen) return after;
  return withEndurance({ ...after, delta: creditSets(delta, inc.seen.matchSeq - seen, incCurve(configOf(inc), inc), timesOf(inc)) });
}
export function livingAct<H extends IncHost>(h: H, o: LivingOp): H | null {
  if (!h.inc || o.op === 'home-train' && contentBlocksLivingTraining(h)) return null;
  const delta = o.op === 'home-stop' ? stopLiving(h.delta) : startLiving(h.delta, o.drill, h.inc.tier);
  return delta && { ...h, delta };
}
/** The old one-minute drill, asked for by a lesson or an advice, starts the exercise of the same attribute. */
export const livingDrill = <H extends IncHost>(h: H, axis: LivingAxis): H | null => livingAct(h, { op: 'home-train', drill: HOME_DRILLS.find(d => d.axes.length === 1 && d.axes[0] === axis)!.id });
