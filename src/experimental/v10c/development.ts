import type { PrimaryAxisId, PrimaryAxes } from '../../core/types';
import type { DeltaState } from '../w19/deltaEngine';
import { peakDrillsAllowed } from '../economyPilot/profileMarker';

export const AXES = ['power', 'agility', 'control'] as const;
export const HOME_MS = 60_000;
export const FOCUSED_HOME_MS = 5 * 60_000;
export const EXTENDED_HOME_MS = 30 * 60_000;
export const COACH_MS = 30_000;
export const COACH_CAP = 2;
export const COACH_RECHARGE_MS = 3_600_000;
export const HOME_EQUIPMENT_COST = 2000;
export type Program = { axis: PrimaryAxisId; remainingMs: number; durationMs: number; effort: number; paused: boolean; drillId?: string };
export const validDrillId = (id: unknown): id is string => typeof id === 'string' &&
  /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}:[01]$/.test(id);
export type Development = {
  version: 1;
  effort: PrimaryAxes;
  equipment: PrimaryAxisId[];
  home: Program | null;
  coach: Program | null;
  /** Latest full tagged Short Home drill only; optional, ignored by legacy readers. */
  homeCompletion?: { id: string; axis: PrimaryAxisId; career: number; seq: number };
  appointments: number;
  rechargeMs: number;
  /** V0.2 (flag-gated): exact effort at the current level when a curve is active. Old code ignores it;
   * `effort` above always holds the legacy-unit projection, so every older build still validates the save. */
  exact?: Partial<Record<PrimaryAxisId, ExactEffort>>;
};
/** Exact effort toward the next level, tied to the level it was measured at. */
export type ExactEffort = { level: number; effort: number };
/** Optional progression policy (V0.2 incremental flag). Without it every rule below is the legacy one. */
export interface EffortCurve {
  /** Effort to go from `level` to `level + 1`; null at the cap. Must equal 10 + 5L up to the curve start. */
  requirement(level: number): number | null;
  /** Extra effort a finished program earns, credited in the same step as its base effort. */
  bonus(p: Program, kind: 'home' | 'coach'): number;
}
export const DEVELOPMENT_CAP = 30;

export function initializeDevelopment(s: DeltaState): DeltaState {
  return s.development ? s : { ...s, development: {
    version: 1, effort: { power: 0, agility: 0, control: 0 }, equipment: [],
    home: null, coach: null, appointments: COACH_CAP, rechargeMs: 0,
  } };
}
export function effortGoal(s: DeltaState, axis: PrimaryAxisId) {
  return 10 + 5 * s.athlete.axes[axis];
}
export function homeEffort(s: DeltaState, axis: PrimaryAxisId) {
  return s.development?.equipment.includes(axis) ? 18 : 12;
}
/** Effort a Home drill will credit at completion, including the curve's trainer bonus (preview = credit). */
export function homeCredit(s: DeltaState, axis: PrimaryAxisId, extended = false, curve?: EffortCurve) {
  const base = homeEffort(s, axis) * (extended ? 5 : 1);
  if (!curve) return base;
  return base + Math.max(0, Math.floor(curve.bonus({ axis, remainingMs: 0, durationMs: 0, effort: base, paused: false }, 'home')));
}
export function startHomeProgram(s: DeltaState, axis: PrimaryAxisId, extended = false, drillId?: string): DeltaState {
  const d = s.development;
  // 3.0 TEST only: a capped axis still trains; the drill completes at the cap (no rank) and feeds Peak Mastery.
  // Living Home TEST has one long training of its own instead of fixed drills and visits.
  if (!d || s.livingV1 || d.home || d.coach || s.training || s.draft || !AXES.includes(axis) || (s.athlete.axes[axis] >= 30 && !peakDrillsAllowed(s.archive))) return s;
  const receipt = d.homeCompletion;
  if (drillId !== undefined && (extended || !validDrillId(drillId) ||
      (receipt?.id === drillId && receipt.career === s.athlete.createdAtMs && receipt.seq === s.matchSeq))) return s;
  const durationMs = extended ? (s.world?.functional?FOCUSED_HOME_MS:EXTENDED_HOME_MS) : HOME_MS;
  return { ...s, development: { ...d, home: { axis, remainingMs: durationMs, durationMs, effort: homeEffort(s, axis) * (extended ? 5 : 1), paused: false, ...(drillId === undefined ? {} : { drillId }) } } };
}
export function toggleHomeProgram(s: DeltaState): DeltaState {
  const d = s.development;
  if (!d?.home || d.coach || s.draft) return s;
  return { ...s, development: { ...d, home: { ...d.home, paused: !d.home.paused } } };
}
export function cancelHomeProgram(s: DeltaState): DeltaState {
  const d = s.development;
  return d?.home && !d.coach && !(s.world?.functional && s.draft) ? { ...s, development: { ...d, home: null } } : s;
}
export function startCoach(s: DeltaState, axis: PrimaryAxisId): DeltaState {
  const d = s.development;
  if (!d || s.livingV1 || d.coach || !d.appointments || s.training || s.draft || !AXES.includes(axis) || s.athlete.axes[axis] >= 30) return s;
  return { ...s, development: { ...d, appointments: d.appointments - 1,
    coach: { axis, remainingMs: COACH_MS, durationMs: COACH_MS, effort: 24, paused: false } } };
}
function legacyCredit(s: DeltaState, axis: PrimaryAxisId, amount: number): DeltaState {
  const d = s.development!;
  let level = s.athlete.axes[axis];
  let effort = d.effort[axis] + amount;
  while (level < 30 && effort >= 10 + 5 * level) {
    effort -= 10 + 5 * level;
    level++;
  }
  return { ...s, athlete: { ...s.athlete, axes: { ...s.athlete.axes, [axis]: level } },
    development: { ...d, effort: { ...d.effort, [axis]: level === 30 ? 0 : effort } } };
}
/** Exact effort toward the next level under `curve`. A missing or stale exact record (for example after a
 * rollback build advanced the legacy projection) is re-derived from the projection, never below it. */
export function exactEffort(s: DeltaState, axis: PrimaryAxisId, curve: EffortCurve): number {
  const d = s.development;
  const level = s.athlete.axes[axis];
  const req = curve.requirement(level);
  if (!d || req === null || level >= DEVELOPMENT_CAP) return 0;
  const goal = 10 + 5 * level, legacy = d.effort[axis];
  const x = d.exact?.[axis];
  if (x && x.level === level && Number.isSafeInteger(x.effort) && x.effort >= 0 && x.effort < req &&
      Math.floor(x.effort * goal / req) === legacy) return x.effort;
  return Math.min(req - 1, Math.ceil(legacy * req / goal));
}
/** Progress shown to the player: exact effort and requirement under the curve, legacy units otherwise. */
export function effortProgress(s: DeltaState, axis: PrimaryAxisId, curve?: EffortCurve): { effort: number; goal: number } {
  if (!curve) return { effort: s.development?.effort[axis] ?? 0, goal: effortGoal(s, axis) };
  const req = curve.requirement(s.athlete.axes[axis]);
  return req === null ? { effort: 0, goal: 0 } : { effort: exactEffort(s, axis, curve), goal: req };
}
/**
 * The one effort-credit path. Base and bonus arrive together as `amount`; levels carry the remainder.
 * Under a curve the stored legacy `effort` is the projection floor(exact x (10 + 5L) / requirement),
 * which is always below the legacy goal, and the exact value is kept beside it.
 */
export function creditEffort(s: DeltaState, axis: PrimaryAxisId, amount: number, curve?: EffortCurve): DeltaState {
  const d = s.development;
  if (!d || !Number.isSafeInteger(amount) || amount < 0) return s;
  if (!curve) return legacyCredit(s, axis, amount);
  let level = s.athlete.axes[axis];
  let effort = exactEffort(s, axis, curve) + amount;
  for (let req = curve.requirement(level); level < DEVELOPMENT_CAP && req !== null && effort >= req; req = curve.requirement(level)) {
    effort -= req;
    level++;
  }
  const req = curve.requirement(level);
  const capped = level >= DEVELOPMENT_CAP || req === null;
  const projection = capped ? 0 : Math.floor(effort * (10 + 5 * level) / req);
  return { ...s, athlete: { ...s.athlete, axes: { ...s.athlete.axes, [axis]: level } },
    development: { ...d, effort: { ...d.effort, [axis]: projection }, exact: { ...d.exact, [axis]: { level, effort: capped ? 0 : effort } } } };
}
function credit(s: DeltaState, p: Program, kind: 'home' | 'coach', curve?: EffortCurve): DeltaState {
  return creditEffort(s, p.axis, p.effort + (curve ? Math.max(0, Math.floor(curve.bonus(p, kind))) : 0), curve);
}
export function advanceDevelopment(s: DeltaState, elapsed: number, duringMatch: boolean, curve?: EffortCurve): DeltaState {
  const d = s.development;
  if (!d || elapsed <= 0) return s;
  const raw = d.rechargeMs + elapsed;
  const appointments = Math.min(COACH_CAP, d.appointments + Math.floor(raw / COACH_RECHARGE_MS));
  let next: DeltaState = { ...s, development: { ...d, appointments, rechargeMs: appointments === COACH_CAP ? 0 : raw % COACH_RECHARGE_MS } };
  if (duringMatch || s.training) return next;
  // Only one physical activity consumes a millisecond. A coach automatically
  // suspends Home, then any leftover time resumes the prior unpaused program.
  for (const kind of ['coach', 'home'] as const) {
    const p = next.development![kind];
    if (!p || p.paused || elapsed <= 0) continue;
    const used = Math.min(p.remainingMs, elapsed);
    elapsed -= used;
    next = { ...next, development: { ...next.development!, [kind]: used === p.remainingMs ? null : { ...p, remainingMs: p.remainingMs - used } } };
    if (used === p.remainingMs) {
      next = credit(next, p, kind, curve);
      if (validDrillId(p.drillId) || next.development!.homeCompletion) {
        const { homeCompletion: _old, ...development } = next.development!;
        next = { ...next, development: { ...development,
          ...(kind === 'home' && p.durationMs === HOME_MS && validDrillId(p.drillId) ? { homeCompletion: { id: p.drillId, axis: p.axis, career: next.athlete.createdAtMs, seq: next.matchSeq } } : {}) } };
      }
    }
  }
  return next;
}
export function validDevelopment(s: DeltaState): boolean {
  const d = s.development;
  if (d === undefined) return true;
  const int = (v: number, min: number, max: number) => Number.isSafeInteger(v) && v >= min && v <= max;
  if (!d || d.version !== 1 || !d.effort || !AXES.every(a => int(d.effort[a], 0, s.athlete.axes[a] === 30 ? 0 : effortGoal(s,a)-1))
      || !Array.isArray(d.equipment) || new Set(d.equipment).size !== d.equipment.length || !d.equipment.every(a => AXES.includes(a))
      || !int(d.appointments,0,COACH_CAP) || !int(d.rechargeMs,0,COACH_RECHARGE_MS-1)
      || (d.appointments === COACH_CAP && d.rechargeMs !== 0) || (s.training && (d.home || d.coach))) return false;
  const valid = (p: Program | null, coach: boolean) => p === null || Boolean(p && AXES.includes(p.axis) &&
    int(p.remainingMs,1,p.durationMs) && (coach ? p.durationMs === COACH_MS && p.effort === 24 && p.paused === false : (p.durationMs === HOME_MS ? [12,18].includes(p.effort) : (p.durationMs === EXTENDED_HOME_MS || (s.world?.functional && p.durationMs===FOCUSED_HOME_MS)) && [60,90].includes(p.effort)) && typeof p.paused === 'boolean'));
  const exact = d.exact === undefined || (Boolean(d.exact) && typeof d.exact === 'object' &&
    Object.entries(d.exact).every(([a, x]) => AXES.includes(a as PrimaryAxisId) && Boolean(x) && int(x!.level,0,30) && int(x!.effort,0,Number.MAX_SAFE_INTEGER)));
  return exact && valid(d.home,false) && valid(d.coach,true);
}
