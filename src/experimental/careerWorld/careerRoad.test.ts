import { expect, it } from 'vitest';
import { roadWindow } from './CareerRoad';
import { CHAPTER_COUNT } from './storyline';

it('the road always shows the current chapter, and the last one at the end', () => {
  for (let count = 1; count <= CHAPTER_COUNT; count++) {
    const { from, now } = roadWindow(count);
    expect(from + now).toBe(count - 1);
    expect(from).toBeGreaterThanOrEqual(0); expect(from + 7).toBeLessThanOrEqual(CHAPTER_COUNT);
    expect(now).toBeGreaterThanOrEqual(0); expect(now).toBeLessThan(7);
  }
  expect(roadWindow(1)).toEqual({ from: 0, now: 0 });
  expect(roadWindow(CHAPTER_COUNT).now).toBe(6);
});
