import { FRONTIERS } from '../w181/idleBattlerEngine';
import { venueName } from '../waveX2/waveX2Model';
import { livingStory } from '../livingStory/storyModel';
import type { DeltaState } from '../w19/deltaEngine';

const earnedContext = [
  ['Your career story starts at the club noticeboard.', 'История вашей карьеры начинается у клубной доски.'],
  ['Your first win opened this chapter in the Journal.', 'Первая победа открыла эту главу в дневнике.'],
  ['Your club title opened this chapter in the Journal.', 'Клубный титул открыл эту главу в дневнике.'],
  ['Your regional title opened this chapter in the Journal.', 'Региональный титул открыл эту главу в дневнике.'],
  ['Your Masters title opened this chapter in the Journal.', 'Титул мастеров открыл эту главу в дневнике.'],
  ['Your Arena title opened this chapter in the Journal.', 'Титул Арены открыл эту главу в дневнике.'],
  ['Your three Arena cups opened this chapter in the Journal.', 'Три кубка Арены открыли эту главу в дневнике.'],
] as const;

// Same order as the existing Career frontiers. The completed state has no
// new school; Bedrock remains the final place to browse.
const careerSchools = ['tide', 'slipstream', 'kiln', 'bedrock'] as const;

export interface UniverseContext {
  schoolId: typeof careerSchools[number];
  schoolProgress: readonly Readonly<{
    id: typeof careerSchools[number]; status: 'current' | 'completed' | 'preview'; prerequisite?: string;
  }>[];
  sceneId: 'opening' | 'testimony';
  journal: Readonly<{ chapterId: number; title: string; explanation: string; canOpen: boolean }>;
  preview: Readonly<{ label: string; explanation: string }>;
}

/** A read-only lens on chapters the existing Journal already exposes. It does not
 * decide sporting eligibility, mark chapters read, or attach actions to previews. */
export function deriveUniverseContext(state: DeltaState, ru: boolean): UniverseContext {
  const lang = ru ? 1 : 0;
  const stage = Number.isInteger(state.cleared) && state.cleared >= 0 && state.cleared <= careerSchools.length
    ? state.cleared : undefined;
  const chapters = livingStory(state, ru);
  const chapter = (stage === undefined ? chapters[0] : chapters.at(-1))!;
  return {
    schoolId: careerSchools[Math.min(stage ?? 0, careerSchools.length - 1)]!,
    // Same settled club-title distinction as the existing school practice route.
    // This is illustration status only; it never unlocks or alters a capability.
    schoolProgress: careerSchools.map((id, index) => ({
      id, status: stage === undefined || index > stage ? 'preview' : index < stage ? 'completed' : 'current',
      prerequisite: index > 0 ? venueName(FRONTIERS[index - 1]!.name, ru) : undefined,
    })),
    // The old match notes are available only after the regional-title chapter
    // is earned. The final remains browse-only, even after the whole career.
    sceneId: stage !== undefined && stage >= 2 && chapter.id >= 3 ? 'testimony' : 'opening',
    journal: {
      chapterId: chapter.id,
      title: chapter.title,
      explanation: earnedContext[chapter.id]?.[lang] ??
        (ru ? 'Эта глава уже доступна в дневнике.' : 'This chapter is already available in the Journal.'),
      canOpen: stage !== undefined && !state.draft && !state.tour?.active,
    },
    preview: {
      label: ru ? 'Превью прототипа' : 'Prototype preview',
      explanation: ru ? 'Эскиз возможной будущей главы. В неё нельзя сыграть, и она не меняет карьеру.'
        : 'A look at a possible later chapter. Not playable; it does not change your career.',
    },
  };
}
