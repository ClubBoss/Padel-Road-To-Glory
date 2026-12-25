import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { ClosestSet } from './CareerWorld';
import { rememberRival, type RivalMemory, type SetFact } from './model';
import { rivalStory } from './view';

const after = (...sets: readonly (readonly [number, number])[]) => sets.reduce<RivalMemory | undefined>((m, [a, b], i) =>
  rememberRival(m, { seq: i + 1, live: true, rival: 'Mia & Leo', won: a > b, gamesFor: a, gamesAgainst: b, champion: true, ranked: false, veteran: false } as SetFact), undefined)!;
it('keeps the closest loss of the open run, the earliest one on a tie, and lets it go with a win', () => {
  expect(after([0, 4], [3, 5], [1, 4]).near).toEqual([2, 0, 3, 5]);
  expect(after([2, 4], [0, 4], [3, 4]).near![0]).toBe(3);
  expect(after([3, 5], [0, 4], [3, 5]).near![0]).toBe(1);
  expect(after([3, 5], [4, 2]).near).toBeUndefined();
  expect(after([3, 4], [4, 2], [0, 4]).near).toEqual([3, 0, 0, 4]);
});
it('shows it only from the second loss in a row and never as an empty row', () => {
  const show = (m: RivalMemory, fresh = false) => renderToStaticMarkup(<ClosestSet memory={m} fresh={fresh} />);
  expect(show(after([3, 5]))).toBe(''); expect(show(after([0, 4], [0, 4]))).toBe('');
  expect(show(after([0, 4], [3, 5]), true)).toContain('Closest yet');
  expect(show(after([3, 5], [0, 4])).match(/data-on/g)).toHaveLength(3);
  expect(rivalStory('Mia & Leo', after([3, 5], [0, 4], [1, 4]), 3)!.moment[0]).toContain('closest 3');
});
