import { describe, expect, it } from 'vitest';
import { createInitialAthleteState } from '../../src/core/engine';
import { simulatePracticeMatch } from '../../src/core/match/practiceMatch';

describe('Short-set practice match', () => {
  const state = createInitialAthleteState('cafe_runner', 1000);
  it('is deterministic and never mutates career state', () => {
    const before = JSON.stringify(state);
    const first = simulatePracticeMatch(state, 'same');
    expect(simulatePracticeMatch(state, 'same')).toEqual(first);
    expect(JSON.stringify(state)).toBe(before);
  });
  it('produces legal scores, one winner, and ordered immutable event data', () => {
    for (let i = 0; i < 100; i++) {
      const m = simulatePracticeMatch(state, String(i));
      const s = m.finalScore;
      expect(s.setsWonPlayer + s.setsWonOpponent).toBe(1);
      const hi = Math.max(s.gamesPlayer, s.gamesOpponent);
      const lo = Math.min(s.gamesPlayer, s.gamesOpponent);
      expect((hi === 4 && lo <= 2) || (hi === 5 && (lo === 3 || lo === 4))).toBe(true);
      expect(m.events.every((e, j) => e.eventIndex === j && e.pointNumber === j + 1)).toBe(true);
      expect(m.events.at(-1)?.winningPair).toBe(m.winner);
    }
  });
  it('error events cannot activate a perk and greater control reduces own errors', () => {
    const strong = { ...state, axes: { ...state.axes, control: 15 } };
    let original = 0, improved = 0;
    for (let i = 0; i < 150; i++) {
      const a = simulatePracticeMatch(state, 'error-' + i);
      const b = simulatePracticeMatch(strong, 'error-' + i);
      const errors = (m: typeof a) => m.events.filter(e => e.shotType === 'unforced_error' && e.winningPair === 'opponent_pair').length / m.events.length;
      original += errors(a); improved += errors(b);
      expect(a.events.filter(e => e.shotType === 'unforced_error').every(e => !e.perkActivation)).toBe(true);
    }
    expect(improved).toBeLessThan(original);
  });
  it('improving all axes increases aggregate points without guaranteeing a win', () => {
    const strong = { ...state, axes: { power: 12, agility: 12, control: 12 } };
    let basePoints = 0, strongPoints = 0;
    for (let i = 0; i < 150; i++) {
      const a = simulatePracticeMatch(state, 'base-' + i);
      const b = simulatePracticeMatch(strong, 'base-' + i);
      basePoints += a.events.filter(e => e.winningPair === 'player_pair').length / a.events.length;
      strongPoints += b.events.filter(e => e.winningPair === 'player_pair').length / b.events.length;
    }
    expect(strongPoints).toBeGreaterThan(basePoints + 15);
  });
});
