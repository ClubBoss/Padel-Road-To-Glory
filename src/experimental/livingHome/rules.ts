import { creditEffort, type EffortCurve } from '../v10c/development';
import type { DeltaState } from '../w19/deltaEngine';

/**
 * Living Home TEST: one long training at home, the same scale for four attributes and a career that asks for all of it.
 * The whole block lives in `delta.livingV1` and exists only in careers that were created with it, so no other career
 * can meet a rule of this file. A number that is already in saved careers needs a new `v`, never an edit in place.
 */
export const LIVING_AXES = ['power', 'agility', 'control', 'endurance'] as const;
export type LivingAxis = typeof LIVING_AXES[number];
/** Full energy is this much training; the athlete is rested again after `REST_MS`. */
export const ENERGY_MS = 2 * 3_600_000, REST_MS = 30_000;
/** Effort of one full energy bar before the trainers multiply it: two of the five-minute drills and a half. */
export const BAR_EFFORT = 150;
/** Effort of one finished set: for the attribute in training, times its trainer; without training, for one attribute in turn and flat. */
export const SET_FOCUS = 40, SET_ALONE = 20;
export const START_ENDURANCE = 5, LIVING_CAP = 30;
/** Endurance on court has two ranks (`rpg.effort` 30 and 90). They open at these levels of the common scale. */
export const ENDURANCE_RANKS = [12, 18] as const;
/** What an attribute must be for the second and the third level of a technique. */
export const TIER_NEEDS = [15, 20] as const;
/** A technique grows with the points spent on it, and no further than the body allows. Ordinary careers pass no levels. */
export function bodyTier<T extends 1 | 2 | 3>(tier: T, axes: readonly LivingAxis[], levelOf: ((axis: LivingAxis) => number) | undefined): T | 1 | 2 {
  if (!levelOf) return tier;
  const weakest = Math.min(...axes.map(levelOf)), most = weakest >= TIER_NEEDS[1] ? 3 : weakest >= TIER_NEEDS[0] ? 2 : 1;
  return tier > most ? most as 1 | 2 : tier;
}

export type DrillId = 'pushups' | 'footwork' | 'wall' | 'rope' | 'ladder' | 'throws' | 'overheads';
export type HomeDrill = Readonly<{ id: DrillId; name: string; axes: readonly LivingAxis[]; /** Home (tier index) that has the room for it. */ home: number }>;
export const HOME_DRILLS: readonly HomeDrill[] = [
  { id: 'pushups', name: 'Push-ups', axes: ['power'], home: 0 },
  { id: 'footwork', name: 'Footwork', axes: ['agility'], home: 0 },
  { id: 'wall', name: 'Wall ball', axes: ['control'], home: 0 },
  { id: 'rope', name: 'Skipping rope', axes: ['endurance'], home: 0 },
  { id: 'ladder', name: 'Ladder and ball', axes: ['agility', 'control'], home: 2 },
  { id: 'throws', name: 'Medicine ball', axes: ['power', 'agility'], home: 4 },
  { id: 'overheads', name: 'Overhead targets', axes: ['power', 'control'], home: 6 },
];
export const drillOf = (id: unknown): HomeDrill | undefined => HOME_DRILLS.find(d => d.id === id);

export type Level = Readonly<{ level: number; effort: number }>;
/** The last training that ended, for one line on Home. `from` and `to` follow the axes of the drill. */
export type TrainingNote = Readonly<{ drill: DrillId; ms: number; from: readonly number[]; to: readonly number[]; end: 'tired' | 'stopped' }>;
export type LivingState = Readonly<{
  v: 1;
  energyMs: number;
  /** Lies down until the energy is full. A training stopped earlier can be started again at once. */
  tired?: true;
  endurance: Level;
  now?: Readonly<{ drill: DrillId; ms: number; /** Millionths of effort not credited yet, one for each attribute of the drill. */ carry: readonly number[]; from: readonly number[] }>;
  last?: TrainingNote;
}>;
export const freshLiving = (): LivingState => ({ v: 1, energyMs: ENERGY_MS, endurance: { level: START_ENDURANCE, effort: 0 } });
/** Levels for `bodyTier`, or nothing in an ordinary career. */
export const bodyOf = (d: DeltaState) => d.livingV1 && ((axis: LivingAxis) => livingLevel(d, axis));
export const livingLevel = (d: DeltaState, axis: LivingAxis): number => axis === 'endurance' ? d.livingV1?.endurance.level ?? 0 : d.athlete.axes[axis];

/** Effort for one attribute on the common curve. */
function credit(d: DeltaState, axis: LivingAxis, amount: number, curve: EffortCurve): DeltaState {
  if (axis !== 'endurance') return creditEffort(d, axis, amount, curve);
  let { level, effort } = d.livingV1!.endurance;
  effort += amount;
  for (let need = curve.requirement(level); level < LIVING_CAP && need !== null && effort >= need; need = curve.requirement(level)) { effort -= need; level++; }
  return { ...d, livingV1: { ...d.livingV1!, endurance: { level, effort: level >= LIVING_CAP ? 0 : effort } } };
}
/** The court keeps its two ranks of Endurance; the common scale only decides when they open. */
export function enduranceEffort(level: number): number {
  const [one, two] = ENDURANCE_RANKS;
  return level >= two ? 90 : level >= one ? 30 + Math.floor(60 * (level - one) / (two - one)) : Math.floor(30 * Math.max(0, level - START_ENDURANCE) / (one - START_ENDURANCE));
}

/** What the trainers of the home make of one effort, by attribute. */
export type Times = (axis: LivingAxis) => number;
/** Effort one minute of this drill gives an attribute, for the screen and the rule alike. */
export const perMinute = (drill: HomeDrill, axis: LivingAxis, times: Times) => drill.axes.includes(axis) ? BAR_EFFORT * 60_000 / ENERGY_MS / drill.axes.length * times(axis) : 0;

const levels = (d: DeltaState, drill: HomeDrill) => drill.axes.map(a => livingLevel(d, a));
function rest(l: LivingState, elapsed: number): LivingState {
  const energyMs = Math.min(ENERGY_MS, l.energyMs + Math.floor(elapsed * ENERGY_MS / REST_MS)), { tired, ...free } = l;
  return { ...free, energyMs, ...(tired && energyMs < ENERGY_MS ? { tired } : {}) };
}
function finish(d: DeltaState, end: TrainingNote['end']): LivingState {
  const { now, ...l } = d.livingV1!;
  return now ? { ...l, last: { drill: now.drill, ms: now.ms, from: now.from, to: levels(d, drillOf(now.drill)!), end } } : d.livingV1!;
}

/** Time at home: a training runs until the energy is gone, then the athlete lies down. Nothing starts again by itself. */
export function advanceLiving(d: DeltaState, elapsed: number, curve: EffortCurve, times: Times): DeltaState {
  const l = d.livingV1;
  if (!l || elapsed <= 0) return d;
  if (!l.now) return l.energyMs >= ENERGY_MS ? d : { ...d, livingV1: rest(l, elapsed) };
  const drill = drillOf(l.now.drill)!, used = Math.min(elapsed, l.energyMs), carry: number[] = [];
  let next = d;
  drill.axes.forEach((axis, i) => {
    const sum = l.now!.carry[i]! + Math.round(used * perMinute(drill, axis, times) * 1e6 / 60_000), whole = Math.floor(sum / 1e6);
    carry.push(sum - whole * 1e6);
    if (whole > 0) next = credit(next, axis, whole, curve);
  });
  const energyMs = l.energyMs - used;
  next = { ...next, livingV1: { ...next.livingV1!, energyMs, now: { ...l.now, ms: l.now.ms + used, carry } } };
  return energyMs > 0 ? next : { ...next, livingV1: rest({ ...finish(next, 'tired'), tired: true }, elapsed - used) };
}

export const drillsAt = (homeTier: number) => HOME_DRILLS.filter(x => x.home <= homeTier);
/** Starts a training, or changes the running one; what is earned stays. Null when the athlete is resting or the drill needs a bigger home. */
export function startLiving(d: DeltaState, id: unknown, homeTier: number): DeltaState | null {
  const drill = drillOf(id), l = d.livingV1;
  if (!l || !drill || d.draft || drill.home > homeTier || l.tired || l.energyMs <= 0 || l.now?.drill === drill.id || levels(d, drill).every(n => n >= LIVING_CAP)) return null;
  return { ...d, livingV1: { ...finish(d, 'stopped'), now: { drill: drill.id, ms: 0, carry: drill.axes.map(() => 0), from: levels(d, drill) } } };
}
export const stopLiving = (d: DeltaState): DeltaState | null => d.livingV1?.now && !d.draft ? { ...d, livingV1: finish(d, 'stopped') } : null;

/** Skipping rope trains no attribute the drill counters know, so a chapter that asks for a minute of training looks here. */
export const ropeMinute = (d: DeltaState) => [d.livingV1?.now, d.livingV1?.last].some(x => x?.drill === 'rope' && x.ms >= 60_000);

/** The attribute the next set works on: what the athlete is training, or one in turn. */
export function setWork(d: DeltaState, times: Times): readonly (readonly [axis: LivingAxis, effort: number])[] {
  const drill = drillOf(d.livingV1?.now?.drill);
  return drill ? drill.axes.map(a => [a, Math.round(SET_FOCUS * times(a) / drill.axes.length)] as const) : [[LIVING_AXES[d.matchSeq % LIVING_AXES.length]!, SET_ALONE]];
}
/** A finished set gives effort on the common curve; its experience no longer buys attributes. */
export function creditSets(d: DeltaState, sets: number, curve: EffortCurve, times: Times): DeltaState {
  let next: DeltaState = d.xp ? { ...d, xp: 0 } : d;
  for (let i = 0; i < sets; i++) for (const [axis, effort] of setWork(next, times)) next = credit(next, axis, effort, curve);
  return next;
}

const int = (n: unknown, lo: number, hi: number) => Number.isSafeInteger(n) && Number(n) >= lo && Number(n) <= hi;
export function validLiving(raw: unknown): raw is LivingState {
  const l = raw as LivingState;
  if (!l || typeof l !== 'object' || l.v !== 1 || !int(l.energyMs, 0, ENERGY_MS) || !l.endurance || !int(l.endurance.level, START_ENDURANCE, LIVING_CAP) || !int(l.endurance.effort, 0, Number.MAX_SAFE_INTEGER)) return false;
  if (l.tired !== undefined && (l.tired !== true || l.now || l.energyMs >= ENERGY_MS)) return false;
  const row = (x: unknown, id: unknown, hi: number) => { const n = drillOf(id)?.axes.length; return Array.isArray(x) && x.length === n && x.every(v => int(v, 0, hi)); };
  if (l.now !== undefined && (!l.now || !drillOf(l.now.drill) || !int(l.now.ms, 0, ENERGY_MS) || l.energyMs < 1 || !row(l.now.carry, l.now.drill, 999_999) || !row(l.now.from, l.now.drill, LIVING_CAP))) return false;
  return l.last === undefined || Boolean(l.last) && Boolean(drillOf(l.last.drill)) && int(l.last.ms, 0, ENERGY_MS) && ['tired', 'stopped'].includes(l.last.end) && row(l.last.from, l.last.drill, LIVING_CAP) && row(l.last.to, l.last.drill, LIVING_CAP);
}
