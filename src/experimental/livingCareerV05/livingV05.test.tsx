import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { livingStory } from '../livingStory/storyModel';
import { createArchiveCareer } from '../v10g/sportFirst';
import { prepareDeltaMatch, type DeltaState } from '../w19/deltaEngine';
import { HonorShelf, StoryLink } from './LivingCareerExtras';
import { earnedHonors, isLivingV05, partnerChapter, rivalChapter, titleChapter } from './livingV05';
const at = (patch: Partial<DeltaState> = {}) => ({ ...createArchiveCareer(1797000000000, 'sport-stable'), ...patch });
const open = () => {};
const t = (a: string) => a;

describe('opt-in living career presentation', () => {
  it('cannot enable on an earlier or non-playtest route', () => {
    expect(isLivingV05(true, true, new URLSearchParams('living5=1'))).toBe(true);
    expect(isLivingV05(true, false, new URLSearchParams('living5=1'))).toBe(false);
    expect(isLivingV05(false, true, new URLSearchParams('living5=1'))).toBe(false);
    expect(isLivingV05(true, true, new URLSearchParams('living5=0'))).toBe(false);
    expect(isLivingV05(true, true, new URLSearchParams())).toBe(false);
  });
  it('has no fresh honors and enumerates distinct cleared titles and Arena receipts only', () => {
    expect(earnedHonors(at({ titles: 99 }))).toEqual([]);
    const state = at({ wins: 15, cleared: 4, titles: 99, arenaMedals: ['overhead', 'glass', 'glass'] });
    const before = JSON.stringify(state);
    expect(earnedHonors(state).map(h => h.kind === 'club' ? 'club:' + h.index : 'arena:' + h.event))
      .toEqual(['club:0', 'club:1', 'club:2', 'club:3', 'arena:glass', 'arena:overhead']);
    expect(JSON.stringify(state)).toBe(before);
  });
  it('links exact familiar faces and earned chapters without spoilers or ambiguous names', () => {
    const first = at({ wins: 1 });
    const title = at({ wins: 4, cleared: 1 });
    expect(rivalChapter(at(), 'Mia & Leo')).toBeUndefined();
    expect(rivalChapter(first, 'Mia & Leo')).toBe(1);
    expect(rivalChapter(first, 'Nora & Sam')).toBeUndefined();
    expect(rivalChapter(first, 'toString')).toBeUndefined();
    expect(rivalChapter(title, 'Marcos & Elena')).toBeUndefined();
    expect(partnerChapter(first, 'partner_sofia')).toBeUndefined();
    expect(partnerChapter(title, 'partner_sofia')).toBe(2);
    expect(titleChapter(title, 0)).toBe(2);
    expect(titleChapter(title, 1)).toBeUndefined();
    expect(titleChapter(title, -1)).toBeUndefined();
    expect(livingStory(first, false)[1]?.text).not.toContain('Mia and Leo');
    expect(livingStory(first, false, true)[1]?.text).toContain('Mia and Leo');
    expect(livingStory(first, true, true)[1]?.text).toContain('Миа и Лео');
  });
  it('keeps fresh shelf empty and does not advertise an unearned or in-draft journal action', () => {
    const won = at({ wins: 1 });
    expect(renderToStaticMarkup(<HonorShelf state={at()} ru={false} t={t} onOpen={open} />)).toBe('');
    expect(renderToStaticMarkup(<StoryLink state={at()} ru={false} chapter={1} onOpen={open} testId="story" />)).toBe('');
    const draft = prepareDeltaMatch(won, false, 'balanced');
    expect(draft.draft).toBeTruthy();
    expect(renderToStaticMarkup(<StoryLink state={draft} ru={false} chapter={1} onOpen={open} testId="story" />)).toBe('');
    expect(renderToStaticMarkup(<StoryLink state={won} ru chapter={1} onOpen={open} testId="story" />)).toContain('Имя на доске');
  });
});

it('links the collective medal achievement to the earned epilogue only after all three distinct Arena cups', () => {
  const full = at({ wins: 15, cleared: 4, titles: 4, arenaMedals: ['glass', 'overhead', 'precision'] });
  const all = renderToStaticMarkup(<HonorShelf state={full} ru={false} t={t} onOpen={open} arenaJournal />);
  expect(all).toContain('data-testid="living5-story-arena-epilogue"');
  expect(all).toContain(livingStory(full, false, true)[6]!.title);
  for (const state of [at({ ...full, arenaMedals: ['glass', 'overhead', 'glass'] }),
    at({ ...full, cleared: 3 }), at({ ...full, draft: {} as NonNullable<DeltaState['draft']> })]) {
    expect(renderToStaticMarkup(<HonorShelf state={state} ru={false} t={t} onOpen={open} arenaJournal />))
      .not.toContain('living5-story-arena-epilogue');
  }
  expect(renderToStaticMarkup(<HonorShelf state={full} ru={false} t={t} onOpen={open} />))
    .not.toContain('living5-story-arena-epilogue');
});
