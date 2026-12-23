import { describe, expect, it } from 'vitest';
import { careerChapter } from './ChapterBanner';

describe('Premium chapter banner', () => {
  it('follows the club titles: one chapter per club, then the Crown', () => {
    expect([0, 1, 2, 3, 4, 5].map(cleared => { const c = careerChapter({ cleared }); return [c.number, c.index, c.crowned]; }))
      .toEqual([[1, 0, false], [2, 1, false], [3, 2, false], [4, 3, false], [4, 3, true], [4, 3, true]]);
  });
});
