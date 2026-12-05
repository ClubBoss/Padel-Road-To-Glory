/**
 * W16 Comparative Gameplay Audit Script
 * Compares Baseline W15 loop policy (work-first opening + manual 1-by-1 recovery chores before Match 3)
 * against W16 Cozy loop policy (padel-first opening + 1-tap Freshen Up recovery + match-centered pacing)
 * across 5m, 15m, and 30m fresh and established careers.
 *
 * All metrics are produced directly by the real deterministic game engine.
 */
import {
  allocateAxisPoint,
  canStartActivity,
  createInitialAthleteState,
  processClockTick,
  startActivity,
} from '../src/core/engine';
import { orderEquipment } from '../src/core/delivery/delivery';
import { isFeatureUnlocked } from '../src/core/discovery/discovery';
import { getNextImprovementPreview } from '../src/core/progression/effects';
import {
  canPlayLocalFixture,
  needsSeasonPreparation,
  nextLocalFixture,
  playLocalFixture,
} from '../src/core/match/localLeague';
import {
  preparationPlan,
  quickRecoveryPlan,
  startPreparationPlan,
  startQuickRecovery,
} from '../src/core/progression/preparation';
import type { AthleteState, PrimaryAxisId } from '../src/core/types';

type Policy = 'baseline_w15' | 'cozy_w16';

interface SessionMetrics {
  policy: Policy;
  durationMin: number;
  startKind: 'fresh' | 'established';
  timeToFirstPadelSec: number | null;
  timeToFirstMatchSec: number | null;
  timeToFirstImprovementSec: number | null;
  matchesPlayed: number;
  matchesWon: number;
  maintenanceTaps: number;
  workTaps: number;
  meaningfulDecisions: number;
  sportingActiveSec: number;
  maintenanceAndWorkSec: number;
  upgradesBought: number;
  finalLevel: number;
  finalRating: number;
  cashCents: number;
}

const T0 = 1_765_000_000_000;

function pickBestAxis(state: AthleteState): PrimaryAxisId {
  const entries: [PrimaryAxisId, number][] = [
    ['control', state.axes.control],
    ['agility', state.axes.agility],
    ['power', state.axes.power],
  ];
  entries.sort((a, b) => a[1] - b[1]);
  return entries[0]![0];
}

function buildEstablishedSeed(): AthleteState {
  let now = T0;
  let s: AthleteState = {
    ...createInitialAthleteState('cafe_runner', now, 'Alex'),
    careerStarted: true,
  };
  // Advance cleanly through 3 matches + 2 drills + 2 shifts
  const setup = ['train_wall_drills', 'work_cafe_shift', 'train_park_run'];
  for (const id of setup) {
    const res = startActivity(s, id, now);
    if (res.state.activeActivity) {
      now = res.state.activeActivity.endsAtMs;
      s = processClockTick(res.state, now);
    }
  }
  for (let i = 0; i < 3; i++) {
    s = { ...s, readiness: { energy: 85, nutrition: 80, morale: 80, fatigue: 10 } };
    const fix = nextLocalFixture(s);
    const r = playLocalFixture(s, fix.id, now, fix.ordinal, 'balanced');
    s = r.state;
    now += 45_000;
  }
  return s;
}

function simulateSession(
  policy: Policy,
  durationMin: number,
  startKind: 'fresh' | 'established',
): SessionMetrics {
  const startState =
    startKind === 'fresh'
      ? { ...createInitialAthleteState('cafe_runner', T0, 'Alex'), careerStarted: true }
      : buildEstablishedSeed();

  let now = startState.lastTickAtMs;
  const startNow = now;
  const endNow = startNow + durationMin * 60_000;
  let state = startState;

  let timeToFirstPadelSec: number | null = null;
  let timeToFirstMatchSec: number | null = null;
  let timeToFirstImprovementSec: number | null = null;
  let matchesPlayed = 0;
  let matchesWon = 0;
  let maintenanceTaps = 0;
  let workTaps = 0;
  let meaningfulDecisions = 0;
  let sportingActiveSec = 0;
  let maintenanceAndWorkSec = 0;
  let upgradesBought = 0;

  while (now < endNow) {
    state = processClockTick(state, now);

    // Spend earned attribute points immediately (meaningful athlete decision)
    while (state.unspentAxisPoints > 0 && isFeatureUnlocked(state, 'athlete_sheet')) {
      const axis = pickBestAxis(state);
      const alloc = allocateAxisPoint(state, axis);
      if (alloc.error) break;
      state = alloc.state;
      meaningfulDecisions++;
      if (timeToFirstImprovementSec === null) {
        timeToFirstImprovementSec = Math.round((now - startNow) / 1000);
      }
    }

    // Buy affordable upgrade (meaningful career decision)
    const upgrade = getNextImprovementPreview(state);
    if (upgrade && upgrade.canOrderNow) {
      const ord = orderEquipment(state, upgrade.item.id, now, true);
      if (!ord.error) {
        state = ord.state;
        upgradesBought++;
        meaningfulDecisions++;
        if (timeToFirstImprovementSec === null) {
          timeToFirstImprovementSec = Math.round((now - startNow) / 1000);
        }
      }
    }

    // Wait for running activity / queued sequence to finish
    if (state.activeActivity) {
      const stepEnd = Math.min(endNow, state.activeActivity.endsAtMs);
      const sec = Math.max(0, (stepEnd - now) / 1000);
      const id = state.activeActivity.activityId;
      if (id.startsWith('train_')) {
        sportingActiveSec += sec;
      } else {
        maintenanceAndWorkSec += sec;
      }
      now = stepEnd;
      state = processClockTick(state, now);
      continue;
    }

    // Minute-0 policy difference:
    // Baseline W15 followed primary recommendation -> Cafe Shift first, then Wall Drills -> Court.
    // Cozy W16 invites immediate Wall Drills -> Court right away!
    if (
      policy === 'baseline_w15' &&
      state.story.completedWorkShifts === 0 &&
      state.story.completedTrainingSessions === 0 &&
      state.league.totalPlayed === 0
    ) {
      const started = startActivity(state, 'work_cafe_shift', now);
      if (!started.error) {
        state = started.state;
        workTaps++;
        continue;
      }
    }

    if (
      !isFeatureUnlocked(state, 'court_preview') &&
      canStartActivity(state, 'train_wall_drills').allowed
    ) {
      const started = startActivity(state, 'train_wall_drills', now);
      if (!started.error) {
        state = started.state;
        meaningfulDecisions++;
        if (timeToFirstPadelSec === null) {
          timeToFirstPadelSec = Math.round((now - startNow) / 1000);
        }
        continue;
      }
    }

    // Try playing next career fixture when unlocked and ready
    if (isFeatureUnlocked(state, 'court_preview')) {
      const fix = nextLocalFixture(state);
      const blocker = canPlayLocalFixture(state, fix.id);
      if (!blocker) {
        const plan =
          state.axes.control >= state.axes.power ? 'patient_defense' : 'net_pressure';
        const played = playLocalFixture(state, fix.id, now, fix.ordinal, plan);
        if (played.receipt) {
          state = played.state;
          matchesPlayed++;
          if (played.receipt.match.winner === 'player_pair') matchesWon++;
          meaningfulDecisions++; // match entry + changeover tactical call
          if (timeToFirstMatchSec === null) {
            timeToFirstMatchSec = Math.round((now - startNow) / 1000);
          }
          if (timeToFirstPadelSec === null) {
            timeToFirstPadelSec = Math.round((now - startNow) / 1000);
          }
          // Realistic 35s watch & changeover time per short set
          const matchWatchSec = Math.min(35, Math.max(0, (endNow - now) / 1000));
          sportingActiveSec += matchWatchSec;
          now += matchWatchSec * 1000;
          continue;
        }
      }

      // Needs 1 season training drill
      if (needsSeasonPreparation(state)) {
        const drillId =
          state.axes.control <= state.axes.power ? 'train_wall_drills' : 'train_strength_circuit';
        if (canStartActivity(state, drillId).allowed) {
          const started = startActivity(state, drillId, now);
          if (!started.error) {
            state = started.state;
            meaningfulDecisions++;
            if (timeToFirstPadelSec === null) {
              timeToFirstPadelSec = Math.round((now - startNow) / 1000);
            }
            continue;
          }
        }
      }
    }

    // Recovery handling:
    // Cozy W16 uses 1-tap quickRecoveryPlan from Match 0!
    // Baseline W15 had to manually click Bed / Pasta / Stretch 1-by-1 until match 3, then used preparationPlan.
    if (policy === 'cozy_w16') {
      const quick = quickRecoveryPlan(state, now);
      if (quick) {
        const started = startQuickRecovery(state, now);
        if (!started.error) {
          state = started.state;
          maintenanceTaps += 1; // single tap handles the whole multi-step bundle!
          continue;
        }
      }
    } else {
      const prep = preparationPlan(state, 'quick', now);
      if (prep) {
        const started = startPreparationPlan(state, 'quick', now);
        if (!started.error) {
          state = started.state;
          maintenanceTaps += 1;
          continue;
        }
      }
      if (state.readiness.energy < 25) {
        state = startActivity(state, 'rest_bed_recovery', now).state;
        maintenanceTaps++;
        continue;
      }
      if (state.readiness.nutrition < 22) {
        state = startActivity(state, 'eat_pantry_bowl', now).state;
        maintenanceTaps++;
        continue;
      }
      if (state.readiness.fatigue >= 68) {
        state = startActivity(state, 'rest_stretch_walk', now).state;
        maintenanceTaps++;
        continue;
      }
    }

    // Otherwise run a drill or work shift to build stats/cash
    const needsCash = Boolean(upgrade && !upgrade.canOrderNow && state.story.completedWorkShifts < state.league.totalPlayed + 2);
    const fallbackId = needsCash
      ? 'work_cafe_shift'
      : state.axes.agility <= state.axes.control
        ? 'train_park_run'
        : 'train_wall_drills';
    const res = startActivity(state, fallbackId, now);
    if (!res.error) {
      state = res.state;
      if (fallbackId.startsWith('work_')) workTaps++;
      else {
        meaningfulDecisions++;
        if (timeToFirstPadelSec === null) {
          timeToFirstPadelSec = Math.round((now - startNow) / 1000);
        }
      }
      continue;
    }

    // Ultimate zero-cash safe rest fallback
    state = startActivity(state, 'rest_bed_recovery', now).state;
    maintenanceTaps++;
  }

  return {
    policy,
    durationMin,
    startKind,
    timeToFirstPadelSec,
    timeToFirstMatchSec,
    timeToFirstImprovementSec,
    matchesPlayed,
    matchesWon,
    maintenanceTaps,
    workTaps,
    meaningfulDecisions,
    sportingActiveSec: Math.round(sportingActiveSec),
    maintenanceAndWorkSec: Math.round(maintenanceAndWorkSec),
    upgradesBought,
    finalLevel: state.careerLevel,
    finalRating: state.league.rating,
    cashCents: state.economy.cashCents,
  };
}

const results: SessionMetrics[] = [];
for (const startKind of ['fresh', 'established'] as const) {
  for (const durationMin of [5, 15, 30]) {
    results.push(simulateSession('baseline_w15', durationMin, startKind));
    results.push(simulateSession('cozy_w16', durationMin, startKind));
  }
}

console.log('=== W16 COMPARATIVE GAMEPLAY AUDIT (Real Deterministic Engine) ===');
for (const r of results) {
  const totalSec = Math.max(1, r.sportingActiveSec + r.maintenanceAndWorkSec);
  const playSharePct = Math.round((r.sportingActiveSec / totalSec) * 100);
  const maintRatio =
    r.meaningfulDecisions > 0
      ? (r.maintenanceTaps / r.meaningfulDecisions).toFixed(2)
      : '0.00';
  console.log(
    `${r.startKind.padEnd(11)} | ${String(r.durationMin).padStart(2)}m | ${r.policy.padEnd(12)} | 1stPadel=${String(r.timeToFirstPadelSec ?? '-').padStart(3)}s | 1stMatch=${String(r.timeToFirstMatchSec ?? '-').padStart(3)}s | 1stUpgrade=${String(r.timeToFirstImprovementSec ?? '-').padStart(3)}s | Matches=${String(r.matchesPlayed).padStart(2)} (W${r.matchesWon}) | MaintTaps=${String(r.maintenanceTaps).padStart(2)} | Decisions=${String(r.meaningfulDecisions).padStart(2)} (M/D=${maintRatio}) | PlayShare=${playSharePct}% | Lv${r.finalLevel} R${r.finalRating}`,
  );
}

// Verify zero-cash recovery & bounded 8h offline settlement invariants
const zeroCash = {
  ...createInitialAthleteState('cafe_runner', T0, 'Alex'),
  careerStarted: true,
  economy: { ...createInitialAthleteState('cafe_runner', T0, 'Alex').economy, cashCents: 0 },
  readiness: { energy: 10, nutrition: 10, morale: 40, fatigue: 80 },
};
const rec = startQuickRecovery(zeroCash, T0);
if (rec.error || !rec.plan) throw new Error('Zero-cash 1-tap quick recovery failed!');
const after12h = processClockTick(rec.state, T0 + 12 * 3600_000, {
  recordOfflineSummaryIfSignificant: true,
});
if (!after12h.offlineSummary?.wasCapped) {
  throw new Error('Offline cap check failed!');
}
console.log(
  `ZERO-CASH & OFFLINE CHECK: OK (1-tap recovery ${rec.plan.activities.join(' -> ')} in ${rec.plan.seconds}s at $0; 12h away capped cleanly at ${Math.round(after12h.offlineSummary.cappedMs / 3600_000)}h).`,
);
