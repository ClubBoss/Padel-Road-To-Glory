import { describe, expect, it } from 'vitest';
import { createInitialAthleteState, processClockTick } from '../../src/core/engine';
import { canPlayLocalFixture, nextLocalFixture } from '../../src/core/match/localLeague';
import { quickRecoveryPlan, startQuickRecovery } from '../../src/core/progression/preparation';
import { parseAndVerifyEnvelope, serializeEnvelope } from '../../src/adapters/storage/saveStorage';

const T0 = 1_765_000_000_000;

describe('W16 Cozy 1-tap quick recovery', () => {
  it('is available from Match 0 whenever readiness is strained, spends $0, and restores match eligibility deterministically', () => {
    const base = { ...createInitialAthleteState('cafe_runner', T0, 'Alex'), careerStarted: true };
    const tired = {
      ...base,
      economy: { ...base.economy, cashCents: 0 },
      readiness: { energy: 14, nutrition: 12, morale: 45, fatigue: 74 },
    };

    expect(tired.league.totalPlayed).toBe(0);
    expect(canPlayLocalFixture(tired, nextLocalFixture(tired).id)).toBeDefined();

    const plan = quickRecoveryPlan(tired, T0);
    expect(plan).toBeDefined();
    expect(plan!.activities.length).toBeGreaterThanOrEqual(2);
    expect(plan!.activities.length).toBeLessThanOrEqual(3);

    const started = startQuickRecovery(tired, T0);
    expect(started.error).toBeUndefined();
    expect(started.state.activeActivity).not.toBeNull();

    // Round-trip save envelope compatibility
    const loaded = parseAndVerifyEnvelope(serializeEnvelope(started.state, T0)).state!;
    const settled = processClockTick(loaded, T0 + plan!.seconds * 1000);

    expect(settled.activeActivity).toBeNull();
    expect(settled.activityQueue).toHaveLength(0);
    expect(settled.economy.cashCents).toBe(0);
    expect(settled.readiness).toEqual(plan!.readiness);
    expect(canPlayLocalFixture(settled, nextLocalFixture(settled).id)).toBeUndefined();
  });

  it('returns undefined when already fresh or while another activity is running', () => {
    const fresh = { ...createInitialAthleteState('cafe_runner', T0, 'Alex'), careerStarted: true };
    expect(quickRecoveryPlan(fresh, T0)).toBeUndefined();

    const tired = {
      ...fresh,
      readiness: { energy: 18, nutrition: 18, morale: 50, fatigue: 72 },
    };
    const started = startQuickRecovery(tired, T0);
    expect(quickRecoveryPlan(started.state, T0)).toBeUndefined();
    expect(startQuickRecovery(started.state, T0).error).toBeDefined();
  });
});
