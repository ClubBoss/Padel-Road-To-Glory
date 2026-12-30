import { expect, it } from 'vitest';
import { createArchiveCareer } from '../v10g/sportFirst';
import { initializeFunctionalWorld, recordCareerWorld } from '../v10d/career';
import { rivalEncounter, rivalIdentity, rivalSetReaction } from './rivalPresentation';

it('tells a fresh meeting from a rematch and avoids guessing history on imported careers', () => {
  const fresh = initializeFunctionalWorld(createArchiveCareer(1000, 'sport-stable'));
  const rival = 'Mia & Leo';
  expect(rivalEncounter(fresh, rival)).toEqual({
    history: 'First meeting', speech: rivalIdentity(rival)?.opening,
  });

  const imported = { ...fresh, matchSeq: 5 };
  expect(rivalEncounter(imported, rival).history).toBeUndefined();
  const met = { ...imported, matchSeq: 6, world: recordCareerWorld(imported, rival, false, false) };
  expect(rivalEncounter(met, rival, [6, 0, 1, 2])).toEqual({
    history: 'They lead 1–0 · last set lost 1–2', speech: rivalIdentity(rival)?.rematch,
  });
  expect(rivalEncounter(met, rival, [5, 0, 0, 2]).history).toBe('Rematch · They lead 1–0');
  expect(rivalEncounter(met, rival, [6, 1, 2, 1]).history).toBe('Rematch · They lead 1–0');
  expect(rivalEncounter(met, 'Nora & Sam').history).toBeUndefined();
});

it('distinguishes decisive titles, tight sets and a first recorded win after defeat', () => {
  const facts = { won: true, games: [3, 0] as const, titleDecided: false, firstRecordedWin: false, tieBreak: false };
  const rival = 'Mia & Leo';
  expect(rivalSetReaction(rival, facts)).toEqual(rivalIdentity(rival)?.playerWon);
  expect(rivalSetReaction(rival, { ...facts, won: false, games: [0, 1] })).toEqual(rivalIdentity(rival)?.playerLost);
  expect(rivalSetReaction(rival, { ...facts, games: [3, 2] })).toEqual(rivalIdentity(rival)?.close);
  expect(rivalSetReaction(rival, { ...facts, firstRecordedWin: true })[1]).toContain('this time');
  expect(rivalSetReaction('Inez & Dani', { ...facts, titleDecided: true, games: [3, 2] })).toEqual(rivalIdentity('Inez & Dani')?.title?.won);
  expect(rivalSetReaction('Unknown & Pair', facts)[1]).toBe('Good set. Thanks for playing.');
});
