import { describe, expect, it } from 'vitest';
import { createInitialAthleteState } from '../../src/core/engine';
import { athleteVisualProgress } from '../../src/core/progression/visualProgress';
describe('Visual career growth', () => {
  it('derives earned decorations and kit stages without granting rewards', () => {
    const s = createInitialAthleteState('cafe_runner', 1000);
    const before = JSON.stringify(s);
    expect(athleteVisualProgress(s).medals).toBe(0);
    expect(athleteVisualProgress({...s, careerLevel: 8, league: {...s.league, totalPlayed: 12, totalWins: 9}})).toMatchObject({medals:3, completedSeasons:4, kitStage:3});
    expect(JSON.stringify(s)).toBe(before);
  });
});
