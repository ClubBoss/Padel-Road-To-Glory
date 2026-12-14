import { describe, expect, it } from 'vitest';
import {
  AXES, COACH_MS, HOME_MS, advanceDevelopment, cancelHomeProgram, effortGoal,
  initializeDevelopment, startCoach, startHomeProgram, toggleHomeProgram,
} from '../../src/experimental/v10c/development';
import { createArchiveCareer } from '../../src/experimental/v10g/sportFirst';

describe('Existing drill routes preserve earned effort', () => {
  it.each(AXES)('%s: short, long and coach grant only complete effort; match, pause and cancel never grant partial', axis => {
    const state = initializeDevelopment(createArchiveCareer(1796800400007, 'sport-stable'));
    const balance = (s: typeof state) => {
      let effort = s.development!.effort[axis];
      for (let rank = state.athlete.axes[axis]; rank < s.athlete.axes[axis]; rank++) {
        effort += effortGoal({ ...state, athlete: { ...state.athlete, axes: { ...state.athlete.axes, [axis]: rank } } }, axis);
      }
      return effort;
    };
    const active = startHomeProgram(state, axis);
    expect(startHomeProgram(active, axis)).toBe(active);
    const paused = toggleHomeProgram(active);
    expect(advanceDevelopment(paused, HOME_MS * 2, false).development!.home).toEqual(paused.development!.home);
    expect(advanceDevelopment(active, HOME_MS * 2, true).development!.home).toEqual(active.development!.home);
    const partial = advanceDevelopment(active, HOME_MS - 1, false);
    expect(balance(partial)).toBe(0);
    expect(balance(cancelHomeProgram(partial))).toBe(0);
    const done = advanceDevelopment(partial, 1, false);
    expect(balance(done)).toBe(12);
    expect(balance(advanceDevelopment(done, HOME_MS, false))).toBe(12);
    const long = startHomeProgram(state, axis, true);
    const longMs = long.development!.home!.durationMs;
    expect(balance(advanceDevelopment(long, longMs - 1, false))).toBe(0);
    expect(balance(advanceDevelopment(long, longMs, false))).toBe(60);
    const coach = startCoach(state, axis);
    expect(coach.development!.appointments).toBe(state.development!.appointments - 1);
    expect(balance(advanceDevelopment(coach, COACH_MS - 1, false))).toBe(0);
    expect(balance(advanceDevelopment(coach, COACH_MS, false))).toBe(24);
  });
});
