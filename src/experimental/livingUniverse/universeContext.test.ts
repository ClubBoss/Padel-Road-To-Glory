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

describe('Living Universe: recommendations reflect settled Career rather than browsing', () => {
  it('starts at Tide and changes schools only after genuine career milestones', () => {
    // Presentation fixtures describe already settled state; no new game or inference from match count.
    const mostlyPlayed = { ...start, matchSeq: 40, wins: 20, localWins: 2 };
    const stages = [0,1,2,3,4].map(cleared =>
      deriveUniverseContext({...mostlyPlayed, cleared, titles:cleared}, false));
    expect(stages.map(x=>x.schoolId)).toEqual(['tide','slipstream','kiln','bedrock','bedrock']);
    expect(stages.map(x=>x.sceneId)).toEqual(['opening','opening','testimony','testimony','testimony']);
    expect(stages[1].journal.chapterId).toBe(2);
    expect(stages[2].journal.chapterId).toBe(3);
  });

  it('never proposes the final, even if all Arena cups are earned, and falls back safely for an unknown stage', () => {
    const capped = { ...start, wins: 8, titles: 4, cleared: 4, arenaMedals: [...DELTA_ARENA_EVENTS] };
    const stateBefore = JSON.stringify(capped);
    const context=deriveUniverseContext(capped,true);
    expect(context).toMatchObject({ schoolId:'bedrock', sceneId:'testimony', journal:{chapterId:6} });
    expect(JSON.stringify(capped)).toBe(stateBefore);
    for(const cleared of [-1,1.5,5,Number.NaN]) {
      expect(deriveUniverseContext({...capped,cleared},false)).toMatchObject({schoolId:'tide', sceneId:'opening', journal:{chapterId:0,canOpen:false}});
    }
  });
});

it('distinguishes completed, current and preview schools from the same settled title frontier', () => {
  const fresh = deriveUniverseContext(start, false);
  expect(fresh.schoolProgress.map(school => school.status)).toEqual(['current', 'preview', 'preview', 'preview']);
  expect(fresh.schoolProgress[1]).toMatchObject({ id: 'slipstream', prerequisite: 'Municipal Club' });
  const regional = deriveUniverseContext({ ...start, cleared: 1, wins: 5 }, true);
  expect(regional.schoolProgress.map(school => school.status)).toEqual(['completed', 'current', 'preview', 'preview']);
  expect(regional.schoolProgress[2]?.prerequisite).toBeTruthy();
  const final = deriveUniverseContext({ ...start, cleared: 4, wins: 12 }, false);
  expect(final.schoolProgress.every(school => school.status === 'completed')).toBe(true);
  expect(deriveUniverseContext({ ...start, cleared: 2.3 }, false).schoolProgress.every(s => s.status === 'preview')).toBe(true);
});
