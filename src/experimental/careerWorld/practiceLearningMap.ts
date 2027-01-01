import type { ShotDrill } from '../livePractice/ShotDrillResult';
import type { ScenarioLevel } from '../livePractice/practiceScenarioGate';
import { SHOT_DRILLS } from './shotStars';

// Session-local DEV presentation only. Existing manual tutorial stars are read, never rewritten.
export type LearningProgress = Readonly<Partial<Record<ShotDrill, readonly ScenarioLevel[]>>>;
const STAGES: readonly ScenarioLevel[] = [1, 2, 3];
export const completedStages = (drill: ShotDrill, stars: readonly ShotDrill[], session: LearningProgress): readonly ScenarioLevel[] =>
  STAGES.filter(level => (level === 1 && stars.includes(drill)) || session[drill]?.includes(level));
export const nextStage = (drill: ShotDrill, stars: readonly ShotDrill[], session: LearningProgress): ScenarioLevel | undefined =>
  STAGES.find(level => !completedStages(drill, stars, session).includes(level));
export function completeStage(drill: ShotDrill, level: ScenarioLevel, stars: readonly ShotDrill[], session: LearningProgress): LearningProgress {
  if (nextStage(drill, stars, session) !== level) return session;
  return { ...session, [drill]: [...(session[drill] ?? []), level] };
}
export function nextLesson(stars: readonly ShotDrill[], session: LearningProgress, recommended?: ShotDrill) {
  const ordered = recommended ? [recommended, ...SHOT_DRILLS.filter(d => d !== recommended)] : SHOT_DRILLS;
  for (const drill of ordered) {
    const level = nextStage(drill, stars, session);
    if (level !== undefined) return { drill, level };
  }
  return { drill: ordered[0] ?? 'glass', level: 1 as const };
}
