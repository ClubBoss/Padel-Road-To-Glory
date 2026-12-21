import { describe, expect, it } from 'vitest';
import { createArchiveCareer } from '../v10g/sportFirst';
import { advanceDevelopment, startCoach, startHomeProgram, type EffortCurve } from '../v10c/development';
import { trainingRankRoutes } from './trainingRankRoutes';

describe('lawful athlete rank routes', () => {
  const fresh = createArchiveCareer(1000, 'sport-stable');
  const curve: EffortCurve = { requirement: rank => rank < 30 ? 10 + 5 * rank : null, bonus: () => 0 };

  it('shows a faster mixed plan only by comparing real completion times and one available visit', () => {
    const before = structuredClone(fresh);
    const plan = trainingRankRoutes(fresh, 'power', curve, true);
    expect(plan).toEqual({
      nextBaseRank: 5,
      home: { short: 3, focus: 0, coach: 0, ms: 180_000 },
      oneVisit: { short: 1, focus: 0, coach: 1, ms: 90_000 },
    });
    const coach = advanceDevelopment(startCoach(fresh, 'power'), 30_000, false, curve);
    expect(coach.athlete.axes.power).toBe(4);
    const completed = advanceDevelopment(startHomeProgram(coach, 'power'), 60_000, false, curve);
    expect(completed.athlete.axes.power).toBe(5);
    expect(completed.development?.appointments).toBe((fresh.development?.appointments ?? 0) - 1);
    expect(fresh).toEqual(before);
  });

  it('finds a no-visit Focus plus Short route when trainer rounding beats either pure path', () => {
    const boosted: EffortCurve = {
      requirement: () => 76, bonus: (program, kind) => kind === 'home' ? Math.floor(program.effort * 0.08) : 0,
    };
    const route = trainingRankRoutes(fresh, 'power', boosted, false);
    expect(route?.home).toEqual({ short: 1, focus: 1, coach: 0, ms: 360_000 });
    const focus = advanceDevelopment(startHomeProgram(fresh, 'power', true), 300_000, false, boosted);
    expect(focus.athlete.axes.power).toBe(4);
    expect(advanceDevelopment(startHomeProgram(focus, 'power'), 60_000, false, boosted).athlete.axes.power).toBe(5);
  });

  it('omits slower, held or unavailable coach and never offers a competing route during an active drill', () => {
    // Different authorized trainer-yield fixture; the next short earns enough without using the scarce visit.
    const betterShort: EffortCurve = { ...curve, bonus: (program, kind) => kind === 'home' ? program.effort * 2 : 0 };
    expect(trainingRankRoutes(fresh, 'power', betterShort, true)).toEqual({
      nextBaseRank: 5, home: { short: 1, focus: 0, coach: 0, ms: 60_000 },
    });
    const noAppointments = { ...fresh, development: { ...fresh.development!, appointments: 0 } };
    expect(trainingRankRoutes(noAppointments, 'power', curve, true)).not.toHaveProperty('oneVisit');
    expect(trainingRankRoutes(fresh, 'power', curve, false)).not.toHaveProperty('oneVisit');
    expect(trainingRankRoutes(startHomeProgram(fresh,'power'), 'power', curve, true)).toBeUndefined();
  });
});
