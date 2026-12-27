import { describe, expect, it } from 'vitest';
import { BEATS, CHAPTER_CLUB, CHAPTER_FACE, PEOPLE_BEATS } from './storyBeats';
import { pageToTell } from './storyline';

describe('Story scenes', () => {
  it('names nobody at the start before the line that says who they are', () => {
    const start = BEATS.slice(0, 3).flat().map(b => b.text[0]), first = (name: string) => start.find(line => line.includes(name));
    expect(first('Rosa')).toContain('buy bread from Rosa'); expect(first('Elena')).toContain('Elena, the coach'); expect(first('Mateo')).toContain('partner');
    expect(first('Mia')).toContain('on court'); expect(first('Nora')).toContain('who plays here too'); expect(first('Marco')).toContain('the man in Elena’s photo');
  });
  it('shows every clue before it is used', () => {
    const all = BEATS.flat().map(b => b.text[0]), at = (part: string) => { const i = all.findIndex(t => t.includes(part)); expect(i, part).toBeGreaterThanOrEqual(0); return i; };
    for (const [first, then] of [['Lucas plays there', 'Lucas has seen'], ['her partner Sam', 'They play Nora and Sam'], ['a small painted wave', 'three painted marks'], ['three painted marks', 'all four marks'],
      ['four marks and three words', 'the marks from Lucas'], ['vanished on the morning', 'the lost pair'], ['calls himself the Maestro', 'The Maestro retells'], ['bent almost to the floor', 'He ducked'],
      ['The square for the final score is empty', 'writes 4:6'], ['an empty square for the score', 'writes 3:2'], ['“An old rule of the house.”', 'Dad’s favourite'], ['Never at the bread', 'You pin her name']] as const)
      expect(at(first), `${first} < ${then}`).toBeLessThan(at(then));
  });
  it('offers the prologue once and never blocks a played career with another scene', () => {
    expect([pageToTell(0, 0, 0), pageToTell(0, 1, 1), pageToTell(1, 1, 3), pageToTell(2, 1, 9), pageToTell(2, 2, 9), pageToTell(2, 3, 9)]).toEqual([0, undefined, undefined, undefined, undefined, undefined]);
    // An older career, or one that went on without the story, is not interrupted.
    expect([pageToTell(0, 0, 4), pageToTell(5, 2, 40), pageToTell(undefined, 0, 0)]).toEqual([undefined, undefined, undefined]);
  });
  it('gives every chapter a club and a face, and every line both languages at a length that fits a phone', () => {
    expect([CHAPTER_CLUB.length, CHAPTER_FACE.length]).toEqual([BEATS.length, BEATS.length]);
    const scenes = Object.values(PEOPLE_BEATS); expect(scenes).toHaveLength(7); expect(scenes.every(s => s.length === 3)).toBe(true);
    for (const b of [...BEATS.flat(), ...scenes.flat(2)]) for (const text of b.text) { expect(text.length).toBeGreaterThan(10); expect(text.length).toBeLessThan(160); }
  });
});
