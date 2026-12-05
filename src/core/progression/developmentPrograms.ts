import { EQUIPMENT_CATALOG } from '../../content/catalogs/gameCatalog';
import type { AthleteState, SkillId } from '../types';

export const DEVELOPMENT_PROGRAMS = {
  placement: { name: 'Placement film', skill: 'court_technique', minutes: 30, xp: 24 },
  movement: { name: 'Movement review', skill: 'footwork_speed', minutes: 60, xp: 40 },
  attack: { name: 'Overhead analysis', skill: 'power_hitting', minutes: 120, xp: 62 },
  camp: { name: 'Half-day tactical camp', skill: 'tactical_iq', minutes: 240, xp: 92 },
} as const satisfies Record<string, { name: string; skill: SkillId; minutes: number; xp: number }>;

// Legacy W14-W17 definitions accepted strictly for backward-compatible validation of existing saves.
const LEGACY_DEVELOPMENT_TERMS: Partial<Record<DevelopmentProgramId, { minutes: number; xp: number }>> = {
  placement: { minutes: 30, xp: 12 },
  movement: { minutes: 45, xp: 16 },
  attack: { minutes: 60, xp: 20 },
};

export type DevelopmentProgramId = keyof typeof DEVELOPMENT_PROGRAMS;
export interface DevelopmentRun {
  id: DevelopmentProgramId;
  startedAtMs: number;
  endsAtMs: number;
  xp: number;
}
export type DevelopmentReceipt = Pick<DevelopmentRun, 'id' | 'xp' | 'endsAtMs'>;

export function developmentAvailable(state: AthleteState): boolean {
  return state.careerStarted && state.story.completedTrainingSessions > 0;
}

export function developmentXp(state: AthleteState, id: DevelopmentProgramId): number {
  const deskBonus = EQUIPMENT_CATALOG[state.equippedItems.desk]?.modifiers.coachingReviewXp ?? 0;
  return DEVELOPMENT_PROGRAMS[id].xp + deskBonus
    + (state.story.coastalAcademyVisited ? 2 : 0);
}

/** Modest bounded Career XP credited alongside Skill XP when a coaching block finishes. */
export function developmentCareerXp(skillXp: number): number {
  return Math.max(0, Math.round(skillXp * 0.45));
}

export function startDevelopment(state: AthleteState, id: DevelopmentProgramId, nowMs: number): AthleteState {
  if (state.developmentRun || !developmentAvailable(state) || !Object.hasOwn(DEVELOPMENT_PROGRAMS, id)
    || !Number.isSafeInteger(nowMs) || nowMs < state.lastTickAtMs) return state;
  const endsAtMs = nowMs + DEVELOPMENT_PROGRAMS[id].minutes * 60_000;
  if (!Number.isSafeInteger(endsAtMs)) return state;
  return { ...state, developmentRun: { id, startedAtMs: nowMs, endsAtMs, xp: developmentXp(state, id) } };
}

function matchesTerm(run: DevelopmentRun, term: { minutes: number; xp: number }, active: boolean): boolean {
  const bonus = run.xp - term.xp;
  return [0, 2, 4, 6, 8].includes(bonus) && (!active ||
    (Number.isSafeInteger(run.startedAtMs) && run.startedAtMs >= 0 && run.endsAtMs - run.startedAtMs === term.minutes * 60_000));
}

/**
 * True when a persisted active run was started under legacy W14-W17 terms (12/16/20 base XP)
 * rather than W18 terms (24/40/62/92 base XP). Ensures legacy runs settle strictly under
 * legacy terms without retroactively crediting newly introduced W18 Career XP.
 */
export function isLegacyDevelopmentRun(run: DevelopmentRun): boolean {
  if (!Object.hasOwn(DEVELOPMENT_PROGRAMS, run.id)) return false;
  const def = DEVELOPMENT_PROGRAMS[run.id];
  const legacy = LEGACY_DEVELOPMENT_TERMS[run.id];
  if (!legacy) return false;
  return !matchesTerm(run, def, true) && matchesTerm(run, legacy, true);
}

export function validDevelopment(value: unknown, active: boolean): boolean {
  if (value === undefined) return true;
  if (!value || typeof value !== 'object') return false;
  const run = value as DevelopmentRun;
  if (!Object.hasOwn(DEVELOPMENT_PROGRAMS, run.id) || !Number.isSafeInteger(run.endsAtMs) || run.endsAtMs < 0) return false;
  const def = DEVELOPMENT_PROGRAMS[run.id];
  const legacy = LEGACY_DEVELOPMENT_TERMS[run.id];
  return matchesTerm(run, def, active) || (legacy ? matchesTerm(run, legacy, active) : false);
}
