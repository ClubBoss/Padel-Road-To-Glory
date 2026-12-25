import { describe, expect, it } from 'vitest';
import { livingStory } from '../livingStory/storyModel';
import type { DeltaState } from '../w19/deltaEngine';
import { BEATS, BOOK_TWO_TITLES, CHAPTER_CLUB, CHAPTER_FACE, PEOPLE_BEATS } from './storyBeats';
import { pageToTell } from './storyline';

const state = { wins: 9, matchSeq: 9, cleared: 4, arenaMedals: ['glass', 'overhead', 'precision'] } as unknown as DeltaState;
describe('Story scenes', () => {
  it('say exactly the approved chapters, line by line, in both languages', () => {
    for (const ru of [false, true]) {
      const chapters = livingStory(state, ru, true);
      expect(chapters).toHaveLength(BEATS.length - BOOK_TWO_TITLES.length);
      // Chapters 1 to 3 were written anew at the owner's request.
      for (const c of chapters.slice(3)) expect(BEATS[c.id]!.filter(b => !b.added).map(b => b.text[ru ? 1 : 0]).join(' ')).toBe(c.text);
    }
  });
  it('names nobody at the start before the line that says who they are', () => {
    const start = BEATS.slice(0, 3).flat().map(b => b.text[0]), first = (name: string) => start.find(line => line.includes(name));
    expect(first('Rosa')).toContain('buy bread from Rosa'); expect(first('Elena')).toContain('Elena, the coach'); expect(first('Mateo')).toContain('partner');
    expect(first('Mia')).toContain('on court'); expect(first('Nora')).toContain('who plays here too'); expect(first('Marco')).toContain('the man in Elena’s photo');
  });
  it('opens the pages of the start by themselves, in order and once', () => {
    expect([pageToTell(0, 0, 0), pageToTell(0, 1, 1), pageToTell(1, 1, 3), pageToTell(2, 1, 9), pageToTell(2, 2, 9), pageToTell(2, 3, 9)]).toEqual([0, undefined, 1, 1, 2, undefined]);
    // An older career, or one that went on without the story, is not interrupted.
    expect([pageToTell(0, 0, 4), pageToTell(5, 2, 40), pageToTell(undefined, 0, 0)]).toEqual([undefined, undefined, undefined]);
  });
  it('gives every chapter a club and a face, and every line both languages at a length that fits a phone', () => {
    expect([CHAPTER_CLUB.length, CHAPTER_FACE.length]).toEqual([BEATS.length, BEATS.length]);
    const scenes = Object.values(PEOPLE_BEATS); expect(scenes).toHaveLength(7); expect(scenes.every(s => s.length === 3)).toBe(true);
    for (const b of [...BEATS.flat().filter(b => b.added), ...BEATS.slice(7).flat(), ...scenes.flat(2)]) for (const text of b.text) { expect(text.length).toBeGreaterThan(10); expect(text.length).toBeLessThan(160); }
  });
});
