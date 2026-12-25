import { describe, expect, it } from 'vitest';
import { livingStory } from '../livingStory/storyModel';
import type { DeltaState } from '../w19/deltaEngine';
import { BEATS, BOOK_TWO_TITLES, CHAPTER_CLUB, CHAPTER_FACE, PEOPLE_BEATS } from './storyBeats';

const state = { wins: 9, matchSeq: 9, cleared: 4, arenaMedals: ['glass', 'overhead', 'precision'] } as unknown as DeltaState;
describe('Story scenes', () => {
  it('say exactly the approved chapters, line by line, in both languages', () => {
    for (const ru of [false, true]) {
      const chapters = livingStory(state, ru, true);
      expect(chapters).toHaveLength(BEATS.length - BOOK_TWO_TITLES.length);
      for (const c of chapters) expect(BEATS[c.id]!.filter(b => !b.added).map(b => b.text[ru ? 1 : 0]).join(' ')).toBe(c.text);
    }
  });
  it('gives every chapter a club and a face, and every line both languages at a length that fits a phone', () => {
    expect([CHAPTER_CLUB.length, CHAPTER_FACE.length]).toEqual([BEATS.length, BEATS.length]);
    const scenes = Object.values(PEOPLE_BEATS); expect(scenes).toHaveLength(7); expect(scenes.every(s => s.length === 3)).toBe(true);
    for (const b of [...BEATS.flat().filter(b => b.added), ...BEATS.slice(7).flat(), ...scenes.flat(2)]) for (const text of b.text) { expect(text.length).toBeGreaterThan(10); expect(text.length).toBeLessThan(160); }
  });
});
