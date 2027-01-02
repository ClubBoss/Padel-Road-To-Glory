import type { ShotDrill } from '../livePractice/ShotDrillResult';
import type { ScenarioLevel } from '../livePractice/practiceScenarioGate';
import { SHOT_DRILLS } from './shotStars';

// Recognition only. The original DEV path is per-shot; Alpha optionally unlocks a whole tier together.
export type LearningProgress = Readonly<Partial<Record<ShotDrill, readonly ScenarioLevel[]>>>;
const STAGES: readonly ScenarioLevel[] = [1, 2, 3];
export const completedStages = (drill: ShotDrill, stars: readonly ShotDrill[], session: LearningProgress): readonly ScenarioLevel[] =>
  STAGES.filter(level => (level === 1 && stars.includes(drill)) || session[drill]?.includes(level));
/** All four Tutorial marks open Challenge; all four Challenge marks open Master. */
export const tierLimit = (stars: readonly ShotDrill[], session: LearningProgress): ScenarioLevel =>
  SHOT_DRILLS.every(drill => completedStages(drill, stars, session).includes(2)) ? 3 :
    SHOT_DRILLS.every(drill => completedStages(drill, stars, session).includes(1)) ? 2 : 1;
export const nextStage = (drill: ShotDrill, stars: readonly ShotDrill[], session: LearningProgress, tiered = false): ScenarioLevel | undefined =>
  STAGES.find(level => (!tiered || level <= tierLimit(stars, session)) && !completedStages(drill, stars, session).includes(level));
export function completeStage(drill: ShotDrill, level: ScenarioLevel, stars: readonly ShotDrill[], session: LearningProgress, tiered = false): LearningProgress {
  if (nextStage(drill, stars, session, tiered) !== level) return session;
  return { ...session, [drill]: [...(session[drill] ?? []), level] };
}
export function nextLesson(stars: readonly ShotDrill[], session: LearningProgress, recommended?: ShotDrill, tiered = false) {
  const ordered = recommended ? [recommended, ...SHOT_DRILLS.filter(d => d !== recommended)] : SHOT_DRILLS;
  for (const drill of ordered) {
    const level = nextStage(drill, stars, session, tiered);
    if (level !== undefined) return { drill, level };
  }
  return { drill: ordered[0] ?? 'glass', level: 1 as const };
}
