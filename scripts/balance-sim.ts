import {
  ACTIVITIES_CATALOG,
  EQUIPMENT_CATALOG,
  PROTECTED_LIVING_EXPENSES_CENTS,
} from '../src/content/catalogs/gameCatalog';
import { canOrderEquipment, orderEquipment } from '../src/core/delivery/delivery';
import { ALL_FEATURE_IDS, setGuidanceSkipped, syncDiscoveryState } from '../src/core/discovery/discovery';
import { formatCashCents } from '../src/core/economy/ledger';
import {
  allocateAxisPoint,
  canStartActivity,
  createInitialAthleteState,
  enqueueActivity,
  processClockTick,
  recordCourtPreviewVisit,
  startActivity,
} from '../src/core/engine';
import type { AthleteState, BackgroundId } from '../src/core/types';

export interface SimPathMetrics {
  pathId: string;
  backgroundId: BackgroundId;
  simulatedMinutes: number;
  startingCashCents: number;
  endingCashCents: number;
  minCashCents: number;
  careerLevel: number;
  reputation: number;
  courtTechniqueLevel: number;
  unlockedProShopJob: boolean;
  unlockedFeatureCount: number;
  firstUpgradeSec: number | null;
  upgradedItemsOwned: string[];
  goalsClaimed: string[];
  protectedReserveBreached: boolean;
  softlocked: boolean;
}

const BASE_TS = 1_765_000_000_000;

export function runCareerSimulation(
  pathId: string,
  backgroundId: BackgroundId,
  strategy: 'control_focus' | 'power_focus' | 'agility_skipped_guidance',
  durationSec = 1200, // 20 minutes
): SimPathMetrics {
  let state = createInitialAthleteState(backgroundId, BASE_TS, 'Alex');
  state = { ...state, careerStarted: true };

  if (strategy === 'agility_skipped_guidance') {
    state = setGuidanceSkipped(state, true);
    const meal = startActivity(state, 'eat_pantry_bowl', BASE_TS);
    if (!meal.error) state = meal.state;
  } else {
    state = allocateAxisPoint(state, strategy === 'control_focus' ? 'control' : 'power').state;
  }

  const startingCashCents = state.economy.cashCents;
  let minCashCents = startingCashCents;
  let firstUpgradeSec: number | null = null;
  let protectedReserveBreached = false;
  let idleTicksInRow = 0;
  let softlocked = false;
  let visitedCourt = false;

  const desiredUpgrades =
    strategy === 'control_focus'
      ? ['gear_mobility_kit', 'racket_light_control', 'desk_tactics_board', 'bed_recovery_daybed']
      : strategy === 'power_focus'
        ? ['gear_mobility_kit', 'racket_heavy_power', 'bed_recovery_daybed', 'desk_tactics_board']
        : ['gear_mobility_kit', 'racket_balanced_hybrid', 'bed_recovery_daybed'];

  for (let sec = 1; sec <= durationSec; sec += 1) {
    const nowMs = BASE_TS + sec * 1000;
    state = processClockTick(state, nowMs);

    if (state.economy.cashCents < minCashCents) {
      minCashCents = state.economy.cashCents;
    }

    if (
      firstUpgradeSec === null &&
      state.ownedItemIds.some((id) => (EQUIPMENT_CATALOG[id]?.tier ?? 1) >= 2)
    ) {
      firstUpgradeSec = sec;
    }

    if (!visitedCourt && state.story.completedTrainingSessions >= 1) {
      state = recordCourtPreviewVisit(state);
      visitedCourt = true;
    }

    if (state.unspentAxisPoints > 0) {
      const target =
        strategy === 'control_focus'
          ? 'control'
          : strategy === 'power_focus'
            ? 'power'
            : 'agility';
      state = allocateAxisPoint(state, target).state;
    }

    for (const itemId of desiredUpgrades) {
      if (canOrderEquipment(state, itemId).allowed) {
        const before = state.economy.cashCents;
        const ordered = orderEquipment(state, itemId, nowMs);
        if (!ordered.error) {
          state = ordered.state;
          if (
            state.economy.cashCents < PROTECTED_LIVING_EXPENSES_CENTS &&
            before >= PROTECTED_LIVING_EXPENSES_CENTS
          ) {
            protectedReserveBreached = true;
          }
          break;
        }
      }
    }

    if (!state.activeActivity) {
      let acted = false;
      if (state.readiness.energy < 24) {
        const res = startActivity(state, 'rest_bed_recovery', nowMs);
        if (!res.error) {
          state = res.state;
          acted = true;
        }
      } else if (state.readiness.fatigue >= 62) {
        const res = startActivity(state, 'rest_stretch_walk', nowMs);
        if (!res.error) {
          state = res.state;
          acted = true;
        }
      } else if (state.readiness.nutrition < 28) {
        const res = startActivity(state, 'eat_pantry_bowl', nowMs);
        if (!res.error) {
          state = res.state;
          acted = true;
        }
      }

      if (!acted) {
        const candidates =
          strategy === 'control_focus'
            ? state.story.completedWorkShifts <= state.story.completedTrainingSessions
              ? ['work_proshop_desk', 'work_cafe_shift', 'train_wall_drills']
              : ['train_wall_drills', 'train_bandeja_clinic', 'work_cafe_shift']
            : strategy === 'power_focus'
              ? state.story.completedWorkShifts <= state.story.completedTrainingSessions
                ? ['work_proshop_desk', 'work_cafe_shift', 'work_courier_run']
                : ['train_strength_circuit', 'train_wall_drills', 'train_explosive_gym']
              : state.story.completedWorkShifts <= state.story.completedTrainingSessions
                ? ['work_courier_run', 'work_cafe_shift']
                : ['train_park_run', 'train_wall_drills'];

        for (const id of candidates) {
          if (canStartActivity(state, id).allowed) {
            const res = startActivity(state, id, nowMs);
            if (!res.error) {
              state = res.state;
              acted = true;
              break;
            }
          }
        }
      }

      if (!acted) {
        idleTicksInRow += 1;
        if (idleTicksInRow > 20) {
          softlocked = true;
          break;
        }
      } else {
        idleTicksInRow = 0;
      }
    } else {
      idleTicksInRow = 0;
    }
  }

  const discovery = syncDiscoveryState(state);

  return {
    pathId,
    backgroundId,
    simulatedMinutes: Number((durationSec / 60).toFixed(1)),
    startingCashCents,
    endingCashCents: state.economy.cashCents,
    minCashCents,
    careerLevel: state.careerLevel,
    reputation: state.reputation,
    courtTechniqueLevel: state.skills.court_technique.level,
    unlockedProShopJob: canStartActivity(
      {
        ...state,
        activeActivity: null,
        readiness: { ...state.readiness, energy: 80, fatigue: 10 },
      },
      'work_proshop_desk',
    ).allowed,
    unlockedFeatureCount: discovery.unlockedIds.length,
    firstUpgradeSec,
    upgradedItemsOwned: state.ownedItemIds.filter((id) => (EQUIPMENT_CATALOG[id]?.tier ?? 1) >= 2),
    goalsClaimed: [...state.story.claimedGoalIds],
    protectedReserveBreached,
    softlocked,
  };
}

export function runZeroCashRecoverySimulation(): {
  recovered: boolean;
  endingCashCents: number;
  endingEnergy: number;
  endingFatigue: number;
} {
  let state: AthleteState = createInitialAthleteState('club_intern', BASE_TS, 'Alex');
  state = {
    ...state,
    careerStarted: true,
    readiness: { energy: 6, nutrition: 14, morale: 25, fatigue: 88 },
    economy: { ...state.economy, cashCents: 0, committedCents: 0 },
  };

  let nowMs = BASE_TS;
  const plan = [
    'rest_bed_recovery',
    'rest_stretch_walk',
    'eat_pantry_bowl',
    'work_courier_run',
    'rest_bed_recovery',
    'work_cafe_shift',
    'train_wall_drills',
  ];

  for (const actId of plan) {
    const def = ACTIVITIES_CATALOG[actId]!;
    const res = startActivity(state, actId, nowMs);
    if (res.error) {
      return {
        recovered: false,
        endingCashCents: state.economy.cashCents,
        endingEnergy: state.readiness.energy,
        endingFatigue: state.readiness.fatigue,
      };
    }
    state = res.state;
    nowMs += (def.durationSec + 1) * 1000;
    state = processClockTick(state, nowMs);
  }

  return {
    recovered:
      state.economy.cashCents >= 5000 &&
      state.readiness.energy >= 25 &&
      state.readiness.fatigue < 60,
    endingCashCents: state.economy.cashCents,
    endingEnergy: state.readiness.energy,
    endingFatigue: state.readiness.fatigue,
  };
}

export function runOfflineSixHourSimulation(): {
  ok: boolean;
  deliveryInstalled: boolean;
  offlineSummaryPresent: boolean;
  endingCashCents: number;
} {
  let state = createInitialAthleteState('cafe_runner', BASE_TS, 'Alex');
  state = { ...state, careerStarted: true };
  const ordered = orderEquipment(state, 'racket_light_control', BASE_TS);
  if (ordered.error) {
    return {
      ok: false,
      deliveryInstalled: false,
      offlineSummaryPresent: false,
      endingCashCents: state.economy.cashCents,
    };
  }
  const started = startActivity(ordered.state, 'work_cafe_shift', BASE_TS + 1000);
  if (started.error) {
    return {
      ok: false,
      deliveryInstalled: false,
      offlineSummaryPresent: false,
      endingCashCents: ordered.state.economy.cashCents,
    };
  }
  const queued = enqueueActivity(started.state, 'train_wall_drills', BASE_TS + 2000);
  const sixHoursLater = BASE_TS + 6 * 60 * 60 * 1000;
  const resumed = processClockTick(queued.state, sixHoursLater, {
    recordOfflineSummaryIfSignificant: true,
  });

  const deliveryInstalled =
    resumed.ownedItemIds.includes('racket_light_control') &&
    resumed.equippedItems.racket === 'racket_light_control';

  return {
    ok:
      deliveryInstalled &&
      Boolean(resumed.offlineSummary) &&
      resumed.story.completedWorkShifts >= 1 &&
      resumed.story.completedTrainingSessions >= 1,
    deliveryInstalled,
    offlineSummaryPresent: Boolean(resumed.offlineSummary),
    endingCashCents: resumed.economy.cashCents,
  };
}

const isCli =
  typeof process !== 'undefined' &&
  process.argv[1] &&
  process.argv[1].endsWith('balance-sim.ts');

if (isCli) {
  const controlPath = runCareerSimulation('club_intern_control', 'club_intern', 'control_focus', 1200);
  const powerPath = runCareerSimulation('heavy_hitter_power', 'weekend_recreational', 'power_focus', 1200);
  const agilityPath = runCareerSimulation(
    'cafe_runner_agility_skip',
    'cafe_runner',
    'agility_skipped_guidance',
    1200,
  );
  const zeroCash = runZeroCashRecoverySimulation();
  const offline6h = runOfflineSixHourSimulation();

  console.log('=== Padel: Road to Glory (P00) Deterministic Balance & Anti-Softlock Simulation ===');
  for (const m of [controlPath, powerPath, agilityPath]) {
    console.log(
      [
        `Path: ${m.pathId} (${m.backgroundId}, ${m.simulatedMinutes}m)`,
        `  Cash: ${formatCashCents(m.startingCashCents)} -> ${formatCashCents(m.endingCashCents)} (min ${formatCashCents(m.minCashCents)})`,
        `  Career Lv ${m.careerLevel} | Rep ${m.reputation} | Court Tech Lv ${m.courtTechniqueLevel} | Pro-Shop Job: ${m.unlockedProShopJob ? 'UNLOCKED' : 'LOCKED'}`,
        `  Discovery: ${m.unlockedFeatureCount}/${ALL_FEATURE_IDS.length} | First Upgrade: ${m.firstUpgradeSec !== null ? `${m.firstUpgradeSec}s` : 'none'}`,
        `  Upgrades Owned (${m.upgradedItemsOwned.length}): ${m.upgradedItemsOwned.join(', ')}`,
        `  Goals Claimed (${m.goalsClaimed.length}): ${m.goalsClaimed.join(', ')}`,
        `  Reserve Breached: ${m.protectedReserveBreached} | Softlocked: ${m.softlocked}`,
      ].join('\n'),
    );
  }
  console.log(
    `Zero-Cash Strained Recovery ($0 / 6 Energy / 88 Fatigue): recovered=${zeroCash.recovered}, endCash=${formatCashCents(zeroCash.endingCashCents)}, endEnergy=${zeroCash.endingEnergy}, endFatigue=${zeroCash.endingFatigue}`,
  );
  console.log(
    `6h Bounded Offline Return + Racket Delivery + Queue: ok=${offline6h.ok}, installed=${offline6h.deliveryInstalled}, summary=${offline6h.offlineSummaryPresent}, endCash=${formatCashCents(offline6h.endingCashCents)}`,
  );

  const paths = [controlPath, powerPath, agilityPath];
  const failed =
    paths.some(
      (p) =>
        p.softlocked ||
        p.protectedReserveBreached ||
        p.firstUpgradeSec === null ||
        p.unlockedFeatureCount < ALL_FEATURE_IDS.length,
    ) ||
    !zeroCash.recovered ||
    !offline6h.ok;

  if (failed) {
    console.error('Padel P00 balance simulation invariant check FAILED.');
    process.exit(1);
  }
  console.log('All P00 Padel deterministic progression, delivery & anti-softlock invariants PASSED.');
}
