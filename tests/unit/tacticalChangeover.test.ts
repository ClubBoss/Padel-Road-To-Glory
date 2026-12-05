import { expect, it } from 'vitest';
import { createInitialAthleteState } from '../../src/core/engine';
import { simulatePracticeMatch } from '../../src/core/match/practiceMatch';
import { validRecordedMatch } from '../../src/core/match/recordedMatchValidation';

it('preserves the opening games and deterministically changes the remaining rally model', () => {
  const state = createInitialAthleteState('cafe_runner', 1_765_000_000_000, 'Alex');
  for (const seed of ['changeover-a', 'changeover-b', 'changeover-c']) {
    const automatic = simulatePracticeMatch(state, seed);
    const count = automatic.events.findIndex(e => e.scoreAfter.gamesPlayer + e.scoreAfter.gamesOpponent === 2) + 1;
    expect(count).toBeGreaterThan(0);
    const attack = simulatePracticeMatch(state, seed, undefined, 'balanced', 'net_pressure');
    const defence = simulatePracticeMatch(state, seed, undefined, 'balanced', 'patient_defense');
    expect(attack.events.slice(0, count)).toEqual(automatic.events.slice(0, count));
    expect(defence.events.slice(0, count)).toEqual(automatic.events.slice(0, count));
    expect(attack.events.slice(count)).not.toEqual(defence.events.slice(count));
    expect(attack).toEqual(simulatePracticeMatch(state, seed, undefined, 'balanced', 'net_pressure'));
    expect(validRecordedMatch(attack)).toBe(true);
    expect(validRecordedMatch(defence)).toBe(true);
    expect(state.league.totalPlayed).toBe(0);
  }
});
