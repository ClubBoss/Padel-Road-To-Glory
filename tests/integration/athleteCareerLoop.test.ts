import { describe, expect, it } from 'vitest';
import {
  runCareerSimulation,
  runOfflineSixHourSimulation,
  runZeroCashRecoverySimulation,
} from '../../scripts/balance-sim';
import { equipOwnedItem, orderEquipment } from '../../src/core/delivery/delivery';
import {
  allocateAxisPoint,
  createInitialAthleteState,
  processClockTick,
  recordCourtPreviewVisit,
  selectPartner,
  startActivity,
} from '../../src/core/engine';

const T0 = 1_765_000_000_000;

describe('End-to-End Padel Athlete Career Integration', () => {
  it('completes a full starter career loop: shift -> training -> racket delivery -> swap -> partner -> court preview', () => {
    let state = createInitialAthleteState('cafe_runner', T0, 'Alex');

    // Spend starting axis point into permanent Control
    state = allocateAxisPoint(state, 'control').state;
    expect(state.axes.control).toBe(6);

    // Order Light Control racket while working a Cafe Shift
    const shift = startActivity(state, 'work_cafe_shift', T0);
    expect(shift.error).toBeUndefined();
    const order = orderEquipment(shift.state, 'racket_light_control', T0 + 1000);
    expect(order.error).toBeUndefined();

    // Advance 30s -> racket delivered & auto-equipped + shift completed
    state = processClockTick(order.state, T0 + 30_000);
    expect(state.ownedItemIds).toContain('racket_light_control');
    expect(state.equippedItems.racket).toBe('racket_light_control');
    expect(state.story.claimedGoalIds).toContain('goal_first_shift');
    expect(state.story.claimedGoalIds).toContain('goal_first_racket_or_gear');

    // Swap back to starter racket and back to Light Control cleanly
    state = equipOwnedItem(state, 'racket_starter').state;
    expect(state.equippedItems.racket).toBe('racket_starter');
    state = equipOwnedItem(state, 'racket_light_control').state;
    expect(state.equippedItems.racket).toBe('racket_light_control');

    // Complete technical wall drill + pair with Lucas + visit Court Preview
    state = startActivity(state, 'train_wall_drills', T0 + 31_000).state;
    state = processClockTick(state, T0 + 50_000);
    state = selectPartner(state, 'partner_lucas').state;
    state = recordCourtPreviewVisit(state);

    expect(state.story.claimedGoalIds).toContain('goal_first_training');
    expect(state.story.claimedGoalIds).toContain('goal_visit_court_pair');
  });

  it('passes deterministic multi-path balance, zero-cash recovery, and 6h offline simulations', () => {
    const controlSim = runCareerSimulation('it_control', 'club_intern', 'control_focus', 900);
    expect(controlSim.softlocked).toBe(false);
    expect(controlSim.minCashCents).toBeGreaterThanOrEqual(0);
    expect(controlSim.firstUpgradeSec).not.toBeNull();

    const zeroCash = runZeroCashRecoverySimulation();
    expect(zeroCash.recovered).toBe(true);

    const offline = runOfflineSixHourSimulation();
    expect(offline.ok).toBe(true);
    expect(offline.deliveryInstalled).toBe(true);
  });
});
