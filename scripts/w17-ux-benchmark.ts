/**
 * W17 Corrected Multi-Strategy, Strictly-Budgeted UX & Progression Benchmark.
 *
 * Fixes EVERY methodological flaw identified in the W16.1 review:
 * 1. STRICT WALL-CLOCK CAP: Sessions NEVER exceed their 300s / 900s / 1800s budget.
 *    If the next activity or match would overflow remaining time, it is tracked as
 *    an unfinished in-progress item rather than silently exceeding the session cap.
 * 2. CLEAN METRIC SEPARATION:
 *    - wallClockUsedSec (always <= targetSec)
 *    - modeledActivitySec (completed drills + recovery + work)
 *    - matchPlaybackSec (realistic stroke-level playback at 1x, 2x, or Key Points)
 *    - timeToFirstActionSec & timeToFirstMatchSec
 *    - mandatoryDecisions vs optionalStrategicDecisions vs maintenanceActions
 *    - completedEncounters vs unfinishedInProgress
 * 3. CONTROLLED PARTNER STRATEGY COMPARISON:
 *    - Fixed-Partner (always Mateo + natural side) vs Counter-Swapping (rival-recommended partner + natural side)
 *    - Tested across all 3 starter backgrounds × 5 deterministic seeds = 15 matched careers per strategy
 *    - Reports mean, SD, min, max, and win-rate delta so partner-swap effects are separated cleanly.
 * 4. ESTABLISHED-PLAYER WIN-RATE DIAGNOSIS (for W18 economy/balance preparation):
 *    - Tracks win rate by Tier & Season (Local S1-S3, Regional S4-S6, Champions S7+)
 *    - Logs player effective pair axes vs rival scaled axes to explain why established win rate drops.
 */

import {
  createInitialAthleteState,
  canStartActivity,
  startActivity,
  processClockTick,
  allocateAxisPoint,
  setPreferredSide,
  selectPartner,
} from '../src/core/engine';
import { orderEquipment } from '../src/core/delivery/delivery';
import {
  nextLocalFixture,
  canPlayLocalFixture,
  playLocalFixture,
  beginTacticalFixture,
  needsSeasonPreparation,
  leagueSeason,
} from '../src/core/match/localLeague';
import { competitionProgress } from '../src/core/match/competitionLadder';
import { getRivalProfile, diagnoseMatchDefeat } from '../src/core/match/rivalProfiles';
import { quickRecoveryPlan, startQuickRecovery } from '../src/core/progression/preparation';
import { getNextImprovementPreview } from '../src/core/progression/effects';
import { startDevelopment, developmentAvailable } from '../src/core/progression/developmentPrograms';
import { canSignSponsorship, signSponsorship } from '../src/core/progression/sponsorship';
import { highlightPoints } from '../src/core/match/highlights';
import { PARTNERS_CATALOG } from '../src/content/catalogs/gameCatalog';
import type { PracticeMatch } from '../src/core/match/practiceMatch';
import type { AthleteState, BackgroundId, PrimaryAxes } from '../src/core/types';
import type { MatchPlan } from '../src/core/match/rallyTrace';

const BASE_T0 = 1_765_000_000_000;
const BACKGROUNDS: readonly BackgroundId[] = [
  'cafe_runner',
  'club_intern',
  'weekend_recreational',
];
const SEEDS = [0, 1, 2, 3, 4] as const;

type PlaybackProfile = '1x_full' | '2x_full' | '2x_key_points';
type PartnerStrategy = 'fixed_partner' | 'counter_swap';

function computeMatchPlaybackSec(match: PracticeMatch, profile: PlaybackProfile): number {
  const speed = profile === '1x_full' ? 1 : 2;
  const indices =
    profile === '2x_key_points'
      ? new Set(highlightPoints(match.events))
      : null;

  let totalMs = 0;
  match.events.forEach((ev, idx) => {
    if (indices && !indices.has(idx)) return;
    const strokes = ev.rally?.strokes ?? [];
    if (strokes.length === 0) {
      totalMs += Math.max(260, Math.round(860 / speed));
    } else {
      for (const s of strokes) {
        const baseMs =
          s.shot === 'lob'
            ? 880
            : s.shot === 'smash' || s.shot === 'vibora'
              ? 640
              : s.shot === 'glass_return'
                ? 820
                : 720;
        totalMs += Math.max(220, Math.round(baseMs / speed));
      }
    }
    totalMs += Math.max(260, Math.round(1050 / speed));
  });
  return Math.round(totalMs / 1000);
}

function chooseBalancedAxis(state: AthleteState): keyof PrimaryAxes {
  const { power, agility, control } = state.axes;
  if (control <= power && control <= agility) return 'control';
  if (agility <= power) return 'agility';
  return 'power';
}

interface StrictSessionResult {
  background: BackgroundId;
  seed: number;
  targetBudgetSec: number;
  wallClockUsedSec: number;
  modeledActivitySec: number;
  matchPlaybackSec: number;
  timeToFirstActionSec: number;
  timeToFirstMatchSec: number | null;
  completedEncounters: number;
  wins: number;
  winRatePct: number;
  unfinishedInProgress: number;
  mandatoryDecisions: number;
  optionalStrategicDecisions: number;
  maintenanceActions: number;
  drillsCompleted: number;
  upgradesOrdered: number;
  careerXpGained: number;
  endingRating: number;
  endingTier: string;
}

function runStrictSession(
  initialState: AthleteState,
  startNowMs: number,
  targetBudgetSec: number,
  playbackProfile: PlaybackProfile,
  partnerStrategy: PartnerStrategy,
  useChangeover = true,
  seed = 0,
): { result: StrictSessionResult; finalState: AthleteState; endNowMs: number } {
  let state = initialState;
  let nowMs = startNowMs;
  const startXp = state.careerXp;

  let modeledActivitySec = 0;
  let matchPlaybackSec = 0;
  let timeToFirstActionSec = 0;
  let timeToFirstMatchSec: number | null = null;
  let completedEncounters = 0;
  let wins = 0;
  let unfinishedInProgress = 0;
  let mandatoryDecisions = 0;
  let optionalStrategicDecisions = 0;
  let maintenanceActions = 0;
  let drillsCompleted = 0;
  let upgradesOrdered = 0;
  let lastDefeatDrill: string | null = null;

  const remainingSec = () => Math.max(0, targetBudgetSec - (modeledActivitySec + matchPlaybackSec));

  const tryRunActivityWithinBudget = (
    actId: string,
    isMaintenance: boolean,
  ): 'completed' | 'overflow' | 'blocked' => {
    const started = startActivity(state, actId, nowMs);
    if (started.error || !started.state.activeActivity) return 'blocked';
    const durSec = Math.round((started.state.activeActivity.endsAtMs - nowMs) / 1000);
    if (durSec > remainingSec()) {
      // Strictly respect wall-clock budget: record as started/in-progress, stop session at cap
      unfinishedInProgress += 1;
      const partialMs = remainingSec() * 1000;
      nowMs += partialMs;
      state = processClockTick(started.state, nowMs);
      modeledActivitySec += remainingSec();
      return 'overflow';
    }
    state = started.state;
    if (timeToFirstActionSec === 0) timeToFirstActionSec = 2; // 1 tap to start opening drill
    nowMs = state.activeActivity!.endsAtMs;
    state = processClockTick(state, nowMs);
    modeledActivitySec += durSec;
    if (isMaintenance) maintenanceActions += 1;
    else drillsCompleted += 1;
    return 'completed';
  };

  let guard = 0;
  while (remainingSec() > 0 && guard < 300) {
    guard++;

    // Spend attribute points (optional strategic decision)
    if (state.unspentAxisPoints > 0) {
      const next = allocateAxisPoint(state, chooseBalancedAxis(state));
      if (!next.error) {
        state = next.state;
        optionalStrategicDecisions += 1;
        continue;
      }
    }

    // Order affordable upgrades (optional strategic decision)
    const upgrade = getNextImprovementPreview(state);
    if (upgrade?.canOrderNow) {
      const ordered = orderEquipment(state, upgrade.item.id, nowMs);
      if (!ordered.error) {
        state = ordered.state;
        upgradesOrdered += 1;
        optionalStrategicDecisions += 1;
        continue;
      }
    }

    // Sponsorship & offline development (optional strategic decisions)
    if (canSignSponsorship(state)) {
      const signed = signSponsorship(state, nowMs);
      if (signed !== state) {
        state = signed;
        optionalStrategicDecisions += 1;
      }
    }
    if (developmentAvailable(state) && !state.developmentRun) {
      const started = startDevelopment(state, 'placement', nowMs);
      if (started !== state) {
        state = started;
        optionalStrategicDecisions += 1;
      }
    }

    // First opening drill for brand-new athlete
    if (
      state.story.completedWorkShifts === 0 &&
      state.story.completedTrainingSessions === 0 &&
      state.league.totalPlayed === 0
    ) {
      mandatoryDecisions += 1;
      const status = tryRunActivityWithinBudget('train_wall_drills', false);
      if (status !== 'completed') break;
      continue;
    }

    // Play next league fixture if ready
    const fixture = nextLocalFixture(state);
    const blocked = canPlayLocalFixture(state, fixture.id);
    if (!blocked && state.story.completedWorkShifts + state.story.completedTrainingSessions > 0) {
      const rivalProfile = getRivalProfile(fixture.rival, fixture.axes);
      const plan: MatchPlan = useChangeover ? rivalProfile.recommendedPlan : 'balanced';

      if (partnerStrategy === 'counter_swap') {
        if (state.selectedPartnerId !== rivalProfile.recommendedPartnerId) {
          const swapped = selectPartner(state, rivalProfile.recommendedPartnerId);
          if (!swapped.error) {
            state = swapped.state;
            const naturalSide =
              rivalProfile.recommendedPartnerId === 'partner_lucas' ? 'right' : 'left';
            if (state.preferredSide !== naturalSide) {
              state = setPreferredSide(state, naturalSide);
            }
            optionalStrategicDecisions += 1;
          }
        }
      } else {
        // Fixed partner: keep Mateo on right, player on left (natural split)
        if (state.selectedPartnerId !== 'partner_mateo') {
          const swapped = selectPartner(state, 'partner_mateo');
          if (!swapped.error) state = swapped.state;
        }
        if (state.preferredSide !== 'left') {
          state = setPreferredSide(state, 'left');
        }
      }

      // Evaluate match first, then check if its realistic playback fits inside remaining budget!
      let candidateState = state;
      let playedMatch: PracticeMatch | null = null;
      if (useChangeover) {
        const draft = beginTacticalFixture(candidateState, plan);
        if (!draft.error && draft.state.tacticalFixture) {
          candidateState = draft.state;
          const previewMatch = draft.state.tacticalFixture.choices[plan];
          const midEvents = previewMatch.events.filter(
            (e) => e.scoreAfter.gamesPlayer + e.scoreAfter.gamesOpponent <= 2,
          );
          const lastMid = midEvents[midEvents.length - 1];
          const trailing = lastMid
            ? lastMid.scoreAfter.gamesPlayer < lastMid.scoreAfter.gamesOpponent
            : false;
          const changeoverChoice: MatchPlan = trailing
            ? rivalProfile.recommendedPlan === 'balanced'
              ? 'net_pressure'
              : rivalProfile.recommendedPlan
            : plan;
          const played = playLocalFixture(
            candidateState,
            fixture.id,
            nowMs,
            fixture.ordinal,
            plan,
            { tactic: changeoverChoice, preview: previewMatch },
          );
          if (!played.error && played.receipt) {
            candidateState = played.state;
            playedMatch = played.receipt.match;
          }
        }
      } else {
        const played = playLocalFixture(candidateState, fixture.id, nowMs, fixture.ordinal, plan);
        if (!played.error && played.receipt) {
          candidateState = played.state;
          playedMatch = played.receipt.match;
        }
      }

      if (playedMatch) {
        const watchSec = computeMatchPlaybackSec(playedMatch, playbackProfile);
        if (watchSec > remainingSec()) {
          // Match playback would exceed strict session wall-clock cap -> mark as unfinished & stop!
          unfinishedInProgress += 1;
          matchPlaybackSec += remainingSec();
          break;
        }
        if (timeToFirstMatchSec === null) {
          timeToFirstMatchSec = Math.round(modeledActivitySec + matchPlaybackSec);
        }
        state = candidateState;
        completedEncounters += 1;
        mandatoryDecisions += 1;
        if (useChangeover) optionalStrategicDecisions += 1; // bench changeover call
        if (playedMatch.winner === 'player_pair') {
          wins += 1;
          lastDefeatDrill = null;
        } else {
          lastDefeatDrill = diagnoseMatchDefeat(state, playedMatch, fixture.axes).recommendedDrillId;
        }
        matchPlaybackSec += watchSec;
        continue;
      }
    }

    // Season warm-up drill if required
    if (needsSeasonPreparation(state)) {
      const drillId = lastDefeatDrill ?? 'train_wall_drills';
      mandatoryDecisions += 1;
      const status = tryRunActivityWithinBudget(drillId, false);
      lastDefeatDrill = null;
      if (status !== 'completed') break;
      continue;
    }

    // 1-tap quick recovery if needed
    const recPlan = quickRecoveryPlan(state, nowMs);
    if (
      recPlan &&
      (blocked ||
        state.readiness.energy < 28 ||
        state.readiness.fatigue >= 68 ||
        state.readiness.nutrition < 26)
    ) {
      if (recPlan.seconds > remainingSec()) {
        unfinishedInProgress += 1;
        modeledActivitySec += remainingSec();
        break;
      }
      const started = startQuickRecovery(state, nowMs);
      if (!started.error && started.state.activeActivity) {
        state = started.state;
        maintenanceActions += 1;
        while (state.activeActivity) {
          const endsAt = state.activeActivity.endsAtMs;
          const dtSec = Math.round((endsAt - nowMs) / 1000);
          nowMs = endsAt;
          state = processClockTick(state, nowMs);
          modeledActivitySec += dtSec;
        }
        continue;
      }
    }

    // Fallback training drill
    const fallbackDrill = lastDefeatDrill ?? 'train_wall_drills';
    lastDefeatDrill = null;
    if (canStartActivity(state, fallbackDrill).allowed) {
      optionalStrategicDecisions += 1;
      const status = tryRunActivityWithinBudget(fallbackDrill, false);
      if (status !== 'completed') break;
    } else {
      const status = tryRunActivityWithinBudget('rest_bed_recovery', true);
      if (status !== 'completed') break;
    }
  }

  const wallClockUsedSec = Math.round(modeledActivitySec + matchPlaybackSec);
  return {
    finalState: state,
    endNowMs: nowMs,
    result: {
      background: initialState.backgroundId,
      seed,
      targetBudgetSec,
      wallClockUsedSec,
      modeledActivitySec: Math.round(modeledActivitySec),
      matchPlaybackSec: Math.round(matchPlaybackSec),
      timeToFirstActionSec,
      timeToFirstMatchSec,
      completedEncounters,
      wins,
      winRatePct:
        completedEncounters > 0 ? Math.round((wins / completedEncounters) * 1000) / 10 : 0,
      unfinishedInProgress,
      mandatoryDecisions,
      optionalStrategicDecisions,
      maintenanceActions,
      drillsCompleted,
      upgradesOrdered,
      careerXpGained: state.careerXp - startXp,
      endingRating: state.league.rating,
      endingTier: competitionProgress(state).tier.name,
    },
  };
}

function stats(vals: number[]) {
  const n = vals.length;
  if (n === 0) return { mean: 0, sd: 0, min: 0, max: 0 };
  const mean = vals.reduce((a, b) => a + b, 0) / n;
  const variance = vals.reduce((a, b) => a + (b - mean) ** 2, 0) / n;
  return {
    mean: Math.round(mean * 10) / 10,
    sd: Math.round(Math.sqrt(variance) * 10) / 10,
    min: Math.round(Math.min(...vals) * 10) / 10,
    max: Math.round(Math.max(...vals) * 10) / 10,
  };
}

console.log('=== W17 CORRECTED STRICT-BUDGET BENCHMARK & W18 BALANCE DIAGNOSTICS ===\n');

// 1. Strict Wall-Clock Sessions across 3 playback profiles (1x, 2x candidate default, 2x Key Points)
console.log('--- 1. STRICT WALL-CLOCK SESSION PACING (3 backgrounds × 5 seeds = 15 runs each) ---');
for (const budget of [300, 900, 1800] as const) {
  for (const profile of ['1x_full', '2x_full', '2x_key_points'] as const) {
    const rows: StrictSessionResult[] = [];
    for (const bg of BACKGROUNDS) {
      for (const seed of SEEDS) {
        const t0 = BASE_T0 + seed * 997_000;
        const fresh: AthleteState = {
          ...createInitialAthleteState(bg, t0, 'Alex'),
          careerStarted: true,
        };
        rows.push(runStrictSession(fresh, t0, budget, profile, 'counter_swap', true, seed).result);
      }
    }
    const maxWall = Math.max(...rows.map((r) => r.wallClockUsedSec));
    console.log(
      `${budget / 60}m | ${profile}:`,
      JSON.stringify({
        samples: rows.length,
        budgetSec: budget,
        maxWallClockSec: maxWall,
        neverExceededCap: maxWall <= budget,
        activitySecMean: stats(rows.map((r) => r.modeledActivitySec)).mean,
        playbackSecMean: stats(rows.map((r) => r.matchPlaybackSec)).mean,
        firstActionSec: stats(rows.map((r) => r.timeToFirstActionSec)).mean,
        firstMatchSec: stats(rows.map((r) => r.timeToFirstMatchSec ?? 0)).mean,
        completedMatches: stats(rows.map((r) => r.completedEncounters)),
        unfinishedMean: stats(rows.map((r) => r.unfinishedInProgress)).mean,
        winRatePct: stats(rows.map((r) => r.winRatePct)),
        mandatoryDecMean: stats(rows.map((r) => r.mandatoryDecisions)).mean,
        optionalDecMean: stats(rows.map((r) => r.optionalStrategicDecisions)).mean,
        maintActionsMean: stats(rows.map((r) => r.maintenanceActions)).mean,
      }),
    );
  }
}

// 2. Controlled Partner Strategy Comparison (Fixed-Partner vs Counter-Swapping, 15 matched seeds each)
console.log('\n--- 2. CONTROLLED PARTNER STRATEGY COMPARISON (15m @ 2x, 3 bg × 5 seeds = 15 runs) ---');
const strategyWinRates: Record<PartnerStrategy, number[]> = {
  fixed_partner: [],
  counter_swap: [],
};
for (const strat of ['fixed_partner', 'counter_swap'] as const) {
  const rows: StrictSessionResult[] = [];
  for (const bg of BACKGROUNDS) {
    for (const seed of SEEDS) {
      const t0 = BASE_T0 + seed * 997_000;
      const fresh: AthleteState = {
        ...createInitialAthleteState(bg, t0, 'Alex'),
        careerStarted: true,
      };
      const res = runStrictSession(fresh, t0, 900, '2x_full', strat, true, seed).result;
      rows.push(res);
      strategyWinRates[strat].push(res.winRatePct);
    }
  }
  console.log(
    strat,
    JSON.stringify({
      samples: rows.length,
      matchesMean: stats(rows.map((r) => r.completedEncounters)).mean,
      winRatePct: stats(rows.map((r) => r.winRatePct)),
      endingRating: stats(rows.map((r) => r.endingRating)),
      optionalDecisionsMean: stats(rows.map((r) => r.optionalStrategicDecisions)).mean,
    }),
  );
}
const swapDelta =
  Math.round(
    (stats(strategyWinRates.counter_swap).mean - stats(strategyWinRates.fixed_partner).mean) * 10,
  ) / 10;
console.log('partner_swap_win_rate_delta_pct:', swapDelta);

// 3. Established-Player Win-Rate Diagnosis by Season & Tier (W18 Prep — NO balance retuning in W17)
console.log('\n--- 3. ESTABLISHED-PLAYER WIN-RATE & AXIS GAP DIAGNOSIS BY SEASON (for W18) ---');
interface SeasonBucket {
  played: number;
  won: number;
  playerAvgAxisSum: number;
  rivalAvgAxisSum: number;
  tiers: Set<string>;
}
const buckets: Record<string, SeasonBucket> = {};
for (const bg of BACKGROUNDS) {
  for (const seed of SEEDS) {
    const t0 = BASE_T0 + seed * 997_000;
    let state: AthleteState = {
      ...createInitialAthleteState(bg, t0, 'Alex'),
      careerStarted: true,
    };
    let nowMs = t0;
    // Play through 9 seasons (27 matches) simulating realistic steady progression
    for (let step = 0; step < 120 && state.league.totalPlayed < 27; step++) {
      while (state.unspentAxisPoints > 0) {
        const res = allocateAxisPoint(state, chooseBalancedAxis(state));
        if (res.error) break;
        state = res.state;
      }
      const upg = getNextImprovementPreview(state);
      if (upg?.canOrderNow) {
        const ord = orderEquipment(state, upg.item.id, nowMs);
        if (!ord.error) state = ord.state;
      }
      if (state.story.completedTrainingSessions === 0 || needsSeasonPreparation(state)) {
        const d = startActivity(state, 'train_wall_drills', nowMs);
        if (!d.error && d.state.activeActivity) {
          nowMs = d.state.activeActivity.endsAtMs;
          state = processClockTick(d.state, nowMs);
          continue;
        }
      }
      const rec = quickRecoveryPlan(state, nowMs);
      if (rec && canPlayLocalFixture(state, nextLocalFixture(state).id)) {
        const started = startQuickRecovery(state, nowMs);
        if (!started.error) {
          state = started.state;
          while (state.activeActivity) {
            nowMs = state.activeActivity.endsAtMs;
            state = processClockTick(state, nowMs);
          }
          continue;
        }
      }
      const fixture = nextLocalFixture(state);
      if (!canPlayLocalFixture(state, fixture.id)) {
        const tier = competitionProgress(state).tier.name;
        const season = leagueSeason(state);
        const key =
          season <= 3
            ? 'S1-S3 (Early)'
            : season <= 6
              ? 'S4-S6 (Mid)'
              : 'S7-S9 (Established)';
        const partner = PARTNERS_CATALOG[state.selectedPartnerId]!;
        const pairAvgSum =
          (state.axes.power + partner.axes.power) / 2 +
          (state.axes.agility + partner.axes.agility) / 2 +
          (state.axes.control + partner.axes.control) / 2;
        const rivalSum = fixture.axes.power + fixture.axes.agility + fixture.axes.control;

        const rivalProfile = getRivalProfile(fixture.rival, fixture.axes);
        const played = playLocalFixture(
          state,
          fixture.id,
          nowMs + 1000,
          fixture.ordinal,
          rivalProfile.recommendedPlan,
        );
        nowMs += 1000;
        if (!played.error && played.receipt) {
          state = played.state;
          const b =
            buckets[key] ??
            (buckets[key] = {
              played: 0,
              won: 0,
              playerAvgAxisSum: 0,
              rivalAvgAxisSum: 0,
              tiers: new Set(),
            });
          b.played += 1;
          if (played.receipt.match.winner === 'player_pair') b.won += 1;
          b.playerAvgAxisSum += pairAvgSum;
          b.rivalAvgAxisSum += rivalSum;
          b.tiers.add(tier);
        }
      }
    }
  }
}

for (const [label, b] of Object.entries(buckets)) {
  const winPct = Math.round((b.won / Math.max(1, b.played)) * 1000) / 10;
  const playerMean = Math.round((b.playerAvgAxisSum / Math.max(1, b.played)) * 10) / 10;
  const rivalMean = Math.round((b.rivalAvgAxisSum / Math.max(1, b.played)) * 10) / 10;
  console.log(
    label,
    JSON.stringify({
      matches: b.played,
      winRatePct: winPct,
      playerPairAxisSumMean: playerMean,
      rivalAxisSumMean: rivalMean,
      axisDeltaMean: Math.round((playerMean - rivalMean) * 10) / 10,
      tiersObserved: [...b.tiers],
    }),
  );
}
