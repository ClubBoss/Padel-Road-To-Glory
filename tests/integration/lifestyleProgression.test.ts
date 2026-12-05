import { describe, expect, it } from 'vitest';
import { serializeEnvelope, parseAndVerifyEnvelope } from '../../src/adapters/storage/saveStorage';
import { ACTIVITIES_CATALOG } from '../../src/content/catalogs/gameCatalog';
import { orderEquipment } from '../../src/core/delivery/delivery';
import { activityDurationSec, canStartActivity, createInitialAthleteState, processClockTick, startActivity } from '../../src/core/engine';
import { homeId, moveHome, movingOptions } from '../../src/core/progression/housing';
import { availableRoutines, routinesUnlocked, startRoutine } from '../../src/core/progression/routines';
import { nextLocalFixture, playLocalFixture } from '../../src/core/match/localLeague';
import type { AthleteState } from '../../src/core/types';

const fresh = () => ({ ...createInitialAthleteState('cafe_runner', 10000), careerStarted: true });
const afterActivity = (state: AthleteState, id: string) => {
  const result = startActivity(state, id, state.lastTickAtMs);
  expect(result.error).toBeUndefined();
  return processClockTick(result.state, result.state.activeActivity!.endsAtMs);
};

describe('Lifestyle progression', () => {
  it('can take the studio or save straight for the loft using available cash', () => {
    const initial = fresh();
    expect(moveHome(initial, 'rental').state.economy.cashCents).toBe(4000);
    const funded = afterActivity(initial, 'work_cafe_shift');
    let direct = funded;
    let staged = moveHome(funded, 'rental').state;
    expect(staged.economy.cashCents).toBe(funded.economy.cashCents - 14500);
    expect(moveHome(staged, 'rental').state).toBe(staged);
    expect(movingOptions(staged)[0]?.costCents).toBe(22500);
    expect(moveHome(initial, 'loft').state).toBe(initial);

    // Both routes earn their budget from the same activities.
    for (let n = 0; n < 10; n++) {
      direct = afterActivity(afterActivity(afterActivity(direct, 'rest_bed_recovery'), 'eat_pantry_bowl'), 'work_cafe_shift');
      staged = afterActivity(afterActivity(afterActivity(staged, 'rest_bed_recovery'), 'eat_pantry_bowl'), 'work_cafe_shift');
    }
    expect(direct.lastTickAtMs - staged.lastTickAtMs).toBe(20000);
    direct = moveHome(direct, 'loft').state;
    staged = moveHome(staged, 'loft').state;
    expect(homeId(direct)).toBe('loft');
    expect(homeId(staged)).toBe('loft');
    expect(direct.economy.cashCents - staged.economy.cashCents).toBe(3000);
    for (const state of [direct, staged]) {
      expect(state.economy.cashCents).toBeGreaterThanOrEqual(0);
      expect(state.ownedItemIds).toEqual(initial.ownedItemIds);
      expect(parseAndVerifyEnvelope(serializeEnvelope(state, state.lastTickAtMs)).state?.story.home).toBe('loft');
    }
  });

  it('preserves legacy apartments and already-running timers while rejecting unknown homes', () => {
    const initial = fresh();
    const resting = startActivity(initial, 'rest_bed_recovery', initial.lastTickAtMs).state;
    const legacyStory = { ...resting.story };
    delete legacyStory.home;
    const old = { ...resting, story: legacyStory };
    const loaded = parseAndVerifyEnvelope(serializeEnvelope(old, initial.lastTickAtMs)).state!;
    expect(homeId(loaded)).toBe('loft');
    expect(loaded.activeActivity?.durationMs).toBe(14000);
    expect(moveHome(resting, 'rental').state).toBe(resting);
    expect(activityDurationSec(loaded, ACTIVITIES_CATALOG.rest_bed_recovery!)).toBe(10);
    const invalid = { ...initial, story: { ...initial.story, home: 'unknown' } } as unknown as AthleteState;
    expect(parseAndVerifyEnvelope(serializeEnvelope(invalid, initial.lastTickAtMs)).state).toBeNull();
  });

  it('keeps a zero-cash route viable and enables a training-first routine without a match', () => {
    const initial = fresh();
    let state = { ...initial, readiness: { energy: 0, nutrition: 0, morale: 0, fatigue: 100 }, economy: { ...initial.economy, cashCents: 0 } };
    expect(moveHome(state, 'rental').state).toBe(state);
    state = afterActivity(afterActivity(afterActivity(state, 'rest_bed_recovery'), 'eat_pantry_bowl'), 'work_cafe_shift');
    expect(state.economy.cashCents).toBeGreaterThan(0);
    expect(state.economy.cashCents).toBeLessThan(5000);
    for (let n = 0; n < 3; n++) {
      state = afterActivity(afterActivity(afterActivity(state, 'rest_bed_recovery'), 'eat_pantry_bowl'), 'work_cafe_shift');
    }
    expect(availableRoutines(state).map(routine => routine.id)).toEqual(['workday']);
    const plannedShift = startRoutine(state, 'workday', state.lastTickAtMs);
    expect(plannedShift.error).toBeUndefined();
    expect(processClockTick(plannedShift.state, state.lastTickAtMs + 90000).story.completedWorkShifts).toBe(5);

    const installed = orderEquipment(initial, 'gear_mobility_kit', initial.lastTickAtMs).state;
    state = processClockTick(installed, initial.lastTickAtMs + 13000);
    for (let n = 0; n < 4; n++) state = afterActivity(state, 'train_wall_drills');
    expect(state.league.totalPlayed).toBe(0);
    expect(routinesUnlocked(state)).toBe(true);
    const schedule = startRoutine(state, 'technical', state.lastTickAtMs);
    expect(schedule.error).toBeUndefined();
    expect(schedule.state.activityQueue).toHaveLength(2);
    expect(processClockTick(schedule.state, state.lastTickAtMs + 90000).story.completedTrainingSessions).toBe(5);
  });

  it('earns coaching work through drills and league play without moving or winning a cup', () => {
    let state = fresh();
    expect(canStartActivity(state, 'work_club_clinic').allowed).toBe(false);
    for (let n = 0; n < 3; n++) {
      state = afterActivity(afterActivity(afterActivity(state, 'rest_bed_recovery'), 'eat_pantry_bowl'), 'train_wall_drills');
      const result = playLocalFixture(state, nextLocalFixture(state).id, state.lastTickAtMs, n);
      expect(result.error).toBeUndefined();
      state = result.state;
    }
    expect(homeId(state)).toBe('spare_room');
    for (let n = 0; n < 3 && state.skills.court_technique.level < 2; n++) {
      state = afterActivity(afterActivity(afterActivity(state, 'rest_bed_recovery'), 'eat_pantry_bowl'), 'train_wall_drills');
    }
    state = afterActivity(state, 'rest_bed_recovery');
    const coached = afterActivity(state, 'work_club_clinic');
    expect(coached.economy.cashCents - state.economy.cashCents).toBeGreaterThan(5000);
  });
});
