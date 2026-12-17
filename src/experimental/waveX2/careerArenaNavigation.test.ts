import { expect, it } from 'vitest';
import { DELTA_ARENA_EVENTS, prepareDeltaMatch, startDeltaTour } from '../w19/deltaEngine';
import { createArchiveCareer } from '../v10g/sportFirst';
import { matchIntent } from './waveX2Model';
import { careerArenaDrawer } from './careerArenaNavigation';

const arena = { ...createArchiveCareer(1000, 'sport-stable'), cleared: 4, localWins: 2 };

it('opens the eligible Career cup selector without treating an ordinary or staged match as a cup', () => {
  expect(careerArenaDrawer({ ...arena, localWins: 1 }, undefined, false)).toBe(false);
  expect(careerArenaDrawer(arena, undefined, true)).toBe(false);
  const staged = prepareDeltaMatch(arena, true, 'balanced', 'glass');
  expect(staged.draft).not.toBeNull();
  expect(careerArenaDrawer(staged, undefined, false)).toBe(false);
  expect(careerArenaDrawer(arena, { champion: false, rivalName: 'Bruno & Alba', live: false }, false)).toBe(true);
  const chosen = matchIntent(arena, { kind: 'cup', event: 'glass' });
  expect(chosen?.arenaEvent).toBe('glass');
  expect(careerArenaDrawer(arena, chosen, false)).toBe(false);
});

it('opens the tour drawer only when a saved active tour still has a legally countable next cup', () => {
  const active = startDeltaTour({ ...arena, arenaMedals: [...DELTA_ARENA_EVENTS] }, 'mastery');
  expect(active.tour?.active).toBeDefined();
  expect(careerArenaDrawer(active, undefined, false)).toBe(true);
  const next = matchIntent(active, { kind: 'cup', event: 'glass' });
  expect(careerArenaDrawer(active, next, false)).toBe(true);
  expect(careerArenaDrawer({ ...active, arenaMedals: ['glass'] }, next, false)).toBe(false);
});
