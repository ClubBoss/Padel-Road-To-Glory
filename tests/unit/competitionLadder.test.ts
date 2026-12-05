import { describe, expect, it } from 'vitest';
import { createInitialAthleteState } from '../../src/core/engine';
import { competitionProgress } from '../../src/core/match/competitionLadder';
import { nextLocalFixture } from '../../src/core/match/localLeague';
describe('Competition ladder', () => {
  it('promotes only at season boundaries and never requires winning to keep playing', () => {
    const s = createInitialAthleteState('cafe_runner', 1000);
    const league = { ...s.league, totalPlayed: 6, totalWins: 3 };
    expect(competitionProgress({ ...s, league }).tier.id).toBe('regional');
    expect(nextLocalFixture({ ...s, league }).rival).toBe('Lina & Hugo');
    expect(competitionProgress({ ...s, league: { ...league, totalPlayed: 12, totalWins: 7 } }).tier.id).toBe('champion');
    const winless = { ...s, league: { ...league, totalPlayed: 30, totalWins: 0 } };
    expect(competitionProgress(winless).tier.id).toBe('local');
    expect(nextLocalFixture(winless).axes).toEqual({power:6, agility:6, control:6});
  });
});
