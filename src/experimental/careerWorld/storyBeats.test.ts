import { describe, expect, it } from 'vitest';
import { livingStory } from '../livingStory/storyModel';
import type { DeltaState } from '../w19/deltaEngine';
import { BEATS } from './storyBeats';

const state = { wins: 9, matchSeq: 9, cleared: 4, arenaMedals: ['glass', 'overhead', 'precision'] } as unknown as DeltaState;
describe('Story scenes', () => {
  it('say exactly the approved chapters, line by line, in both languages', () => {
    for (const ru of [false, true]) {
      const chapters = livingStory(state, ru, true);
      expect(chapters).toHaveLength(BEATS.length);
      for (const c of chapters) expect(BEATS[c.id]!.map(b => b.text[ru ? 1 : 0]).join(' ')).toBe(c.text);
    }
  });
});
