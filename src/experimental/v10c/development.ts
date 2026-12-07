import type { PrimaryAxisId, PrimaryAxes } from '../../core/types';
import type { DeltaState } from '../w19/deltaEngine';

export const AXES = ['power', 'agility', 'control'] as const;
export const HOME_MS = 60_000;
export const FOCUSED_HOME_MS = 5 * 60_000;
export const EXTENDED_HOME_MS = 30 * 60_000;
export const COACH_MS = 30_000;
export const COACH_CAP = 2;
export const COACH_RECHARGE_MS = 3_600_000;
export const HOME_EQUIPMENT_COST = 2000;
export type Program = { axis: PrimaryAxisId; remainingMs: number; durationMs: number; effort: number; paused: boolean };
export type Development = {
  version: 1;
  effort: PrimaryAxes;
  equipment: PrimaryAxisId[];
  home: Program | null;
  coach: Program | null;
  appointments: number;
  rechargeMs: number;
};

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
export function startHomeProgram(s: DeltaState, axis: PrimaryAxisId, extended = false): DeltaState {
  const d = s.development;
  if (!d || d.home || d.coach || s.training || s.draft || !AXES.includes(axis) || s.athlete.axes[axis] >= 30) return s;
  const durationMs = extended ? (s.world?.functional?FOCUSED_HOME_MS:EXTENDED_HOME_MS) : HOME_MS;
  return { ...s, development: { ...d, home: { axis, remainingMs: durationMs, durationMs, effort: homeEffort(s, axis) * (extended ? 5 : 1), paused: false } } };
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
  if (!d || d.coach || !d.appointments || s.training || s.draft || !AXES.includes(axis) || s.athlete.axes[axis] >= 30) return s;
  return { ...s, development: { ...d, appointments: d.appointments - 1,
    coach: { axis, remainingMs: COACH_MS, durationMs: COACH_MS, effort: 24, paused: false } } };
}
function credit(s: DeltaState, p: Program): DeltaState {
  const d = s.development!;
  const axis = p.axis;
  let level = s.athlete.axes[axis];
  let effort = d.effort[axis] + p.effort;
  while (level < 30 && effort >= 10 + 5 * level) {
    effort -= 10 + 5 * level;
    level++;
  }
  return { ...s, athlete: { ...s.athlete, axes: { ...s.athlete.axes, [axis]: level } },
    development: { ...d, effort: { ...d.effort, [axis]: level === 30 ? 0 : effort } } };
}
export function advanceDevelopment(s: DeltaState, elapsed: number, duringMatch: boolean): DeltaState {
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
    if (used === p.remainingMs) next = credit(next, p);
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
  return valid(d.home,false) && valid(d.coach,true);
}
