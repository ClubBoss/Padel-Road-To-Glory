import { describe, expect, it } from 'vitest';
import { createInitialAthleteState, processClockTick } from '../../src/core/engine';
import { startRoutine, routinesUnlocked, ROUTINES } from '../../src/core/progression/routines';
import { LOCAL_FIXTURES, playLocalFixture } from '../../src/core/match/localLeague';
import { serializeEnvelope, parseAndVerifyEnvelope } from '../../src/adapters/storage/saveStorage';
function earned() {
  let s = { ...createInitialAthleteState('cafe_runner', 1000), careerStarted: true };
  for (const f of LOCAL_FIXTURES) {
    s = { ...s, readiness: { energy: 100, nutrition: 100, morale: 100, fatigue: 0 } };
    s = playLocalFixture(s, f.id, 1000, s.league.totalPlayed).state;
  }
  return s;
}
describe('Earned routines', () => {
  it('unlocks from completed competition, not payment or winning', () => {
    const fresh = { ...createInitialAthleteState('cafe_runner', 1000), careerStarted: true };
    expect(routinesUnlocked(fresh)).toBe(false);
    expect(startRoutine(fresh, 'power', 1000).state).toBe(fresh);
    expect(routinesUnlocked(earned())).toBe(true);
  });
  it('runs finite free sequences offline and cannot double-settle or overwrite an active queue', () => {
    for (const routine of ROUTINES) {
      const s = earned();
      const start = startRoutine(s, routine.id, 1000);
      expect(start.error).toBeUndefined();
      expect(start.state.activeActivity?.activityId).toBe(routine.activities[0]);
      expect(start.state.activityQueue.map(q => q.activityId)).toEqual(routine.activities.slice(1));
      expect(startRoutine(start.state, routine.id, 1000).state).toBe(start.state);
      const loaded = parseAndVerifyEnvelope(serializeEnvelope(start.state, 1000)).state!;
      const end = processClockTick(loaded, 100000);
      expect(end.activeActivity).toBeNull();
      expect(end.activityQueue).toHaveLength(0);
      expect(end.story.completedTrainingSessions).toBe(s.story.completedTrainingSessions + 1);
      expect(end.economy.cashCents).toBeGreaterThanOrEqual(s.economy.cashCents);
      const later = processClockTick(end, 200000);
      expect(later.story.completedTrainingSessions).toBe(end.story.completedTrainingSessions);
      expect(later.economy).toEqual(end.economy);
    }
  });
});
