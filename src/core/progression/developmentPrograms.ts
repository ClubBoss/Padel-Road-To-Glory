import { EQUIPMENT_CATALOG } from '../../content/catalogs/gameCatalog';
import type { AthleteState, SkillId } from '../types';

export const DEVELOPMENT_PROGRAMS = {
  placement: { name: 'Placement film', skill: 'court_technique', minutes: 30, xp: 12 },
  movement: { name: 'Movement review', skill: 'footwork_speed', minutes: 45, xp: 16 },
  attack: { name: 'Overhead analysis', skill: 'power_hitting', minutes: 60, xp: 20 },
} as const satisfies Record<string, { name: string; skill: SkillId; minutes: number; xp: number }>;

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

export function startDevelopment(state: AthleteState, id: DevelopmentProgramId, nowMs: number): AthleteState {
  if (state.developmentRun || !developmentAvailable(state) || !Object.hasOwn(DEVELOPMENT_PROGRAMS, id)
    || !Number.isSafeInteger(nowMs) || nowMs < state.lastTickAtMs) return state;
  const endsAtMs = nowMs + DEVELOPMENT_PROGRAMS[id].minutes * 60_000;
  if (!Number.isSafeInteger(endsAtMs)) return state;
  return { ...state, developmentRun: { id, startedAtMs: nowMs, endsAtMs, xp: developmentXp(state, id) } };
}

export function validDevelopment(value: unknown, active: boolean): boolean {
  if (value === undefined) return true;
  if (!value || typeof value !== 'object') return false;
  const run = value as DevelopmentRun;
  if (!Object.hasOwn(DEVELOPMENT_PROGRAMS, run.id) || !Number.isSafeInteger(run.endsAtMs) || run.endsAtMs < 0) return false;
  const def = DEVELOPMENT_PROGRAMS[run.id];
  const bonus = run.xp - def.xp;
  return [0, 2, 4, 6, 8].includes(bonus) && (!active ||
    (Number.isSafeInteger(run.startedAtMs) && run.startedAtMs >= 0 && run.endsAtMs - run.startedAtMs === def.minutes * 60_000));
}
