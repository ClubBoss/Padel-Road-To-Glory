import { describe, expect, it } from 'vitest';
import { livingStory } from '../livingStory/storyModel';
import { createArchiveCareer } from '../v10g/sportFirst';
import { DELTA_ARENA_EVENTS, prepareDeltaMatch, startDeltaTour } from '../w19/deltaEngine';
import { deriveUniverseContext } from './universeContext';

const start = createArchiveCareer(1000, 'sport-stable');

describe('Living Universe: only an earned Journal target, never a future progression route', () => {
  it('anchors a fresh career to its native opening rather than leaking a later title or Cup', () => {
    const value = deriveUniverseContext(start, false);
    expect(value.journal).toMatchObject({ chapterId: 0, title: livingStory(start, false)[0].title, canOpen: true });
    expect(value.journal.explanation).toBe('Your career story starts at the club noticeboard.');
    expect(value.preview).toEqual({
      label: 'Prototype preview',
      explanation: 'A look at a possible later chapter. Not playable; it does not change your career.',
    });
    expect(Object.keys(value.preview).sort()).toEqual(['explanation','label']);
  });

  it('uses the already open stage in both languages without reading or mutating story state', () => {
    // Presentation fixtures for the existing winning/cleared milestones; no save or sporting proof.
    const ordinary = { ...start, wins: 1 };
    const later = { ...ordinary, cleared: 2 };
    const before = JSON.stringify(later);
    expect(deriveUniverseContext(ordinary, false).journal).toMatchObject({
      chapterId: 1, explanation: 'Your first win opened this chapter in the Journal.',
    });
    const ru = deriveUniverseContext(later, true);
    expect(ru.journal).toMatchObject({ chapterId: 3, title: livingStory(later, true).at(-1)!.title, canOpen: true,
      explanation: 'Региональный титул открыл эту главу в дневнике.' });
    expect(ru.preview.label).toBe('Превью прототипа');
    expect(JSON.stringify(later)).toBe(before);
  });

  it('keeps the story fact but does not route out of a held set or active career tour', () => {
    const draft = prepareDeltaMatch(start, false, 'balanced');
    expect(draft.draft).not.toBeNull();
    const fresh = deriveUniverseContext(start, false);
    expect(deriveUniverseContext(draft, false)).toEqual({ ...fresh, journal: { ...fresh.journal, canOpen: false } });
    const ended = { ...start, wins: 8, cleared: 4, arenaMedals: [...DELTA_ARENA_EVENTS] };
    const tour = startDeltaTour(ended, 'styles');
    expect(tour.tour?.active).toBeDefined();
    const withoutTour = deriveUniverseContext(ended, false);
    expect(deriveUniverseContext(tour, false)).toEqual({ ...withoutTour, journal: { ...withoutTour.journal, canOpen: false } });
    expect(withoutTour.journal.chapterId).toBe(6);
    expect(withoutTour.preview).toEqual(fresh.preview);
  });
});
