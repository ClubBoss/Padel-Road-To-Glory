import { afterEach, expect, it } from 'vitest';
import { addShotStar, readShotStars } from './shotStars';

const map = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => { map.set(k, v); } } });
afterEach(() => map.clear());

it('keeps the star another tab has earned meanwhile', () => {
  addShotStar(7, [], 'lob');
  expect(addShotStar(7, [], 'smash')).toEqual(['lob', 'smash']);
  expect(readShotStars(7)).toEqual(['lob', 'smash']);
  expect(readShotStars(8)).toEqual([]);
  expect(addShotStar(8, [], 'glass')).toEqual(['glass']);
});
