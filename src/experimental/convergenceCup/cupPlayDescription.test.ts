import { expect, it } from 'vitest';
import { cupPlayDescription, cupTacticLockNote } from './cupRoad';

it('describes the first set tactic lock without replacing the next-set and resume descriptions', () => {
  expect(cupPlayDescription(true, true, true, false)).toBe('cup-next-set cup-tactic-lock-note');
  expect(cupPlayDescription(true, true, false, true)).toBe('cup-next-set cup-resume-note');
  expect(cupPlayDescription(true, true, false, false)).toBe('cup-next-set');
  expect(cupPlayDescription(true, false, true, false)).toBeUndefined();
  expect(cupPlayDescription(false, true, true, false)).toBeUndefined();
});

it('explains the lock at first Play in EN and RU, but does not repeat the hint for locked and resumed series', () => {
  for (const locale of ['en','ru']) {
    const t = (en: string, ru: string) => locale === 'en' ? en : ru;
    expect(cupTacticLockNote(true,t)).toBe(locale === 'en' ? 'Starting Set 1 locks this tactic for the whole series.' : 'После начала первого сета тактика закрепляется на всю серию.');
    for (const resume of [false,true]) {
      expect(cupTacticLockNote(false,t)).toBeUndefined();
      expect(cupPlayDescription(true,true,false,resume)).not.toContain('cup-tactic-lock-note');
    }
  }
});
