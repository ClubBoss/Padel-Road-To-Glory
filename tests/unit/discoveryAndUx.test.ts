import { describe, expect, it } from 'vitest';
import {
  ALL_FEATURE_IDS,
  getUnlockedNavTabs,
  setGuidanceSkipped,
} from '../../src/core/discovery/discovery';
import {
  selectBusyManagementRecommendations,
  selectIdleAlternatives,
  selectPrimaryRecommendation,
} from '../../src/core/discovery/recommendation';
import {
  createInitialAthleteState,
  processClockTick,
  startActivity,
} from '../../src/core/engine';
import {
  getNextImprovementPreview,
  previewEquipmentInstall,
} from '../../src/core/progression/effects';

const T0 = 1_765_000_000_000;

describe('Progressive Discovery, Busy Agency & Exact Upgrade Previews', () => {
  it('keeps Minute-0 calm with hidden BottomNav and unlocks tabs monotonically without shifting Home', () => {
    let state = createInitialAthleteState('cafe_runner', T0, 'Alex');
    expect(getUnlockedNavTabs(state)).toEqual([]);

    // Complete first work shift -> Town unlocks, Home stays first
    state = startActivity(state, 'work_cafe_shift', T0).state;
    state = processClockTick(state, T0 + 25_000);
    expect(getUnlockedNavTabs(state)).toEqual(['home', 'town']);

    // Complete first training drill -> Court & Athlete unlock, Home stays first
    state = startActivity(state, 'train_wall_drills', T0 + 26_000).state;
    state = processClockTick(state, T0 + 45_000);
    expect(getUnlockedNavTabs(state)).toEqual(['home', 'town', 'court', 'athlete']);

    // Skip guidance opens all features immediately
    const fresh = createInitialAthleteState('club_intern', T0, 'Alex');
    const skipped = setGuidanceSkipped(fresh, true);
    expect(skipped.discovery.unlockedIds.length).toBe(ALL_FEATURE_IDS.length);
    expect(getUnlockedNavTabs(skipped)).toEqual(['home', 'town', 'court', 'athlete']);
  });

  it('provides contextual next action and guarantees >= 3 distinct busy management options', () => {
    let state = createInitialAthleteState('cafe_runner', T0, 'Alex');
    const rec0 = selectPrimaryRecommendation(state, T0);
    expect(rec0.id).toBe('first_wall_drills');

    state = startActivity(state, 'train_wall_drills', T0).state;
    const busyOpts = selectBusyManagementRecommendations(state);
    expect(busyOpts.length).toBeGreaterThanOrEqual(3);
    const ids = new Set(busyOpts.map((o) => o.id));
    expect(ids.size).toBe(busyOpts.length);
  });

  it('offers real alternatives at minute zero and includes practice once the court is unlocked', () => {
    const state = createInitialAthleteState('cafe_runner', T0);
    const primary = selectPrimaryRecommendation(state, T0);
    const alternatives = selectIdleAlternatives(state, primary);
    expect(alternatives.length).toBe(2);
    expect(alternatives.every(a => a.command.type === 'start_activity' && a.command.activityId !== 'train_wall_drills')).toBe(true);
    const free = { ...state, discovery: { ...state.discovery, guidanceSkipped: true } };
    expect(selectIdleAlternatives(free, selectPrimaryRecommendation(free, T0)).some(a => a.id === 'practice')).toBe(true);
    const busy = startActivity(state, 'work_cafe_shift', T0).state;
    expect(selectIdleAlternatives(busy, selectPrimaryRecommendation(busy, T0))).toEqual([]);
  });

  it('computes truthful before/after trade-off diffs for specialized rackets and home gear', () => {
    const state = createInitialAthleteState('cafe_runner', T0, 'Alex');
    const heavyDiff = previewEquipmentInstall(state, 'racket_heavy_power');
    const powerLine = heavyDiff.find((l) => l.label === 'Power feel');
    const controlLine = heavyDiff.find((l) => l.label === 'Control feel');
    expect(powerLine?.deltaDisplay).toBe('+14');
    expect(powerLine?.isTradeoffNegative).toBe(false);
    expect(controlLine?.deltaDisplay).toBe('-6');
    expect(controlLine?.isTradeoffNegative).toBe(true);

    const nextPreview = getNextImprovementPreview(state);
    expect(nextPreview).not.toBeNull();
    expect(nextPreview?.effectLines.length).toBeGreaterThan(0);
  });
});
