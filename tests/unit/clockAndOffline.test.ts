import { describe, expect, it } from 'vitest';
import { FakeClock } from '../../src/adapters/clock/clock';
import { Mulberry32Rng, hashSeed } from '../../src/adapters/rng/prng';
import { orderEquipment } from '../../src/core/delivery/delivery';
import {
  createInitialAthleteState,
  enqueueActivity,
  processClockTick,
  startActivity,
} from '../../src/core/engine';
import { MAX_OFFLINE_ELAPSED_MS } from '../../src/core/types';

const T0 = 1_765_000_000_000;

describe('Injectable Clock, Deterministic RNG & Bounded Offline Progression', () => {
  it('produces identical Mulberry32Rng sequences for identical seeds', () => {
    const a = new Mulberry32Rng(hashSeed('padel-seed-42'));
    const b = new Mulberry32Rng(hashSeed('padel-seed-42'));
    for (let i = 0; i < 15; i += 1) {
      expect(a.next()).toBe(b.next());
    }
  });

  it('safely ignores clock rollbacks without corrupting state', () => {
    const clock = new FakeClock(T0);
    let state = createInitialAthleteState('cafe_runner', clock.now(), 'Alex');
    state = startActivity(state, 'work_cafe_shift', clock.now()).state;

    clock.advance(5_000);
    state = processClockTick(state, clock.now());
    const snapBeforeRollback = state;

    // Roll clock backwards
    const afterRollback = processClockTick(state, T0 - 60_000);
    expect(afterRollback).toBe(snapBeforeRollback);
  });

  it('processes deliveries, active activity completion, and queued start in strict chronological order', () => {
    const clock = new FakeClock(T0);
    let state = createInitialAthleteState('cafe_runner', clock.now(), 'Alex');

    // Order Brisa Feather Control racket (12s delivery)
    const ord = orderEquipment(state, 'racket_light_control', clock.now());
    expect(ord.error).toBeUndefined();
    state = ord.state;

    // Start 24s Cafe Shift and queue 16s Wall Drills
    state = startActivity(state, 'work_cafe_shift', clock.now()).state;
    state = enqueueActivity(state, 'train_wall_drills', clock.now()).state;

    // Jump forward 30s -> delivery arrived at 12s, shift finished at 24s, Wall Drills started at 24s (still running at 30s!)
    clock.advanceBy(30_000);
    state = processClockTick(state, clock.now());

    expect(state.ownedItemIds).toContain('racket_light_control');
    expect(state.equippedItems.racket).toBe('racket_light_control');
    expect(state.story.completedWorkShifts).toBe(1);
    expect(state.activeActivity?.activityId).toBe('train_wall_drills');
    expect(state.lastActivityReceipt?.queuedNextActivityName).toBe('Solo Wall Rally Drills');
  });

  it('caps offline progression at 8 hours and generates truthful welcome-back summary', () => {
    const clock = new FakeClock(T0);
    let state = createInitialAthleteState('cafe_runner', clock.now(), 'Alex');
    state = startActivity(state, 'work_cafe_shift', clock.now()).state;

    // Jump 24 hours offline (exceeds 8h cap)
    const twentyFourHoursMs = 24 * 60 * 60 * 1000;
    clock.advanceBy(twentyFourHoursMs);
    state = processClockTick(state, clock.now(), { recordOfflineSummaryIfSignificant: true });

    expect(state.offlineSummary).not.toBeNull();
    expect(state.offlineSummary?.wasCapped).toBe(true);
    expect(state.offlineSummary?.cappedMs).toBe(MAX_OFFLINE_ELAPSED_MS);
    expect(state.offlineSummary?.activitiesCompleted).toContain('Corner Cafe Shift');
  });
});
