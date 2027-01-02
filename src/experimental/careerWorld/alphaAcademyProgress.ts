import type { ShotDrill } from '../livePractice/ShotDrillResult';
import type { ScenarioLevel } from '../livePractice/practiceScenarioGate';
import { ALPHA_TEST_DB_SUFFIX, alphaStorageSuffix, worldRatingProfile } from './alphaTest';
import { completeStage, completedStages, type LearningProgress } from './practiceLearningMap';
import { SHOT_DRILLS } from './shotStars';

/** Recognition only: an isolated Alpha note, not part of the signed career or any sporting/reward decision. */
export const ALPHA_ACADEMY_NOTE = 'padel_rtg_career_world_academy_stars_v1' + ALPHA_TEST_DB_SUFFIX;
export const alphaAcademyNote = (world = worldRatingProfile()) => 'padel_rtg_career_world_academy_stars_v1' + alphaStorageSuffix(world);
type Note = Readonly<{ id: number; stages: LearningProgress }>;
type Store = Pick<Storage, 'getItem' | 'setItem'>;

/** Only canonical, globally tiered marks of the authenticated career are accepted. */
export function parseAlphaAcademyNote(career: number, raw: string | null): Note | undefined {
  if (!raw || raw.length > 500) return undefined;
  try {
    const note = JSON.parse(raw) as Note;
    if (!note || note.id !== career || !Number.isSafeInteger(note.id) || note.id < 0 || Object.keys(note).length !== 2 ||
      !note.stages || typeof note.stages !== 'object' || Array.isArray(note.stages)) return undefined;
    const stages = note.stages;
    for (const [drill, levels] of Object.entries(stages)) {
      if (!SHOT_DRILLS.includes(drill as ShotDrill) || !Array.isArray(levels) || levels.length < 1 || levels.length > 3 ||
        levels.some((level, i) => level !== i + 1)) return undefined;
    }
    for (const level of [2, 3] as const) {
      if (SHOT_DRILLS.some(drill => stages[drill]?.includes(level)) &&
        !SHOT_DRILLS.every(drill => stages[drill]?.includes(level === 2 ? 1 : 2))) return undefined;
    }
    return note;
  } catch { return undefined; }
}
export function readAlphaAcademyProgress(career: number, storage?: Store): LearningProgress {
  try { return parseAlphaAcademyNote(career, (storage ?? localStorage).getItem(alphaAcademyNote()))?.stages ?? {}; }
  catch { return {}; }
}

/** Merge existing earned Tutorial notes only when a genuine, newly eligible stage passes. Replay earns no duplicate. */
export function earnAlphaAcademyStage(career: number, drill: ShotDrill, level: ScenarioLevel, oldStars: readonly ShotDrill[],
  progress: LearningProgress, storage?: Store): { progress: LearningProgress; saved?: boolean } {
  let store: Store | undefined, onDisk: LearningProgress = {};
  try { store = storage ?? localStorage; onDisk = readAlphaAcademyProgress(career, store); } catch { /* Recognition can still be shown during this visit. */ }
  const joined = Object.fromEntries(SHOT_DRILLS.flatMap(d => {
    const levels = completedStages(d, oldStars, { [d]: (onDisk[d]?.length ?? 0) > (progress[d]?.length ?? 0) ? onDisk[d] : progress[d] });
    return levels.length ? [[d, levels]] : [];
  })) as LearningProgress;
  const next = completeStage(drill, level, [], joined, true);
  if (next === joined) return { progress: joined };
  try {
    if (!store) throw new Error('storage unavailable');
    store.setItem(alphaAcademyNote(), JSON.stringify({ id: career, stages: next }));
    return { progress: next, saved: true };
  } catch { return { progress: next, saved: false }; }
}
