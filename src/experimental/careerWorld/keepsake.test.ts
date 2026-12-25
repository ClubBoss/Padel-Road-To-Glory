import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { GIVEN_AWAY, peelAfter } from './Keepsake';

it('lifts the sticker only with watched chapters, never back', () => {
  const peels = Array.from({ length: GIVEN_AWAY + 1 }, (_, watched) => peelAfter(watched));
  expect(peels).toEqual([0, 0, 0, 1, 2, 2, 2, 3, 3, 3, 3, 3, 3]);
});

it('keeps the ducks in the stands while the career screen is away for a set', () => {
  const view = readFileSync('src/experimental/waveX2/WaveX2CareerView.tsx', 'utf8');
  expect(view).toContain('bringDucks(storySeen >= 8)');
  expect(view).not.toContain('bringDucks(false)');
});
