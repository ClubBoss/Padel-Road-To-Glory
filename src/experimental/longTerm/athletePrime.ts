import { LONG_ATHLETE_THRESHOLDS, athleteLevel, hasLongAthlete, type RpgState } from '../../lib/legacies/progression';
import { DEVELOPMENT_CAP } from '../v10c/development';
import type { PrimaryAxes } from '../../core/types';

/**
 * Long-Term RPG TEST, Mission 1: a soft ceiling instead of a hard stop.
 *
 * Prime levels continue the one athlete XP curve past Lv 100: every next level needs a little more XP than the last
 * (3% more per level), so there is always a next level and it always takes longer. Prime levels mint no development
 * point, Cash, PP or item. Their only sporting meaning is a bounded "prime form" projection that follows the athlete's
 * own specialization and has diminishing returns, plus the same for Home training effort beyond the attribute cap.
 * Exact curves are experimental TEST numbers.
 */
export const PRIME_GROWTH = 1.03;
/** Most prime form a single attribute can ever approach, in attribute points (base attributes cap at 30). */
export const PRIME_FORM_CAP = 2;
/** Prime levels of fully specialized investment that reach half the cap. */
export const PRIME_HALF_LEVELS = 30;
/** Post-cap Home training: most it can approach, and the effort that reaches half of it. */
export const PRIME_TRAINING_CAP = 1;
export const PRIME_TRAINING_HALF_EFFORT = 3000;
export const PRIME_AXES = ['power', 'agility', 'control'] as const;
export type PrimeAxis = typeof PRIME_AXES[number];

const last = LONG_ATHLETE_THRESHOLDS.length;
const lastStep = LONG_ATHLETE_THRESHOLDS[last - 1]! - LONG_ATHLETE_THRESHOLDS[last - 2]!;
/** XP needed for prime level k (k >= 1), on the same XP total as every earlier level. */
export function primeThreshold(k: number): number {
  let xp = LONG_ATHLETE_THRESHOLDS[last - 1]!, step = lastStep;
  for (let i = 1; i <= k; i++) { step = Math.ceil(step * PRIME_GROWTH); xp += step; }
  return xp;
}
/** Prime levels reached: 0 until Lv 100. Requires the long athlete curve. */
export function primeLevel(rpg: RpgState | undefined): number {
  if (!rpg || rpg.skillWebV1 || !hasLongAthlete(rpg) || athleteLevel(rpg) < last) return 0;
  let k = 0, xp = LONG_ATHLETE_THRESHOLDS[last - 1]!, step = lastStep;
  for (;;) { step = Math.ceil(step * PRIME_GROWTH); if (rpg.xp < xp + step) return k; xp += step; k++; }
}
export function nextPrime(rpg: RpgState): { level: number; xp: number; need: number; into: number } {
  const level = primeLevel(rpg) + 1, from = primeThreshold(level - 1), xp = primeThreshold(level);
  return { level, xp, need: xp - from, into: Math.max(0, rpg.xp - from) };
}
/** Specialization weights from the athlete's own skill points: one share each, plus one per point invested. */
export function primeWeights(rpg: RpgState): Record<PrimeAxis, number> {
  const raw = PRIME_AXES.map(a => 1 + Math.max(0, rpg.ranks[a] ?? 0));
  const sum = raw.reduce((n, v) => n + v, 0);
  return Object.fromEntries(PRIME_AXES.map((a, i) => [a, raw[i]! / sum])) as Record<PrimeAxis, number>;
}
const approach = (cap: number, x: number, half: number) => cap * (1 - 0.5 ** (x / half));
const round3 = (v: number) => Math.round(v * 1000) / 1000;

export type PrimeProjection = Readonly<{
  level: number;
  /** Prime form per attribute: bounded, diminishing. */
  form: Record<PrimeAxis, number>;
  /** Post-cap Home training per attribute: only once that attribute is at the cap. */
  training: Record<PrimeAxis, number>;
  total: Record<PrimeAxis, number>;
  /** What the next prime level would add to the leading attribute. */
  nextGain: number;
  lead: PrimeAxis;
}>;

/** Read-only projection; nothing here is applied to a match. Sporting adoption is SigmaDot's contract. */
export function primeProjection(rpg: RpgState, baseAxes: PrimaryAxes, bonusEffort?: Partial<Record<PrimeAxis, number>>): PrimeProjection {
  const level = primeLevel(rpg), w = primeWeights(rpg);
  const scaled = (a: PrimeAxis, k: number) => approach(PRIME_FORM_CAP, k * w[a] * PRIME_AXES.length, PRIME_HALF_LEVELS);
  const form = Object.fromEntries(PRIME_AXES.map(a => [a, round3(scaled(a, level))])) as Record<PrimeAxis, number>;
  const training = Object.fromEntries(PRIME_AXES.map(a => [a, baseAxes[a] >= DEVELOPMENT_CAP
    ? round3(approach(PRIME_TRAINING_CAP, Math.max(0, bonusEffort?.[a] ?? 0), PRIME_TRAINING_HALF_EFFORT)) : 0])) as Record<PrimeAxis, number>;
  const total = Object.fromEntries(PRIME_AXES.map(a => [a, round3(form[a] + training[a])])) as Record<PrimeAxis, number>;
  const lead = [...PRIME_AXES].sort((a, b) => w[b] - w[a])[0]!;
  return { level, form, training, total, lead, nextGain: round3(scaled(lead, level + 1) - scaled(lead, level)) };
}
