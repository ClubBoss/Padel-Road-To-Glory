/**
 * W16.1 Rigorous Multi-Background, Multi-Policy, Multi-Scenario Gameplay Benchmark.
 *
 * Addresses W16 methodology limitations:
 * - Exercises all 3 starting backgrounds (`cafe_runner`, `club_intern`, `weekend_recreational`)
 * - Computes realistic match watch time from actual recorded rally strokes (not a fixed 35s assumption)
 * - Compares 3 coherent gameplay loop models across identical seeds:
 *     Model A: W16 Control (alternating work/train life-sim cadence, balanced auto-sets)
 *     Model B: Sport-First Cozy RPG (padel-first drills + matches, optional club earnings, hands-off auto-sets)
 *     Model C: W16.1 Sport-First Rival-Driven RPG (rival-countered plans + changeover + comeback drills + offline coaching)
 * - Tests 5m / 15m / 30m sessions (fresh & established), Auto vs Tactical players,
 *   3 specializations (Power / Agility / Control), losing-streak resilience,
 *   zero-cash recovery, and 6h / 12h bounded offline returns.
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
} from '../src/core/match/localLeague';
import { getRivalProfile, diagnoseMatchDefeat } from '../src/core/match/rivalProfiles';
import { quickRecoveryPlan, startQuickRecovery } from '../src/core/progression/preparation';
import { getNextImprovementPreview } from '../src/core/progression/effects';
import { startDevelopment, developmentAvailable } from '../src/core/progression/developmentPrograms';
import { canSignSponsorship, signSponsorship } from '../src/core/progression/sponsorship';
import { simulatePracticeMatch, type PracticeMatch } from '../src/core/match/practiceMatch';
import type { AthleteState, BackgroundId, PrimaryAxes } from '../src/core/types';
import type { MatchPlan } from '../src/core/match/rallyTrace';

const T0 = 1_765_000_000_000;
const BACKGROUNDS: readonly BackgroundId[] = ['cafe_runner', 'club_intern', 'weekend_recreational'];

/**
 * Computes realistic playback duration from actual recorded rally strokes
 * using the same shot cadence constants used by PracticeMatchView / RallyCourt.
 */
function realisticMatchWatchSec(match: PracticeMatch, speedMultiplier = 1): number {
  let totalMs = 0;
  for (const ev of match.events) {
    const strokes = ev.rally?.strokes ?? [];
    if (strokes.length === 0) {
      totalMs += Math.max(260, Math.round(860 / speedMultiplier));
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
        totalMs += Math.max(220, Math.round(baseMs / speedMultiplier));
      }
    }
    totalMs += Math.max(260, Math.round(1050 / speedMultiplier));
  }
  return Math.round(totalMs / 1000);
}

type ModelPolicy = 'model_a_control' | 'model_b_sport_first' | 'model_c_rival_driven';
type SpecFocus = 'balanced' | keyof PrimaryAxes;

interface SessionMetrics {
  model: ModelPolicy;
  background: BackgroundId;
  targetSec: number;
  modeledActivitySec: number;
  matchWatchSec: number;
  totalElapsedSec: number;
  mandatoryWaitSec: number;
  uiInteractions: number;
  maintenanceCmds: number;
  meaningfulDecisions: number;
  workShifts: number;
  drillsRun: number;
  matchesPlayed: number;
  matchesWon: number;
  winRatePct: number;
  sportSharePct: number;
  timeToFirstMatchSec: number | null;
  careerXpGained: number;
  ratingDelta: number;
  endingCashCents: number;
  upgradesOrdered: number;
  offlineCoachingStarted: boolean;
}

function chooseAxisToSpend(state: AthleteState, focus: SpecFocus): keyof PrimaryAxes {
  if (focus !== 'balanced') return focus;
  const { power, agility, control } = state.axes;
  if (control <= power && control <= agility) return 'control';
  if (agility <= power) return 'agility';
  return 'power';
}

function runSession(
  initialState: AthleteState,
  startNowMs: number,
  targetSec: number,
  policy: ModelPolicy,
  focus: SpecFocus = 'balanced',
  watchSpeed = 2,
): { metrics: SessionMetrics; finalState: AthleteState; endNowMs: number } {
  let state = initialState;
  let nowMs = startNowMs;
  const startXp = state.careerXp;
  const startRating = state.league.rating;

  let modeledActivitySec = 0;
  let matchWatchSec = 0;
  let mandatoryWaitSec = 0;
  let uiInteractions = 0;
  let maintenanceCmds = 0;
  let meaningfulDecisions = 0;
  let workShifts = 0;
  let drillsRun = 0;
  let matchesPlayed = 0;
  let matchesWon = 0;
  let upgradesOrdered = 0;
  let timeToFirstMatchSec: number | null = null;
  let offlineCoachingStarted = false;
  let lastDefeatDrill: string | null = null;

  const advanceTo = (nextMs: number) => {
    const dt = Math.max(0, nextMs - nowMs);
    nowMs = nextMs;
    state = processClockTick(state, nowMs);
    return dt / 1000;
  };

  let guard = 0;
  while (modeledActivitySec + matchWatchSec < targetSec && guard < 400) {
    guard++;

    // 1. Spend unspent attribute points (meaningful build decision)
    if (state.unspentAxisPoints > 0) {
      const axis = chooseAxisToSpend(state, focus);
      const next = allocateAxisPoint(state, axis);
      if (!next.error) {
        state = next.state;
        uiInteractions += 2;
        meaningfulDecisions += 1;
        continue;
      }
    }

    // 2. Order affordable upgrades (meaningful gear decision)
    const upgrade = getNextImprovementPreview(state);
    if (upgrade?.canOrderNow) {
      const ordered = orderEquipment(state, upgrade.item.id, nowMs);
      if (!ordered.error) {
        state = ordered.state;
        upgradesOrdered++;
        uiInteractions += 2;
        meaningfulDecisions += 1;
        continue;
      }
    }

    // 3. Sign earned sponsorship or start bounded offline coaching in Model C
    if (policy === 'model_c_rival_driven') {
      if (canSignSponsorship(state)) {
        const signed = signSponsorship(state, nowMs);
        if (signed !== state) {
          state = signed;
          uiInteractions += 1;
          meaningfulDecisions += 1;
        }
      }
      if (developmentAvailable(state) && !state.developmentRun) {
        const devId = focus === 'power' ? 'attack' : focus === 'agility' ? 'movement' : 'placement';
        const started = startDevelopment(state, devId, nowMs);
        if (started !== state) {
          state = started;
          offlineCoachingStarted = true;
          uiInteractions += 1;
          meaningfulDecisions += 1;
        }
      }
    }

    // 4. First step for fresh start
    if (
      state.story.completedWorkShifts === 0 &&
      state.story.completedTrainingSessions === 0 &&
      state.league.totalPlayed === 0
    ) {
      const firstAct = policy === 'model_a_control' ? 'work_cafe_shift' : 'train_wall_drills';
      const started = startActivity(state, firstAct, nowMs);
      if (!started.error && started.state.activeActivity) {
        const endsAt = started.state.activeActivity.endsAtMs;
        state = started.state;
        uiInteractions += 1;
        if (firstAct === 'work_cafe_shift') workShifts++;
        else drillsRun++;
        modeledActivitySec += advanceTo(endsAt);
        continue;
      }
    }

    // 5. Play next league fixture if ready
    const fixture = nextLocalFixture(state);
    const blocked = canPlayLocalFixture(state, fixture.id);
    if (!blocked && state.story.completedWorkShifts + state.story.completedTrainingSessions > 0) {
      const rivalProfile = getRivalProfile(fixture.rival, fixture.axes);
      let plan: MatchPlan = 'balanced';

      if (policy === 'model_c_rival_driven') {
        plan = rivalProfile.recommendedPlan;
        // Adapt partner while keeping a natural left/right pair split (avoiding same-side penalty!)
        if (state.selectedPartnerId !== rivalProfile.recommendedPartnerId) {
          const swapped = selectPartner(state, rivalProfile.recommendedPartnerId);
          if (!swapped.error) {
            state = swapped.state;
            const preferredOpposite =
              rivalProfile.recommendedPartnerId === 'partner_lucas' ? 'right' : 'left';
            if (state.preferredSide !== preferredOpposite) {
              state = setPreferredSide(state, preferredOpposite);
            }
            uiInteractions += 1;
            meaningfulDecisions += 1;
          }
        }
        const draft = beginTacticalFixture(state, plan);
        if (!draft.error && draft.state.tacticalFixture) {
          state = draft.state;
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
          const played = playLocalFixture(state, fixture.id, nowMs, fixture.ordinal, plan, {
            tactic: changeoverChoice,
            preview: previewMatch,
          });
          if (!played.error && played.receipt) {
            state = played.state;
            matchesPlayed++;
            uiInteractions += 3;
            meaningfulDecisions += 2;
            if (timeToFirstMatchSec === null) {
              timeToFirstMatchSec = Math.round(modeledActivitySec + matchWatchSec);
            }
            if (played.receipt.match.winner === 'player_pair') {
              matchesWon++;
              lastDefeatDrill = null;
            } else {
              const playbook = diagnoseMatchDefeat(state, played.receipt.match, fixture.axes);
              lastDefeatDrill = playbook.recommendedDrillId;
            }
            matchWatchSec += realisticMatchWatchSec(played.receipt.match, watchSpeed);
            continue;
          }
        }
      } else {
        const played = playLocalFixture(state, fixture.id, nowMs, fixture.ordinal, plan);
        if (!played.error && played.receipt) {
          state = played.state;
          matchesPlayed++;
          uiInteractions += 2;
          meaningfulDecisions += 1;
          if (timeToFirstMatchSec === null) {
            timeToFirstMatchSec = Math.round(modeledActivitySec + matchWatchSec);
          }
          if (played.receipt.match.winner === 'player_pair') matchesWon++;
          matchWatchSec += realisticMatchWatchSec(played.receipt.match, watchSpeed);
          continue;
        }
      }
    }

    // 6. Season warm-up drill if required
    if (needsSeasonPreparation(state)) {
      const drillId =
        policy === 'model_c_rival_driven' && lastDefeatDrill
          ? lastDefeatDrill
          : focus === 'power'
            ? 'train_strength_circuit'
            : focus === 'agility'
              ? 'train_park_run'
              : 'train_wall_drills';
      if (canStartActivity(state, drillId).allowed) {
        const started = startActivity(state, drillId, nowMs);
        if (!started.error && started.state.activeActivity) {
          const endsAt = started.state.activeActivity.endsAtMs;
          state = started.state;
          drillsRun++;
          uiInteractions += 1;
          meaningfulDecisions += 1;
          lastDefeatDrill = null;
          modeledActivitySec += advanceTo(endsAt);
          continue;
        }
      }
    }

    // 7. Recovery when needed (1-tap quick recovery)
    const recPlan = quickRecoveryPlan(state, nowMs);
    if (
      recPlan &&
      (blocked ||
        state.readiness.energy < 28 ||
        state.readiness.fatigue >= 68 ||
        state.readiness.nutrition < 26)
    ) {
      const started = startQuickRecovery(state, nowMs);
      if (!started.error && started.state.activeActivity) {
        state = started.state;
        maintenanceCmds += 1;
        uiInteractions += 1;
        while (state.activeActivity) {
          const endsAt = state.activeActivity.endsAtMs;
          const sec = advanceTo(endsAt);
          modeledActivitySec += sec;
          mandatoryWaitSec += sec;
        }
        continue;
      }
    }

    // 8. Fallback activity according to model policy
    let nextActId: string;
    if (policy === 'model_a_control') {
      nextActId =
        state.story.completedTrainingSessions <= state.story.completedWorkShifts
          ? 'train_wall_drills'
          : state.skills.court_technique.level >= 2
            ? 'work_proshop_desk'
            : 'work_cafe_shift';
    } else if (policy === 'model_c_rival_driven' && lastDefeatDrill) {
      nextActId = lastDefeatDrill;
      lastDefeatDrill = null;
    } else {
      nextActId =
        focus === 'power'
          ? 'train_strength_circuit'
          : focus === 'agility'
            ? 'train_park_run'
            : 'train_wall_drills';
    }

    if (!canStartActivity(state, nextActId).allowed) {
      nextActId = 'rest_bed_recovery';
    }
    const started = startActivity(state, nextActId, nowMs);
    if (!started.error && started.state.activeActivity) {
      const endsAt = started.state.activeActivity.endsAtMs;
      state = started.state;
      uiInteractions += 1;
      if (nextActId.startsWith('work_')) workShifts++;
      else if (nextActId.startsWith('train_')) {
        drillsRun++;
        meaningfulDecisions += 1;
      } else {
        maintenanceCmds++;
      }
      const sec = advanceTo(endsAt);
      modeledActivitySec += sec;
      if (nextActId.startsWith('rest_') || nextActId.startsWith('eat_')) {
        mandatoryWaitSec += sec;
      }
    } else {
      break;
    }
  }

  const totalElapsedSec = Math.round(modeledActivitySec + matchWatchSec);
  const sportSec = Math.max(0, totalElapsedSec - mandatoryWaitSec - workShifts * 24);
  const sportSharePct = totalElapsedSec > 0 ? Math.round((sportSec / totalElapsedSec) * 100) : 0;

  return {
    finalState: state,
    endNowMs: nowMs,
    metrics: {
      model: policy,
      background: initialState.backgroundId,
      targetSec,
      modeledActivitySec: Math.round(modeledActivitySec),
      matchWatchSec: Math.round(matchWatchSec),
      totalElapsedSec,
      mandatoryWaitSec: Math.round(mandatoryWaitSec),
      uiInteractions,
      maintenanceCmds,
      meaningfulDecisions,
      workShifts,
      drillsRun,
      matchesPlayed,
      matchesWon,
      winRatePct: matchesPlayed > 0 ? Math.round((matchesWon / matchesPlayed) * 100) : 0,
      sportSharePct,
      timeToFirstMatchSec,
      careerXpGained: state.careerXp - startXp,
      ratingDelta: state.league.rating - startRating,
      endingCashCents: state.economy.cashCents,
      upgradesOrdered,
      offlineCoachingStarted,
    },
  };
}

function summarize(rows: SessionMetrics[]) {
  const avg = (fn: (r: SessionMetrics) => number) =>
    Math.round((rows.reduce((s, r) => s + fn(r), 0) / Math.max(1, rows.length)) * 10) / 10;
  return {
    samples: rows.length,
    avgActivitySec: avg((r) => r.modeledActivitySec),
    avgWatchSec: avg((r) => r.matchWatchSec),
    avgMandatoryWaitSec: avg((r) => r.mandatoryWaitSec),
    avgUiInteractions: avg((r) => r.uiInteractions),
    avgMaintCmds: avg((r) => r.maintenanceCmds),
    avgMeaningfulDecisions: avg((r) => r.meaningfulDecisions),
    avgWorkShifts: avg((r) => r.workShifts),
    avgDrills: avg((r) => r.drillsRun),
    avgMatches: avg((r) => r.matchesPlayed),
    avgWinRatePct: avg((r) => r.winRatePct),
    avgSportSharePct: avg((r) => r.sportSharePct),
    avgFirstMatchSec: avg((r) => r.timeToFirstMatchSec ?? 0),
    avgXp: avg((r) => r.careerXpGained),
    avgCashDollars: Math.round(avg((r) => r.endingCashCents / 100) * 100) / 100,
    avgUpgrades: avg((r) => r.upgradesOrdered),
  };
}

console.log('=== W16.1 MULTI-BACKGROUND, MULTI-SESSION COMPARATIVE BENCHMARK ===\n');

for (const duration of [300, 900, 1800]) {
  console.log(`--- Fresh Session: ${duration / 60} min (3 backgrounds, 2x watch speed) ---`);
  for (const model of ['model_a_control', 'model_b_sport_first', 'model_c_rival_driven'] as const) {
    const rows = BACKGROUNDS.map((bg) => {
      const fresh: AthleteState = { ...createInitialAthleteState(bg, T0, 'Alex'), careerStarted: true };
      return runSession(fresh, T0, duration, model, 'balanced', 2).metrics;
    });
    console.log(model, JSON.stringify(summarize(rows)));
  }
  console.log('');
}

console.log('--- Established Career: 15 min session (post-early career, 3 backgrounds) ---');
for (const model of ['model_a_control', 'model_b_sport_first', 'model_c_rival_driven'] as const) {
  const rows = BACKGROUNDS.map((bg) => {
    const fresh: AthleteState = { ...createInitialAthleteState(bg, T0, 'Alex'), careerStarted: true };
    const warmup = runSession(fresh, T0, 900, model, 'balanced', 2);
    return runSession(warmup.finalState, warmup.endNowMs, 900, model, 'balanced', 2).metrics;
  });
  console.log(model, JSON.stringify(summarize(rows)));
}
console.log('');

console.log('--- Specializations (15 min Model C, 3 backgrounds each) ---');
for (const focus of ['power', 'agility', 'control'] as const) {
  const rows = BACKGROUNDS.map((bg) => {
    const fresh: AthleteState = { ...createInitialAthleteState(bg, T0, 'Alex'), careerStarted: true };
    const started = focus === 'power' ? setPreferredSide(fresh, 'left') : setPreferredSide(fresh, 'right');
    return runSession(started, T0, 900, 'model_c_rival_driven', focus, 2).metrics;
  });
  console.log(`spec_${focus}`, JSON.stringify(summarize(rows)));
}
console.log('');

console.log('--- Player Style: Hands-Off Auto-Match (Model B) vs Tactical Changeover (Model C) at 1x Watch Speed ---');
for (const model of ['model_b_sport_first', 'model_c_rival_driven'] as const) {
  const rows = BACKGROUNDS.map((bg) => {
    const fresh: AthleteState = { ...createInitialAthleteState(bg, T0, 'Alex'), careerStarted: true };
    return runSession(fresh, T0, 900, model, 'balanced', 1).metrics;
  });
  console.log(`${model}_1x`, JSON.stringify(summarize(rows)));
}
console.log('');

console.log('--- Resilience & Edge-Case Verification ---');

const zeroCashResults = BACKGROUNDS.map((bg) => {
  const base = createInitialAthleteState(bg, T0, 'Alex');
  const strained: AthleteState = {
    ...base,
    careerStarted: true,
    economy: { ...base.economy, cashCents: 0 },
    readiness: { energy: 5, nutrition: 10, fatigue: 92, morale: 25 },
  };
  const plan = quickRecoveryPlan(strained, T0);
  const started = startQuickRecovery(strained, T0);
  let s = started.state;
  let t = T0;
  while (s.activeActivity) {
    t = s.activeActivity.endsAtMs;
    s = processClockTick(s, t);
  }
  const canPlay = canPlayLocalFixture(s, nextLocalFixture(s).id) === undefined;
  return {
    bg,
    recoverySec: plan?.seconds ?? 0,
    steps: plan?.activities.length ?? 0,
    endingEnergy: s.readiness.energy,
    endingFatigue: s.readiness.fatigue,
    readyForMatch: canPlay,
  };
});
console.log('zero_cash_recovery', JSON.stringify(zeroCashResults));

{
  const toughTarget = { name: 'Iris & Rafael', axes: { power: 14, agility: 11, control: 13 } };
  const s: AthleteState = {
    ...createInitialAthleteState('cafe_runner', T0, 'Alex'),
    careerStarted: true,
  };
  let losses = 0;
  let playbooks = 0;
  for (let i = 0; i < 5; i++) {
    const m = simulatePracticeMatch(s, `loss-streak:${i}`, toughTarget, 'balanced');
    if (m.winner === 'opponent_pair') {
      losses++;
      const pb = diagnoseMatchDefeat(s, m, toughTarget.axes);
      if (pb.counterMoves.length >= 2) playbooks++;
    }
  }
  console.log('losing_streak_sparring', JSON.stringify({ samples: 5, losses, playbooks, careerCashDelta: 0 }));
}

{
  let s: AthleteState = {
    ...createInitialAthleteState('cafe_runner', T0, 'Alex'),
    careerStarted: true,
  };
  const drill = startActivity(s, 'train_wall_drills', T0);
  let t = drill.state.activeActivity!.endsAtMs;
  s = processClockTick(drill.state, t);
  // Earn 2 wins to unlock sponsorship (30 fans) + development
  for (let i = 0; i < 6 && s.league.totalWins < 2; i++) {
    s = { ...s, readiness: { energy: 100, nutrition: 100, fatigue: 0, morale: 100 } };
    if (needsSeasonPreparation(s)) {
      const d = startActivity(s, 'train_wall_drills', t);
      t = d.state.activeActivity!.endsAtMs;
      s = processClockTick(d.state, t);
    }
    const f = nextLocalFixture(s);
    const res = playLocalFixture(s, f.id, t + 1000, f.ordinal);
    t += 1000;
    s = res.state;
  }
  s = startDevelopment(s, 'attack', t + 1000);
  if (canSignSponsorship(s)) {
    s = signSponsorship(s, t + 1000);
  }
  const return6h = processClockTick(s, t + 1000 + 6 * 3600_000, {
    recordOfflineSummaryIfSignificant: true,
  });
  const return12h = processClockTick(s, t + 1000 + 12 * 3600_000, {
    recordOfflineSummaryIfSignificant: true,
  });
  console.log(
    'offline_return_6h',
    JSON.stringify({
      wasCapped: return6h.offlineSummary?.wasCapped ?? false,
      devCompleted: return6h.offlineSummary?.developmentCompleted?.id ?? null,
      devXp: return6h.offlineSummary?.developmentCompleted?.xp ?? 0,
      sponsorCashCents: return6h.offlineSummary?.sponsorCashCents ?? 0,
    }),
  );
  console.log(
    'offline_return_12h',
    JSON.stringify({
      wasCapped: return12h.offlineSummary?.wasCapped ?? false,
      cappedHours: Math.round(((return12h.offlineSummary?.cappedMs ?? 0) / 3600_000) * 10) / 10,
      devCompleted: return12h.offlineSummary?.developmentCompleted?.id ?? null,
      sponsorCashCents: return12h.offlineSummary?.sponsorCashCents ?? 0,
    }),
  );
}
