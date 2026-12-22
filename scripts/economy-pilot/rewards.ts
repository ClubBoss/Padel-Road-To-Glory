/**
 * Isolated TEST-only counterfactual. No reducer, save, UI, reward table or
 * runtime route imports this module. Inputs are checkpoints from the existing
 * authoritative career replay. All PP figures are whole PP (archive ppHalf
 * uses twice this number); the proposed currency is NOT credited here.
 */
import type { DeltaState } from '../../src/experimental/w19/deltaEngine';
import { DELTA_ARENA_EVENTS, DELTA_TOUR_FORMATS } from '../../src/experimental/w19/deltaEngine';
import { FRONTIERS } from '../../src/experimental/w181/idleBattlerEngine';
import { ELITE_CASE_CAP } from '../../src/experimental/v10d/career';
import { LONG_ATHLETE_THRESHOLDS } from '../../src/lib/legacies/progression';

export const SPONSOR_PILOT_LABEL = 'distinct-post-crown-achievements';
export const ELITE_PILOT_LABEL = 'balanced-elite-milestones-after-case-cap';
export const LATE_PILOT_LABEL = 'qualified-late-athlete-collection-milestones';
export const SPONSOR_STEP_CENTS_H = 1200;
export const PP_PER_MILESTONE = 24;
export const ELITE_PILOT_MILESTONES = [
  { total: 12, both: 2 }, { total: 16, both: 3 },
  { total: 20, both: 4 }, { total: 24, both: 5 },
] as const;
// A late player must actually play qualification-grade sets and earn diverse
// post-Crown milestones; raw XP from weak repeated opponents isn't enough.
export const LATE_PILOT_MILESTONES = [
  { level: 55, eligible: 60, distinct: 3 },
  { level: 65, eligible: 80, distinct: 4 },
  { level: 75, eligible: 100, distinct: 5 },
  { level: 85, eligible: 120, distinct: 6 },
  { level: 95, eligible: 140, distinct: 7 },
] as const;

const crowned = (s: DeltaState) => s.cleared === FRONTIERS.length;
const n = (v: number | undefined) => Number.isSafeInteger(v) && v! >= 0 ? v! : 0;
const medals = (s: DeltaState) => DELTA_ARENA_EVENTS.filter(e => s.arenaMedals?.includes(e)).length;
const masters = (s: DeltaState) => DELTA_ARENA_EVENTS.filter(e => s.arenaMedals?.includes(e) && s.arenaMastery?.includes(e)).length;
export function pilotDistinctAchievements(s: DeltaState): number {
  if (!crowned(s)) return 0;
  const regular = DELTA_TOUR_FORMATS.filter(f => n(s.tour?.completed[f]) > 0).length;
  const elite = DELTA_TOUR_FORMATS.filter(f => n(s.tour?.eliteCompleted?.[f]) > 0).length;
  return medals(s) + masters(s) + regular + elite;
}

/** Permanent sponsor uplift per distinct event/mastery/first tour format.
 * Repeat titles, tour wins, matches, time or duplicate IDs add nothing. */
export function pilotSponsorBonusCentsH(s: DeltaState): number {
  return SPONSOR_STEP_CENTS_H * pilotDistinctAchievements(s);
}

/** Count original real awarded elite-case entitlements, not PP purchases or
 * newer counterfactual cases. This explicitly excludes renewal/single trials. */
export function pilotOriginalEliteCases(s: DeltaState) {
  const keys = s.archive
    ? s.archive.cases.flatMap(c => c.kind === 'earned' ? [c.milestone] : [])
    : s.equipment?.cases.map(c => c.id) ?? [];
  return new Set(keys.filter(k => /^milestone:elite:(styles|mastery):[1-9]\d*$/.test(k))).size;
}

/** Four finite collection rewards beyond the original nine cases. Both elite
 * formats must be represented increasingly, never a repeat of one operation. */
export function pilotEliteEntitledPP(s: DeltaState): number {
  if (!crowned(s) || pilotOriginalEliteCases(s) !== ELITE_CASE_CAP) return 0;
  const styles = n(s.tour?.eliteCompleted?.styles), mastery = n(s.tour?.eliteCompleted?.mastery);
  return PP_PER_MILESTONE * ELITE_PILOT_MILESTONES.filter(m =>
    styles + mastery >= m.total && Math.min(styles, mastery) >= m.both).length;
}

/** At L55/65/75/85/95, collection PP rather than more permanent power or SP.
 * Only existing sport-stable eligible sets count; no XP curve or levels
 * changed. The extra 120 PP cap is 2.5 tier-four sport cases at present price. */
export function pilotLateEntitledPP(s: DeltaState, xp: number, qualifiedXp?: number): number {
  if (!crowned(s) || s.archive?.mode !== 'sport-stable' || !Number.isSafeInteger(xp) || xp < 0) return 0;
  const eligible = n(s.archive?.eligibleSets), achievements = pilotDistinctAchievements(s);
  // Exact shadow trace can separately sum 10/12 existing XP only for eligible
  // settlements. If unavailable, the 10 XP per eligible set lower bound is
  // conservative; never infer qualified progression from weak-repeat XP.
  const credited = qualifiedXp === undefined ? Math.min(xp, 10 * eligible) : qualifiedXp;
  if (!Number.isSafeInteger(credited) || credited < 0 || credited > xp ||
      credited > 12 * eligible) return 0;
  return PP_PER_MILESTONE * LATE_PILOT_MILESTONES.filter(m =>
    credited >= LONG_ATHLETE_THRESHOLDS[m.level - 1]! && eligible >= m.eligible && achievements >= m.distinct).length;
}

/** On a shadow trace, measure increments only across the next settled set of
 * this career. Duplicate/reload/no-op transitions return zero. For runtime
 * adoption a new versioned entitlement ledger and replay audit are needed. */
const nextSettlement = (before: DeltaState, after: DeltaState) =>
  before.athlete.createdAtMs === after.athlete.createdAtMs &&
  after.matchSeq === before.matchSeq + 1 && !after.draft;

export function pilotEliteRewardPP(before: DeltaState, after: DeltaState): number {
  if (!nextSettlement(before, after)) return 0;
  const active = before.tour?.active;
  if (!active?.elite || after.tour?.active ||
      n(after.tour?.eliteCompleted?.[active.format]) !== n(before.tour?.eliteCompleted?.[active.format]) + 1) return 0;
  return Math.max(0, pilotEliteEntitledPP(after) - pilotEliteEntitledPP(before));
}

export function pilotLateMilestonePP(before: DeltaState, after: DeltaState, fromXp: number, toXp: number, fromQualifiedXp?: number, toQualifiedXp?: number): number {
  if (!nextSettlement(before, after) || !Number.isSafeInteger(fromXp) || !Number.isSafeInteger(toXp) ||
      fromXp < 0 || toXp < fromXp) return 0;
  // An ineligible repeat cannot itself push a qualifying threshold award,
  // even if raw athlete XP increases enough to reach the next display level.
  if (n(after.archive?.eligibleSets) <= n(before.archive?.eligibleSets)) return 0;
  return Math.max(0, pilotLateEntitledPP(after, toXp, toQualifiedXp) - pilotLateEntitledPP(before, fromXp, fromQualifiedXp));
}
