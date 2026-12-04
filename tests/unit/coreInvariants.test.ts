import { describe, expect, it } from 'vitest';
import { PROTECTED_LIVING_EXPENSES_CENTS } from '../../src/content/catalogs/gameCatalog';
import {
  canAffordOrdinaryPurchase,
  createInitialLedger,
  creditCash,
  debitCash,
} from '../../src/core/economy/ledger';
import {
  clearActivityQueue,
  createInitialAthleteState,
  enqueueActivity,
  processClockTick,
  replaceQueuedActivity,
  startActivity,
  stopActiveActivity,
} from '../../src/core/engine';

const T0 = 1_765_000_000_000;

describe('Core Financial Ledger & Activity Invariants', () => {
  it('enforces integer cents, idempotent transactions, and $50 protected living reserve', () => {
    let ledger = createInitialLedger(10_000); // $100
    expect(canAffordOrdinaryPurchase(ledger, 5000, true).allowed).toBe(true);
    expect(canAffordOrdinaryPurchase(ledger, 5100, true).allowed).toBe(false);

    const d1 = debitCash(ledger, 4000, 'tx_1', true);
    expect(d1.applied).toBe(true);
    expect(d1.ledger.cashCents).toBe(6000);

    // Duplicate debit txId is strictly ignored
    const dDup = debitCash(d1.ledger, 4000, 'tx_1', true);
    expect(dDup.applied).toBe(false);
    expect(dDup.ledger.cashCents).toBe(6000);

    // Credit idempotency
    const c1 = creditCash(d1.ledger, 2500, 'tx_pay_1');
    const cDup = creditCash(c1.ledger, 2500, 'tx_pay_1');
    expect(c1.applied).toBe(true);
    expect(cDup.applied).toBe(false);
    expect(cDup.ledger.cashCents).toBe(8500);
    expect(cDup.ledger.protectedLivingCents).toBe(PROTECTED_LIVING_EXPENSES_CENTS);
  });

  it('enforces single main athlete activity and settles discrete units truthfully on Stop', () => {
    let state = createInitialAthleteState('cafe_runner', T0, 'Alex');
    const started = startActivity(state, 'work_cafe_shift', T0);
    expect(started.error).toBeUndefined();
    state = started.state;

    // Cannot start a second simultaneous activity
    const second = startActivity(state, 'train_wall_drills', T0 + 1000);
    expect(second.error).toBeTruthy();

    // Halfway through 24s (4 discrete units) -> 2/4 units credited truthfully
    const stopped = stopActiveActivity(state, T0 + 12_000);
    expect(stopped.receipt).toBeDefined();
    expect(stopped.receipt?.completedUnits).toBe(2);
    expect(stopped.receipt?.totalUnits).toBe(4);
    expect(stopped.receipt?.wasPartial).toBe(true);
    expect(stopped.receipt?.cashEarnedCents).toBe(Math.floor((state.activeActivity!.rewardCentsTotal * 2) / 4));
    expect(stopped.state.activeActivity).toBeNull();
  });

  it('supports bounded Up Next queue (max 2), slot replacement, and truthful revalidation', () => {
    let state = createInitialAthleteState('cafe_runner', T0, 'Alex');
    state = startActivity(state, 'work_cafe_shift', T0).state;

    const q1 = enqueueActivity(state, 'train_wall_drills', T0 + 1000);
    expect(q1.error).toBeUndefined();
    const q2 = enqueueActivity(q1.state, 'rest_bed_recovery', T0 + 2000);
    expect(q2.error).toBeUndefined();
    const q3 = enqueueActivity(q2.state, 'train_park_run', T0 + 3000);
    expect(q3.error).toBeTruthy();

    const replaced = replaceQueuedActivity(q2.state, 1, 'train_park_run', T0 + 4000);
    expect(replaced.error).toBeUndefined();
    expect(replaced.state.activityQueue[1]?.activityId).toBe('train_park_run');

    // Force energy too low so queued drill fails revalidation truthfully upon auto-start
    const drained = {
      ...clearActivityQueue(replaced.state),
      readiness: { ...replaced.state.readiness, energy: 2 },
    };
    const queuedLow = enqueueActivity(drained, 'train_explosive_gym', T0 + 5000).state;
    const ticked = processClockTick(queuedLow, T0 + 25_000);
    expect(ticked.activeActivity).toBeNull();
    expect(ticked.stoppedQueueNotice).not.toBeNull();
    expect(ticked.stoppedQueueNotice?.activityId).toBe('train_explosive_gym');
  });

  it('guarantees zero-cash strained recovery without softlocking', () => {
    let state = createInitialAthleteState('club_intern', T0, 'Alex');
    state = {
      ...state,
      economy: { ...state.economy, cashCents: 0 },
      readiness: { energy: 0, nutrition: 0, morale: 10, fatigue: 98 },
    };

    const rest = startActivity(state, 'rest_bed_recovery', T0);
    expect(rest.error).toBeUndefined();
    state = processClockTick(rest.state, T0 + 15_000);
    expect(state.readiness.energy).toBeGreaterThan(30);
    expect(state.readiness.fatigue).toBeLessThan(80);

    const meal = startActivity(state, 'eat_pantry_bowl', T0 + 16_000);
    expect(meal.error).toBeUndefined();
    state = processClockTick(meal.state, T0 + 28_000);
    expect(state.readiness.nutrition).toBeGreaterThan(30);

    const shift = startActivity(state, 'work_courier_run', T0 + 30_000);
    expect(shift.error).toBeUndefined();
    state = processClockTick(shift.state, T0 + 50_000);
    expect(state.economy.cashCents).toBeGreaterThan(0);
  });
});
