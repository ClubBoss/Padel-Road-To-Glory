import { describe, expect, it } from 'vitest';
import { ALPHA_TEST_DB_SUFFIX } from './alphaTest';
import { ALPHA_ACADEMY_NOTE, earnAlphaAcademyStage, parseAlphaAcademyNote, readAlphaAcademyProgress } from './alphaAcademyProgress';
import { readNotes, writeNotes } from '../liveSettlement/careerFile';
import { nextLesson, nextStage, tierLimit, type LearningProgress } from './practiceLearningMap';
import { SHOT_DRILLS } from './shotStars';

const career = 42, db = 'padel' + ALPHA_TEST_DB_SUFFIX;
const memory = () => {
  const map = new Map<string, string>();
  let writes = 0;
  return {
    get length() { return map.size; },
    key: (index: number) => [...map.keys()][index] ?? null,
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => { writes++; map.set(key, value); },
    removeItem: (key: string) => { map.delete(key); },
    writes: () => writes,
  };
};

describe('Alpha Academy recognition note: all four before the next tier', () => {
  it('only accepts four genuine sequential marks before the next tier; reopens each distinct stage, never writes a replay', () => {
    const store = memory();
    let progress: LearningProgress = {};
    const pass = (drill: typeof SHOT_DRILLS[number], level: 1 | 2 | 3) => {
      const result = earnAlphaAcademyStage(career, drill, level, [], progress, store);
      progress = result.progress;
      return result;
    };
    expect(pass('glass', 2).saved).toBeUndefined();
    expect(store.writes()).toBe(0);
    for (const level of [1, 2, 3] as const) {
      for (const drill of SHOT_DRILLS) {
        expect(tierLimit([], progress)).toBe(level);
        expect(nextStage(drill, [], progress, true)).toBe(level);
        expect(pass(drill, level).saved).toBe(true);
        expect(readAlphaAcademyProgress(career, store)).toEqual(progress);
        expect(readAlphaAcademyProgress(career + 1, store)).toEqual({});
        const before = store.writes();
        pass(drill, level); // replay
        expect(store.writes()).toBe(before);
        if (drill !== SHOT_DRILLS.at(-1)) {
          expect(nextStage(drill, [], progress, true)).toBeUndefined();
          expect(nextLesson([], progress, drill, true).drill).not.toBe(drill);
          if (level < 3) {
            pass(drill, level === 1 ? 2 : 3);
            expect(store.writes()).toBe(before);
          }
        }
      }
    }
    expect(store.writes()).toBe(12);
    expect(progress).toEqual(Object.fromEntries(SHOT_DRILLS.map(drill => [drill, [1, 2, 3]])));
  });

  it('recognizes previous Tutorial notes without rewriting or allowing a skipped tier', () => {
    const store = memory();
    const first = earnAlphaAcademyStage(career, 'glass', 2, ['glass'], {}, store);
    expect(first.saved).toBeUndefined();
    expect(store.writes()).toBe(0);
    const allTutorial = earnAlphaAcademyStage(career, 'glass', 2, SHOT_DRILLS, {}, store);
    expect(allTutorial.saved).toBe(true);
    expect(readAlphaAcademyProgress(career, store)).toEqual({ glass: [1, 2], volley: [1], lob: [1], smash: [1] });
  });

  it('does not drop independently earned marks in another tab, and handles storage unavailable honestly', () => {
    const store = memory();
    earnAlphaAcademyStage(career, 'glass', 1, [], {}, store);
    const second = earnAlphaAcademyStage(career, 'volley', 1, [], {}, store);
    expect(second.progress).toEqual({ glass: [1], volley: [1] });
    const denied = { getItem: () => null, setItem: () => { throw new Error('quota'); } };
    expect(earnAlphaAcademyStage(career, 'glass', 1, [], {}, denied)).toEqual({ progress: { glass: [1] }, saved: false });
  });

  it('filters malformed notes, duplicate/skipped/out-of-tier marks, and notes for a different career', () => {
    for (const [id, stages] of [[career + 1, { glass: [1] }], [career, { glass: [1, 1] }],
      [career, { glass: [2] }], [career, { glass: [1, 2] }], [career, { glass: [1, 2, 3], lob: [1], volley: [1], smash: [1] }],
      [career, { unknown: [1] }], [career, []], [career, { glass: [] }]]) {
      expect(parseAlphaAcademyNote(career, JSON.stringify({ id, stages }))).toBeUndefined();
    }
    expect(parseAlphaAcademyNote(career, 'malformed')).toBeUndefined();
  });

  it('backs up and restores only the Alpha note, removing newer same-career marks when restoring an older copy', () => {
    const store = memory();
    earnAlphaAcademyStage(career, 'glass', 1, [], {}, store);
    const before = readNotes(db, career, store);
    expect(before[ALPHA_ACADEMY_NOTE]).toBe(store.getItem(ALPHA_ACADEMY_NOTE));
    expect(readNotes('padel', career, store)).toEqual({});
    expect(readNotes(db, career + 1, store)).toEqual({});
    earnAlphaAcademyStage(career, 'volley', 1, [], {}, store);
    writeNotes(db, career, before, store);
    expect(readAlphaAcademyProgress(career, store)).toEqual({ glass: [1] });
    writeNotes('padel', career, { [ALPHA_ACADEMY_NOTE]: JSON.stringify({ id: career, stages: { lob: [1] } }) }, store);
    expect(readAlphaAcademyProgress(career, store)).toEqual({ glass: [1] });
    writeNotes(db, career, {}, store);
    expect(readAlphaAcademyProgress(career, store)).toEqual({});
  });
});
