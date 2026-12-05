import { nextLocalFixture, playLocalFixture } from '../src/core/match/localLeague';
import { moveHome } from '../src/core/progression/housing';
import { startDevelopment } from '../src/core/progression/developmentPrograms';
import { canSignSponsorship, careerFans, signSponsorship } from '../src/core/progression/sponsorship';
import {
  ACTIVITIES_CATALOG,
  EQUIPMENT_CATALOG,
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
        const ordered = orderEquipment(state, itemId, nowMs);
        if (!ordered.error) {
          state = ordered.state;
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
      state.economy.cashCents > 0 &&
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

const DAY_MS = 86_400_000;
const schedules = [
  { name: 'steady-control', background: 'club_intern', every: 1, budgetSec: 300, program: 'placement', strategy: 'patient_defense', axis: 'control', racket: 'racket_light_control', firstHome: 'rental' },
  { name: 'weekend-power', background: 'weekend_recreational', every: 4, budgetSec: 600, program: 'attack', strategy: 'net_pressure', axis: 'power', racket: 'racket_heavy_power', firstHome: 'loft' },
  { name: 'short-footwork', background: 'cafe_runner', every: 2, budgetSec: 120, program: 'movement', strategy: 'balanced', axis: 'agility', racket: 'racket_balanced_hybrid', firstHome: 'rental' },
] as const;

export function runCalendarSimulations() {
  return schedules.flatMap(policy => [1, 7, 30, 90, 180].map(days => {
    let state = { ...createInitialAthleteState(policy.background, BASE_TS), careerStarted: true };
    let activeSeconds = 0;
    let activityStarts = 0;
    let minCashCents = state.economy.cashCents;
    let sponsorCents = 0;
    let winStreak = 0, lossStreak = 0, longestWin = 0, longestLoss = 0;
    let workouts = 0;
    if (policy.name === 'short-footwork') {
      state = { ...state, economy: { ...state.economy, cashCents: 0 } };
      minCashCents = 0;
    }
    for (let day = 0; day < days; day++) {
      if (day % policy.every !== 0) continue;
      let now = BASE_TS + day * DAY_MS;
      state = processClockTick(state, now, { recordOfflineSummaryIfSignificant: true });
      sponsorCents += state.offlineSummary?.toMs === now ? state.offlineSummary.sponsorCashCents ?? 0 : 0;
      const finish = now + policy.budgetSec * 1000;
      const activity = (id: string) => {
        const next = startActivity(state, id, now);
        const running = next.state.activeActivity;
        if (next.error || !running || running.endsAtMs > finish) return false;
        minCashCents = Math.min(minCashCents, next.state.economy.cashCents);
        activeSeconds += running.durationMs / 1000;
        activityStarts += 1;
        now = running.endsAtMs;
        state = processClockTick(next.state, now);
        return true;
      };
      while (now < finish) {
        const before = now;
        if (state.unspentAxisPoints) state = allocateAxisPoint(state, policy.axis).state;
        if (state.readiness.energy < 55 || state.readiness.fatigue > 32) activity('rest_bed_recovery');
        if (state.readiness.nutrition < 45) activity('eat_pantry_bowl');
        if (!state.ownedItemIds.includes(policy.racket)) state = orderEquipment(state, policy.racket, now).state;
        else if (state.economy.cashCents >= 18000) {
          state = moveHome(state, policy.firstHome).state;
          if (policy.name === 'steady-control') state = orderEquipment(state, 'desk_film_station', now).state;
          if (policy.name === 'weekend-power') state = orderEquipment(state, 'desk_tactics_board', now).state;
        }
        activity('work_cafe_shift');
        if (activity('train_wall_drills')) workouts += 1;
        const matchSeconds = 24;
        if (now + matchSeconds * 1000 <= finish) {
          const fixture = nextLocalFixture(state);
          const played = playLocalFixture(state, fixture.id, now, state.league.totalPlayed, policy.strategy);
          if (played.receipt) {
            state = played.state;
            now += matchSeconds * 1000;
            activeSeconds += matchSeconds;
            if (played.receipt.match.winner === 'player_pair') { winStreak += 1; lossStreak = 0; }
            else { lossStreak += 1; winStreak = 0; }
            longestWin = Math.max(longestWin, winStreak);
            longestLoss = Math.max(longestLoss, lossStreak);
          }
        }
        minCashCents = Math.min(minCashCents, state.economy.cashCents);
        if (now === before) break;
      }
      state = startDevelopment(state, policy.program, now);
      if (canSignSponsorship(state)) state = signSponsorship(state, now);
    }
    return { policy: policy.name, days, activeSeconds, activityStarts, minCashCents,
      cashCents: state.economy.cashCents, matches: state.league.totalPlayed, wins: state.league.totalWins,
      longestWin, longestLoss, fans: careerFans(state), sponsorCents, workouts, home: state.story.home,
      kit: state.equippedItems.racket, desk: state.equippedItems.desk };
  }));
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
        `  Softlocked: ${m.softlocked}`,
      ].join('\n'),
    );
  }
  console.log(
    `Zero-Cash Strained Recovery ($0 / 6 Energy / 88 Fatigue): recovered=${zeroCash.recovered}, endCash=${formatCashCents(zeroCash.endingCashCents)}, endEnergy=${zeroCash.endingEnergy}, endFatigue=${zeroCash.endingFatigue}`,
  );
  console.log(
    `6h Bounded Offline Return + Racket Delivery + Queue: ok=${offline6h.ok}, installed=${offline6h.deliveryInstalled}, summary=${offline6h.offlineSummaryPresent}, endCash=${formatCashCents(offline6h.endingCashCents)}`,
  );

  const calendar = runCalendarSimulations();
  for (const run of calendar) console.log('W14_CALENDAR', JSON.stringify(run));
  const paths = [controlPath, powerPath, agilityPath];
  const failed =
    paths.some(
      (p) =>
        p.softlocked ||
        p.minCashCents < 0 ||
        p.firstUpgradeSec === null ||
        p.unlockedFeatureCount < ALL_FEATURE_IDS.length,
    ) ||
    !zeroCash.recovered ||
    !offline6h.ok || calendar.some(run => run.minCashCents < 0 || run.activityStarts === 0 || run.matches === 0);

  if (failed) {
    console.error('Padel P00 balance simulation invariant check FAILED.');
    process.exit(1);
  }
  console.log('All P00 Padel deterministic progression, delivery & anti-softlock invariants PASSED.');
}
