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

export interface UniverseContext {
  journal: Readonly<{ chapterId: number; title: string; explanation: string; canOpen: boolean }>;
  preview: Readonly<{ label: string; explanation: string }>;
}

/** A read-only lens on chapters the existing Journal already exposes. It does not
 * decide sporting eligibility, mark chapters read, or attach actions to previews. */
export function deriveUniverseContext(state: DeltaState, ru: boolean): UniverseContext {
  const lang = ru ? 1 : 0;
  const chapter = livingStory(state, ru).at(-1)!;
  return {
    journal: {
      chapterId: chapter.id,
      title: chapter.title,
      explanation: earnedContext[chapter.id]?.[lang] ??
        (ru ? 'Эта глава уже доступна в дневнике.' : 'This chapter is already available in the Journal.'),
      canOpen: !state.draft && !state.tour?.active,
    },
    preview: {
      label: ru ? 'Превью прототипа' : 'Prototype preview',
      explanation: ru ? 'Эскиз возможной будущей главы. В неё нельзя сыграть, и она не меняет карьеру.'
        : 'A look at a possible later chapter. Not playable; it does not change your career.',
    },
  };
}
