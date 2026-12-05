// W19 reference comparison, adapted from unchanged W18.1 benchmark.
import { EQUIPMENT_CATALOG } from '../src/content/catalogs/gameCatalog';
import {
  allocateAxisPoint,
  canStartActivity,
  createInitialAthleteState,
  processClockTick,
  startActivity,
} from '../src/core/engine';
import { canOrderEquipment, equipOwnedItem, orderEquipment } from '../src/core/delivery/delivery';
import {
  canPlayLocalFixture,
  needsSeasonPreparation,
  nextLocalFixture,
  playLocalFixture,
} from '../src/core/match/localLeague';
import { simulatePracticeMatch, type PracticeMatch } from '../src/core/match/practiceMatch';
import { competitionProgress } from '../src/core/match/competitionLadder';
import { getRivalProfile } from '../src/core/match/rivalProfiles';
import { developmentAvailable, startDevelopment } from '../src/core/progression/developmentPrograms';
import { moveHome } from '../src/core/progression/housing';
import { quickRecoveryPlan, startQuickRecovery } from '../src/core/progression/preparation';
import { canTuneRacket, getRacketTuningLevel, tuneRacket } from '../src/core/progression/racketTuning';
import { contractOfferAvailable, signSeasonContract } from '../src/core/progression/seasonContracts';
import { canSignSponsorship, signSponsorship } from '../src/core/progression/sponsorship';
import type { AthleteState, BackgroundId, PrimaryAxisId } from '../src/core/types';
import { recordPairProgress } from '../src/core/world/pairHistory';
import {
  buyAndEquipSandboxRacket,
  canChallengeFrontierChampion,
  createIdleBattlerState,
  runFrontierChampionEncounter,
  runOrdinaryFrontierEncounter,
  runQuickPrepSession,
  simulateBetaOfflineReturn,
  spendSandboxAxisPoint,
  tuneSandboxRacket,
  type IncomeCalibration,
} from '../src/experimental/w181/idleBattlerEngine';
import {
  createMinimalHybridState,
  playBoundedExhibition,
  remainingExhibitions,
} from '../src/experimental/w181/minimalHybridEngine';

const BASE_T0 = 1_765_200_000_000;
const BACKGROUNDS: readonly BackgroundId[] = ['cafe_runner', 'club_intern', 'weekend_recreational'];
const SEEDS = [0, 1, 2, 3, 4] as const; // 15 matched runs per variant

function playbackSecAt2x(match: PracticeMatch): number {
  let ms = 0;
  for (const ev of match.events) {
    const strokes = ev.rally?.strokes ?? [];
    if (strokes.length === 0) {
      ms += 430;
    } else {
      for (const st of strokes) {
        ms += st.shot === 'lob' ? 500 : st.shot === 'smash' ? 340 : 410;
      }
      ms += 260;
    }
  }
  return Math.max(8, Math.round(ms / 1000));
}

interface StatsSummary {
  mean: number;
  median: number;
  min: number;
  max: number;
  std: number;
}

function summarize(nums: number[]): StatsSummary {
  const sorted = [...nums].sort((a, b) => a - b);
  const n = sorted.length;
  const mean = sorted.reduce((a, b) => a + b, 0) / n;
  const median = n % 2 === 1 ? sorted[Math.floor(n / 2)]! : (sorted[n / 2 - 1]! + sorted[n / 2]!) / 2;
  const variance = sorted.reduce((acc, x) => acc + (x - mean) ** 2, 0) / n;
  return {
    mean: Number(mean.toFixed(2)),
    median: Number(median.toFixed(2)),
    min: Number(sorted[0]!.toFixed(2)),
    max: Number(sorted[n - 1]!.toFixed(2)),
    std: Number(Math.sqrt(variance).toFixed(2)),
  };
}

interface RunTelemetry {
  bg: BackgroundId;
  seed: number;
  modeledActiveSec: number;
  engineElapsedSec: number;
  activeMatchPlaybackSec: number;
  passiveEncounterSec: number;
  recoverySec: number;
  mandatoryInputs: number;
  recoveryInputs: number;
  optionalStrategicDecisions: number;
  completedEncounters: number;
  unfinishedEncounters: number;
  wins: number;
  settledActiveCashCents: number;
  settledOfflineCashCents: number;
  actualSpentCents: number;
  endingCashCents: number;
  upgradesCompleted: number;
  racketLv: number;
  careerLevel: number | null;
  delta?: {
    ordinaryWins: number; ordinaryMatches: number; championMatches: number; championWins: number;
    championDefeats: number; firstWinSec: number | null; firstContractSec: number | null;
    firstChampionSec: number | null; gearSec: number | null; openingLosses: number;
    earnedXp: number; frontierAdvanced: number; installedInvestments: number;
  };
  frontierOrTier: number;
  bossDefeats: number;
  bossWins: number;
  ledgerInvariantOk: boolean;
}

function spendPointsBalanced(s: AthleteState): { state: AthleteState; spent: number } {
  let cur = s;
  let spent = 0;
  const order: PrimaryAxisId[] = ['control', 'agility', 'power'];
  while (cur.unspentAxisPoints > 0) {
    const lowest = [...order].sort((a, b) => cur.axes[a] - cur.axes[b])[0]!;
    const r = allocateAxisPoint(cur, lowest);
    if (r.error) break;
    cur = r.state;
    spent += 1;
  }
  return { state: cur, spent };
}

/**
 * Shared canonical Alpha (W18 Hybrid B+D) & Gamma (Minimal Hybrid) runner.
 * Strictly honors canonical ledger, engine clock, delivery times, and match playback times.
 */
function runCanonicalOrGamma(
  bg: BackgroundId,
  seed: number,
  activeBudgetSec: number,
  opts: {
    isGamma?: boolean;
    allowWork?: boolean;
    equipmentMode?: 'discrete_only' | 'linear_no_milestones' | 'h51_family';
  } = {},
): RunTelemetry {
  const t0 = BASE_T0 + seed * 1_000_000 + BACKGROUNDS.indexOf(bg) * 100_000;
  let s: AthleteState = { ...createInitialAthleteState(bg, t0, 'Alex'), careerStarted: true };
  let now = t0;
  let gamma = opts.isGamma ? createMinimalHybridState(s) : null;
  const startCash = s.economy.cashCents;

  let activeMatchPlaybackSec = 0;
  let passiveEncounterSec = 0;
  let recoverySec = 0;
  let mandatoryInputs = 0;
  let recoveryInputs = 0;
  let optionalStrategicDecisions = 0;
  let completedEncounters = 0;
  let unfinishedEncounters = 0;
  let wins = 0;
  let upgradesCompleted = 0;
  let workDone = 0;

  const equipMode = opts.equipmentMode ?? 'h51_family';
  const targetRacket = 'racket_balanced_hybrid' as const;

  const tryReinvest = () => {
    // 1. Spend unspent attribute points
    const pts = spendPointsBalanced(s);
    if (pts.spent > 0) {
      s = pts.state;
      optionalStrategicDecisions += pts.spent;
    }
    // 2. Equip owned specialized racket if better
    if (s.ownedItemIds.includes(targetRacket) && s.equippedItems.racket !== targetRacket) {
      s = equipOwnedItem(s, targetRacket).state;
    }
    // 3. Order specialized racket first, then room items if discrete_only
    if (!s.ownedItemIds.includes(targetRacket) && canOrderEquipment(s, targetRacket).allowed) {
      const ord = orderEquipment(s, targetRacket, now);
      if (!ord.error) {
        s = ord.state;
        upgradesCompleted += 1;
        optionalStrategicDecisions += 1;
      }
    }
    // 4. Tune specialized racket (for h51_family or linear_no_milestones)
    if (equipMode !== 'discrete_only' && s.ownedItemIds.includes(targetRacket)) {
      while (canTuneRacket(s, targetRacket).allowed) {
        const res = tuneRacket(s, targetRacket);
        if (res.error) break;
        s = res.state;
        upgradesCompleted += 1;
        optionalStrategicDecisions += 1;
      }
    }
    // 5. Room upgrades & housing if affordable
    for (const roomId of ['bed_recovery_daybed', 'gear_mobility_kit', 'desk_film_station'] as const) {
      if (!s.ownedItemIds.includes(roomId) && canOrderEquipment(s, roomId).allowed) {
        const ord = orderEquipment(s, roomId, now);
        if (!ord.error) {
          s = ord.state;
          upgradesCompleted += 1;
          optionalStrategicDecisions += 1;
        }
      }
    }
    if (s.story.home === 'spare_room' && s.economy.cashCents >= 16500) {
      const mv = moveHome(s, 'rental');
      if (!mv.error) {
        s = mv.state;
        upgradesCompleted += 1;
        optionalStrategicDecisions += 1;
      }
    }
    // 6. Season contract & sponsorship
    if (contractOfferAvailable(s)) {
      const signed = signSeasonContract(s, 'development');
      if (!signed.error) {
        s = signed.state;
        optionalStrategicDecisions += 1;
      }
    }
    if (canSignSponsorship(s)) {
      s = signSponsorship(s, now);
      optionalStrategicDecisions += 1;
    }
  };

  let guard = 0;
  while (now - t0 < activeBudgetSec * 1000 && guard < 400) {
    guard += 1;
    tryReinvest();

    const remSec = activeBudgetSec - (now - t0) / 1000;
    if (remSec < 8) break;

    // Optional opening work shifts when allowWork = true (controlled opening comparison)
    if (opts.allowWork && workDone < 3 && canStartActivity(s, 'work_cafe_shift').allowed) {
      const started = startActivity(s, 'work_cafe_shift', now);
      if (!started.error && started.state.activeActivity) {
        const durSec = started.state.activeActivity.durationMs / 1000;
        if (durSec <= remSec) {
          now = started.state.activeActivity.endsAtMs;
          s = processClockTick(started.state, now);
          workDone += 1;
          mandatoryInputs += 1;
          continue;
        }
      }
    }

    // Play league fixture if ready
    const fix = nextLocalFixture(s);
    if (!canPlayLocalFixture(s, fix.id)) {
      const played = playLocalFixture(s, fix.id, now, fix.ordinal, 'balanced');
      if (!played.error && played.receipt) {
        const playSec = playbackSecAt2x(played.receipt.match);
        if (playSec > remSec) {
          unfinishedEncounters += 1;
          break; // Strictly do NOT settle unfinished encounter!
        }
        s = played.state;
        now += playSec * 1000;
        s = processClockTick(s, now);
        activeMatchPlaybackSec += playSec;
        completedEncounters += 1;
        if (played.receipt.match.winner === 'player_pair') wins += 1;
        mandatoryInputs += 1;
        continue;
      }
    }

    // Variant Gamma: optionally run bounded exhibitions (up to 3/season) when waiting or between seasons
    if (opts.isGamma && gamma) {
      gamma = { ...gamma, athlete: s };
      if (remainingExhibitions(gamma) > 0 && remSec >= 15) {
        const exh = playBoundedExhibition(gamma, 'balanced');
        if (!exh.error && exh.receipt) {
          const exhSec = playbackSecAt2x(exh.receipt.match);
          if (exhSec > remSec) {
            unfinishedEncounters += 1;
            break;
          }
          gamma = exh.state;
          s = gamma.athlete;
          now += exhSec * 1000;
          s = processClockTick(s, now);
          activeMatchPlaybackSec += exhSec;
          completedEncounters += 1;
          if (exh.receipt.won) wins += 1;
          mandatoryInputs += 1;
          continue;
        }
      }
    }

    // Season warm-up drill when required
    if (needsSeasonPreparation(s) && canStartActivity(s, 'train_wall_drills').allowed) {
      const started = startActivity(s, 'train_wall_drills', now);
      if (!started.error && started.state.activeActivity) {
        const durSec = started.state.activeActivity.durationMs / 1000;
        if (durSec > remSec) break;
        now = started.state.activeActivity.endsAtMs;
        s = processClockTick(started.state, now);
        mandatoryInputs += 1;
        continue;
      }
    }

    // Recovery when blocked or low readiness
    const rec = quickRecoveryPlan(s, now);
    if (rec) {
      if (rec.seconds > remSec) break;
      const started = startQuickRecovery(s, now);
      if (!started.error) {
        now += rec.seconds * 1000;
        s = processClockTick(started.state, now);
        recoverySec += rec.seconds;
        recoveryInputs += 1;
        mandatoryInputs += 1;
        continue;
      }
    }

    // Fallback free wall drill
    if (canStartActivity(s, 'train_wall_drills').allowed) {
      const started = startActivity(s, 'train_wall_drills', now);
      if (!started.error && started.state.activeActivity) {
        const durSec = started.state.activeActivity.durationMs / 1000;
        if (durSec > remSec) break;
        now = started.state.activeActivity.endsAtMs;
        s = processClockTick(started.state, now);
        mandatoryInputs += 1;
        continue;
      }
    }
    break;
  }

  tryReinvest();

  // Start bounded offline development + sponsor before 8h away check
  if (canSignSponsorship(s)) s = signSponsorship(s, now);
  if (developmentAvailable(s) && !s.developmentRun) {
    s = startDevelopment(s, 'camp', now);
  }
  const activeEarned = s.economy.lifetimeEarnedCents - startCash;
  const cashBeforeOffline = s.economy.cashCents;
  const afterOffline = processClockTick(s, now + 8 * 3600_000, { recordOfflineSummaryIfSignificant: true });
  const offlineCash = afterOffline.economy.cashCents - cashBeforeOffline;

  const tierRank =
    competitionProgress(afterOffline).tier.id === 'champion'
      ? 2
      : competitionProgress(afterOffline).tier.id === 'regional'
        ? 1
        : 0;

  return {
    bg,
    seed,
    modeledActiveSec: Math.round((now - t0) / 1000),
    engineElapsedSec: Math.round((afterOffline.lastTickAtMs - t0) / 1000),
    activeMatchPlaybackSec,
    passiveEncounterSec,
    recoverySec,
    mandatoryInputs,
    recoveryInputs,
    optionalStrategicDecisions,
    completedEncounters,
    unfinishedEncounters,
    wins,
    settledActiveCashCents: activeEarned,
    settledOfflineCashCents: offlineCash,
    actualSpentCents: afterOffline.economy.lifetimeSpentCents,
    endingCashCents: afterOffline.economy.cashCents,
    upgradesCompleted,
    racketLv: getRacketTuningLevel(afterOffline, targetRacket),
    careerLevel: afterOffline.careerLevel,
    frontierOrTier: tierRank,
    bossDefeats: 0,
    bossWins: 0,
    ledgerInvariantOk:
      afterOffline.economy.cashCents ===
      afterOffline.economy.lifetimeEarnedCents - afterOffline.economy.lifetimeSpentCents,
  };
}

/**
 * Fair Isolated Variant Beta (Champion-Gated Sports Idle Battler) runner.
 * Ordinary auto sets follow the Beta sandbox ticker. Deliberate champion challenges use modeled 2x playback.
 * Strictly uses real `simulatePracticeMatch` & canonical ledger — zero fake cash printing!
 */
function runVariantBeta(
  bg: BackgroundId,
  seed: number,
  activeBudgetSec: number,
  calibration: IncomeCalibration,
): RunTelemetry {
  const t0 = BASE_T0 + seed * 1_000_000 + BACKGROUNDS.indexOf(bg) * 100_000;
  const initAthlete = createInitialAthleteState(bg, t0, 'Alex');
  let b = createIdleBattlerState(initAthlete, { frontierIndex: 0, incomeCalibration: calibration });
  const startCash = b.athlete.economy.cashCents;

  let elapsedSec = 0;
  let activeMatchPlaybackSec = 0;
  let passiveEncounterSec = 0;
  let recoverySec = 0;
  let mandatoryInputs = 0;
  let recoveryInputs = 0;
  let optionalStrategicDecisions = 0;
  let completedEncounters = 0;
  let unfinishedEncounters = 0;
  let wins = 0;
  let upgradesCompleted = 0;

  const targetRacket = 'racket_balanced_hybrid' as const;

  const tryReinvestBeta = () => {
    const order: PrimaryAxisId[] = ['control', 'agility', 'power'];
    while (b.athlete.unspentAxisPoints > 0) {
      const lowest = [...order].sort((a, x) => b.athlete.axes[a] - b.athlete.axes[x])[0]!;
      b = spendSandboxAxisPoint(b, lowest);
      optionalStrategicDecisions += 1;
    }
    if (
      !b.athlete.ownedItemIds.includes(targetRacket) &&
      b.athlete.economy.cashCents >= EQUIPMENT_CATALOG[targetRacket]!.priceCents
    ) {
      const bought = buyAndEquipSandboxRacket(b, targetRacket);
      if (!bought.error) {
        b = bought.state;
        upgradesCompleted += 1;
        optionalStrategicDecisions += 1;
      }
    }
    if (b.athlete.ownedItemIds.includes(targetRacket)) {
      while (canTuneRacket(b.athlete, targetRacket).allowed) {
        const res = tuneSandboxRacket(b, targetRacket);
        if (res.error) break;
        b = res.state;
        upgradesCompleted += 1;
        optionalStrategicDecisions += 1;
      }
    }
  };

  const ordinaryAutoSec = 1.8;
  let ordinarySinceBossTry = 0;
  let guard = 0;
  while (elapsedSec < activeBudgetSec && guard < 2500) {
    guard += 1;
    tryReinvestBeta();

    const remSec = activeBudgetSec - elapsedSec;
    if (remSec < ordinaryAutoSec) break;

    // Deliberately challenge Frontier Champion once unlocked & after prepping (2+ ordinary sets since last attempt)
    const canBoss = canChallengeFrontierChampion(b).allowed;
    if (canBoss && (b.championAttemptsAtFrontier === 0 || ordinarySinceBossTry >= 3)) {
      const res = runFrontierChampionEncounter(b, 'balanced');
      if (res.entry) {
        const playSec = playbackSecAt2x(res.entry.match);
        if (playSec > remSec) {
          unfinishedEncounters += 1;
          break;
        }
        b = res.state;
        elapsedSec += playSec;
        activeMatchPlaybackSec += playSec;
        completedEncounters += 1;
        if (res.entry.won) wins += 1;
        mandatoryInputs += 1; // Deliberate boss initiation
        ordinarySinceBossTry = 0;
        // If defeated by champion, run a quick prep session (16s) before resuming ordinary sets
        if (!res.entry.won && elapsedSec + 16 <= activeBudgetSec) {
          b = runQuickPrepSession(b);
          elapsedSec += 16;
          recoverySec += 16;
          recoveryInputs += 1;
          mandatoryInputs += 1;
        }
        continue;
      }
    }

    // Run bounded auto-ordinary block (up to 6 encounters, 1 input starts the block!)
    const blockCount = Math.min(6, Math.floor(remSec / ordinaryAutoSec));
    if (blockCount <= 0) {
      unfinishedEncounters += 1;
      break;
    }
    mandatoryInputs += 1; // 1 tap starts bounded 6-set auto block
    for (let k = 0; k < blockCount; k += 1) {
      const r = runOrdinaryFrontierEncounter(b, 'balanced', true);
      b = r.state;
      elapsedSec += ordinaryAutoSec;
      passiveEncounterSec += ordinaryAutoSec;
      completedEncounters += 1;
      ordinarySinceBossTry += 1;
      if (r.entry.won) wins += 1;
      tryReinvestBeta();
      if (canChallengeFrontierChampion(b).allowed && b.championAttemptsAtFrontier === 0) break;
    }
  }

  tryReinvestBeta();
  const activeEarned = b.athlete.economy.lifetimeEarnedCents - startCash;
  const offline = simulateBetaOfflineReturn(b, 8, 'balanced');
  b = offline.state;

  return {
    bg,
    seed,
    modeledActiveSec: elapsedSec,
    engineElapsedSec: elapsedSec + 8 * 3600,
    activeMatchPlaybackSec,
    passiveEncounterSec,
    recoverySec,
    mandatoryInputs,
    recoveryInputs,
    optionalStrategicDecisions,
    completedEncounters,
    unfinishedEncounters,
    wins,
    settledActiveCashCents: activeEarned,
    settledOfflineCashCents: offline.summary.cashCents,
    actualSpentCents: b.athlete.economy.lifetimeSpentCents,
    endingCashCents: b.athlete.economy.cashCents,
    upgradesCompleted,
    racketLv: getRacketTuningLevel(b.athlete, targetRacket),
    careerLevel: b.athlete.careerLevel,
    frontierOrTier: b.frontierIndex,
    bossDefeats: b.championDefeatsTotal,
    bossWins: b.championWinsTotal,
    ledgerInvariantOk:
      b.athlete.economy.cashCents ===
      b.athlete.economy.lifetimeEarnedCents - b.athlete.economy.lifetimeSpentCents,
  };
}

function aggregateRuns(label: string, runs: RunTelemetry[]) {
  const winRates = runs.map((r) => (r.completedEncounters > 0 ? (r.wins / r.completedEncounters) * 100 : 0));
  const distinctWinRates = new Set(winRates.map((w) => w.toFixed(1))).size;
  const delta = runs.flatMap(run => run.delta ? [run.delta] : []);
  const moments = (key: 'firstWinSec' | 'firstContractSec' | 'firstChampionSec' | 'gearSec') => {
    const reached = delta.flatMap(run => run[key] === null ? [] : [run[key]]);
    return { reached: reached.length, missed: delta.length - reached.length, seconds: reached.length ? summarize(reached) : null };
  };
  const winPct = (wins: 'ordinaryWins' | 'championWins', matches: 'ordinaryMatches' | 'championMatches') => {
    const outcomes = delta.flatMap(run => run[matches] ? [100 * run[wins] / run[matches]] : []);
    return outcomes.length ? summarize(outcomes) : null;
  };
  return {
    label,
    ...(delta.length ? { delta: {
      ordinaryWinRatePct: winPct('ordinaryWins', 'ordinaryMatches'),
      championWinRatePct: winPct('championWins', 'championMatches'),
      championDefeats: summarize(delta.map(run => run.championDefeats)),
      firstVictory: moments('firstWinSec'), firstContract: moments('firstContractSec'),
      firstChampion: moments('firstChampionSec'), firstInvestment: moments('gearSec'),
      openingLosses: summarize(delta.map(run => run.openingLosses)),
      atLeastThreeOpeningLosses: delta.filter(run => run.openingLosses >= 3).length,
      earnedXp: summarize(delta.map(run => run.earnedXp)),
      advancedFrontiers: summarize(delta.map(run => run.frontierAdvanced)),
      installedInvestments: summarize(delta.map(run => run.installedInvestments)),
      perStart: runs.map(({bg, seed, delta}) => ({bg, seed, ...delta})),
    } } : {}),
    runs: runs.length,
    allLedgerOk: runs.every((r) => r.ledgerInvariantOk),
    seedSensitive: distinctWinRates >= 3,
    modeledActiveSec: summarize(runs.map((r) => r.modeledActiveSec)).mean,
    activePlaybackSec: summarize(runs.map((r) => r.activeMatchPlaybackSec)).mean,
    passiveSec: summarize(runs.map((r) => r.passiveEncounterSec)).mean,
    recoverySec: summarize(runs.map((r) => r.recoverySec)).mean,
    recoveryPctTime: Number(
      (
        (runs.reduce((a, r) => a + r.recoverySec, 0) /
          Math.max(1, runs.reduce((a, r) => a + r.modeledActiveSec, 0))) *
        100
      ).toFixed(1),
    ),
    mandatoryInputs: summarize(runs.map((r) => r.mandatoryInputs)),
    recoveryInputsMean: summarize(runs.map((r) => r.recoveryInputs)).mean,
    optionalDecisionsMean: summarize(runs.map((r) => r.optionalStrategicDecisions)).mean,
    completedEncounters: summarize(runs.map((r) => r.completedEncounters)).mean,
    unfinishedEncountersMean: summarize(runs.map((r) => r.unfinishedEncounters)).mean,
    winRatePct: summarize(winRates),
    activeCashDollars: summarize(runs.map((r) => r.settledActiveCashCents / 100)),
    offline8hCashDollars: summarize(runs.map((r) => r.settledOfflineCashCents / 100)),
    actualSpentDollars: summarize(runs.map((r) => r.actualSpentCents / 100)).mean,
    upgradesCompleted: summarize(runs.map((r) => r.upgradesCompleted)),
    racketLv: summarize(runs.map((r) => r.racketLv)),
    careerLevelMean: delta.length ? null : summarize(runs.map(r => r.careerLevel ?? 0)).mean,
    frontierOrTierMean: summarize(runs.map((r) => r.frontierOrTier)).mean,
    bossDefeatsMean: summarize(runs.map((r) => r.bossDefeats)).mean,
    bossWinsMean: summarize(runs.map((r) => r.bossWins)).mean,
  };
}


// W19 uses the exact W18.1 reference runner and its explicit modeled time assumptions.
// Delta uses the same trace-duration function; decisions and opponents are variant-specific.
import { advanceDelta, buyDeltaGear, canPlayChampion, chooseDeltaPerk, collectDelta, createDelta,
  DELTA_ARENA_EVENTS, DELTA_AXES, deltaChapterCount, deltaCupObjective, deltaRival, equipDeltaEdition, gearLimit, improveDeltaAxis, improveDeltaEdition, improveDeltaHome, playDeltaMatch, startDeltaStudy, startDeltaTraining,
  type DeltaState, type DeltaIncomeScale, type DeltaModifierMode, type DeltaOpening, type DeltaTierCostCurve } from '../src/experimental/w19/deltaEngine';

type Policy = 'balanced' | 'gear-first' | 'athlete-first' | 'housing-first';
function deltaInvest(s: DeltaState, policy: Policy, opening: DeltaOpening, costCurve: DeltaTierCostCurve): {state: DeltaState; inputs: number} {
  let inputs=0;
  const apply=(next: DeltaState)=>{if(next!==s){s=next;inputs++;}};
  if(policy==='housing-first') apply(improveDeltaHome(s));
  if(policy!=='athlete-first' || s.matchSeq>=5) apply(buyDeltaGear(s, policy==='gear-first'?10:1));
  if(policy!=='gear-first' && policy!=='housing-first' && s.gearLevel>=5) apply(improveDeltaHome(s));
  const order=[...DELTA_AXES].sort((a,b)=>policy==='athlete-first' ? (a==='power'?-1:b==='power'?1:s.athlete.axes[a]-s.athlete.axes[b]) : s.athlete.axes[a]-s.athlete.axes[b]);
  for(const axis of order) apply(improveDeltaAxis(s,axis));
  if(s.cleared && !s.equipped) apply(chooseDeltaPerk(s,policy==='athlete-first'?'power':'control'));
  if(!s.study) apply(startDeltaStudy(s));
  if (opening !== 'w19') {
    const axis = policy === 'athlete-first' ? 'power' : order[0]!;
    apply(startDeltaTraining(s, axis));
    const edition = policy === 'athlete-first' ? 'overhead' : 'placement';
    apply(improveDeltaEdition(s, edition, costCurve));
    apply(equipDeltaEdition(s, edition));
    if (s.workshop?.[edition] === 12) apply(improveDeltaEdition(s, edition === 'overhead' ? 'placement' : 'overhead', costCurve));
  }
  return {state:s,inputs};
}
function deltaSession(initial: DeltaState, budget: number, policy: Policy, scale: DeltaIncomeScale = 1,
  mode: DeltaModifierMode = 'additive', maxMatches = 300, opening: DeltaOpening = 'club', costCurve: DeltaTierCostCurve = 'steady', scouted = false) {
  const deadlineMs = initial.clockMs + budget * 1000;
  const metrics: NonNullable<RunTelemetry['delta']> = {
    ordinaryWins: 0, ordinaryMatches: 0, championMatches: 0, championWins: 0, championDefeats: 0,
    firstWinSec: null, firstContractSec: null, firstChampionSec: null, gearSec: null, openingLosses: 0,
    earnedXp: 0, frontierAdvanced: 0, installedInvestments: 0,
  };
  let s = initial, inputs = 0, decisions = 0, won = 0, matches = 0, passive = 0;
  let unfinished = 0;
  const trackTimeXp = (previous: DeltaState, current: DeltaState) =>
    (previous.study && !current.study ? previous.study.xp : 0) +
    (previous.training && !current.training ? 24 : 0);
  while (s.clockMs < deadlineMs && matches < maxMatches) {
    const collected = collectDelta(s);
    if (collected !== s) { passive += s.bankCents - collected.bankCents; decisions++; s = collected; }
    const inv = deltaInvest(s, policy, opening, costCurve);
    s = inv.state; decisions += inv.inputs;
    if (metrics.gearSec === null && (s.gearLevel > 0 || s.pending)) metrics.gearSec = (s.clockMs - initial.clockMs) / 1000;
    const champion = canPlayChampion(s) && (opening === 'w19' || metrics.championDefeats % 2 === 0 || metrics.ordinaryMatches % 3 === 0);
    const opponent = deltaRival(s, champion, opening);
    const plan = scouted ? getRivalProfile(opponent.name, opponent.axes).recommendedPlan : opening === 'w19' ? 'balanced' : policy === 'athlete-first' ? 'net_pressure'
      : policy === 'housing-first' ? 'patient_defense' : 'balanced';
    const next = playDeltaMatch(s, champion, plan, undefined, mode, {
      durationMs: match => playbackSecAt2x(match) * 1000, deadlineMs, scale, opening,
    });
    if (next === s || !next.last) { unfinished++; break; }
    matches++; inputs++;
    const elapsed = (next.clockMs - initial.clockMs) / 1000;
    const victory = next.last.match.winner === 'player_pair';
    if (victory) { won++; metrics.firstWinSec ??= elapsed; }
    else if (metrics.firstWinSec === null) metrics.openingLosses++;
    if (s.wins === 0 && next.wins > 0) metrics.firstContractSec = elapsed;
    if (champion) {
      metrics.championMatches++;
      if (victory) { metrics.championWins++; metrics.firstChampionSec ??= elapsed; }
      else metrics.championDefeats++;
    } else {
      metrics.ordinaryMatches++;
      if (victory) metrics.ordinaryWins++;
    }
    metrics.earnedXp += next.last.xp + trackTimeXp(s, next);
    metrics.frontierAdvanced += Number(next.last.advanced);
    s = next;
  }
  const elapsed = (s.clockMs - initial.clockMs) / 1000;
  const result = advanceDelta(s, deadlineMs, scale, unfinished > 0);
  metrics.earnedXp += trackTimeXp(s, result);
  metrics.installedInvestments = result.gearLevel + (result.workshop?.placement ?? 0) + (result.workshop?.overhead ?? 0);
  return {state: result, elapsed, inputs, decisions, won, matches, passive, unfinished, metrics};
}
function runDelta(bg: BackgroundId, seed: number, budget: number, opening: DeltaOpening, scouted = false): RunTelemetry {
  const t0 = BASE_T0 + seed * 1_000_000 + BACKGROUNDS.indexOf(bg) * 100_000;
  const initial = createDelta(t0, bg), active = deltaSession(initial, budget, 'balanced', 1, 'additive', 300, opening, 'steady', scouted);
  const before = collectDelta(active.state), after = collectDelta(advanceDelta(before, before.clockMs + 8 * 3600000));
  const e = after.athlete.economy;
  return {bg,seed,modeledActiveSec:budget,engineElapsedSec:budget+28800,activeMatchPlaybackSec:active.elapsed,
    passiveEncounterSec:0,recoverySec:0,mandatoryInputs:active.inputs,recoveryInputs:0,optionalStrategicDecisions:active.decisions,
    completedEncounters:active.matches,unfinishedEncounters:active.unfinished,wins:active.won,
    settledActiveCashCents:before.athlete.economy.lifetimeEarnedCents-initial.athlete.economy.lifetimeEarnedCents,
    settledOfflineCashCents:e.cashCents-before.athlete.economy.cashCents,actualSpentCents:e.lifetimeSpentCents,
    endingCashCents:e.cashCents,upgradesCompleted:active.metrics.installedInvestments+active.state.housing,racketLv:after.gearLevel,
    careerLevel:null,frontierOrTier:after.cleared,bossDefeats:active.metrics.championDefeats,bossWins:active.metrics.championWins,
    delta:active.metrics,ledgerInvariantOk:e.cashCents===e.lifetimeEarnedCents-e.lifetimeSpentCents};
}
function longRun(bg:BackgroundId,seed:number,policy:Policy,frequency:number,matchesPerVisit:number,scale:DeltaIncomeScale,mode:DeltaModifierMode,horizon=730,costCurve:DeltaTierCostCurve='steady'){
  const t0=BASE_T0+seed*1_000_000+BACKGROUNDS.indexOf(bg)*100_000;
  let s=createDelta(t0,bg), passive=0, inputs=0, decisions=0;
  const snapshots=[];
  for(let day=1;day<=horizon;day++){
    if(frequency === 0 ? (day + seed) % 7 !== 0 && (day + 2 * seed) % 5 < 2 : (day-1)%frequency===0){
      s=advanceDelta(s,t0+(day-1)*86400000,scale);
      passive+=s.bankCents;s=collectDelta(s);
      const result=deltaSession(s,300,policy,scale,mode,matchesPerVisit,'club',costCurve);
      s=result.state;passive+=result.passive;inputs+=result.inputs;decisions+=result.decisions;
    }
    if([1,7,30,90,180,365,730].includes(day)){
      const e=s.athlete.economy;
      if(e.cashCents!==e.lifetimeEarnedCents-e.lifetimeSpentCents || !Number.isSafeInteger(e.cashCents) || s.gearLevel>gearLimit(s) || s.cleared>4)throw Error('Delta long-run invariant');
      snapshots.push({day,matches:s.matchSeq,wins:s.wins,cleared:s.cleared,titles:s.titles,cash:e.cashCents/100,passive:passive/100,spent:e.lifetimeSpentCents/100,gear:s.gearLevel,housing:s.housing,axes:s.athlete.axes,xp:s.xp,inputs,decisions,openInvestmentSteps:gearLimit(s)-s.gearLevel+3-s.housing+DELTA_AXES.reduce((n,a)=>n+30-s.athlete.axes[a],0)+3-s.learned.length,tierII:s.workshop ?? null,openTierIIInvestments:s.cleared < 2 ? 0 : 26 - ((s.workshop?.placement ?? -1) + 1) - ((s.workshop?.overhead ?? -1) + 1),unseenChapters:deltaChapterCount(s)-s.seenChapters});
    }
  }
  return {bg,seed,policy,frequency,matchesPerVisit,scale,mode,costCurve,snapshots};
}
function scopedBuildChecks() {
  const builds = {
    balanced: { power: 24, agility: 24, control: 24 },
    power: { power: 30, agility: 21, control: 21 },
    agility: { power: 21, agility: 30, control: 21 },
    control: { power: 21, agility: 21, control: 30 },
  };
  const scope = createDelta(BASE_T0);
  const arena = { ...scope, cleared: 4 };
  return DELTA_ARENA_EVENTS.flatMap(event => Object.entries(builds).flatMap(([build, axes]) =>
    (['balanced', 'net_pressure', 'patient_defense'] as const).map(plan => {
      const rival = deltaRival(arena, true, 'club', event);
      const samples = BACKGROUNDS.flatMap((background, i) => Array.from({ length: 20 }, (_, seed) => {
        const athlete = createDelta(BASE_T0, background).athlete;
        // Candidate role guidance lets the athlete always complement the current partner's preferred side.
        // It does not allocate partner stats and is evaluated as an isolated projection.
        const partner = 'partner_lucas';
        let story = athlete.story;
        for (let set = 0; set < 15; set++) story = recordPairProgress(story, partner, 'match', set < 9);
        const normal: AthleteState = { ...athlete, axes, story, selectedPartnerId: partner,
          partnerChemistry: { ...athlete.partnerChemistry, [partner]: 94 },
          readiness: { energy: 80, nutrition: 80, morale: 80, fatigue: 0 },
        };
        const matchSeed = 'w20-build-' + i + ':' + seed;
        const outcome = (state: AthleteState) => {
          const match = simulatePracticeMatch(state, matchSeed, rival, plan);
          return {won:match.winner === 'player_pair', mastery:deltaCupObjective(event,match,2).achieved, legacyMastery:deltaCupObjective(event,match,1).achieved};
        };
        return { usual: outcome(normal), guided: outcome({ ...normal, preferredSide: 'left' }) };
      }));
      return { event, rival: rival.name, build, plan, matches: samples.length,
        defaultRoleWins: samples.filter(s => s.usual.won).length,
        guidedRoleWins: samples.filter(s => s.guided.won).length,
        defaultRoleMastery: samples.filter(s => s.usual.mastery).length,
        guidedRoleMastery: samples.filter(s => s.guided.mastery).length,
        legacyDefaultRoleMastery: samples.filter(s => s.usual.legacyMastery).length,
        legacyGuidedRoleMastery: samples.filter(s => s.guided.legacyMastery).length };
    }),
  ));
}
const compare=[];
for(const budget of [300,900,1800,3600]){
  const cases:[string,(bg:BackgroundId,seed:number)=>RunTelemetry][]=[
    ['Alpha',(bg,seed)=>runCanonicalOrGamma(bg,seed,budget,{isGamma:false})],
    ['Beta-0.35',(bg,seed)=>runVariantBeta(bg,seed,budget,0.35)],
    ['Beta-1.0',(bg,seed)=>runVariantBeta(bg,seed,budget,1)],
    ['Gamma',(bg,seed)=>runCanonicalOrGamma(bg,seed,budget,{isGamma:true})],
    ['Delta-W19 opening',(bg,seed)=>runDelta(bg,seed,budget,'w19')],
    ['Delta-W20',(bg,seed)=>runDelta(bg,seed,budget,'club')],
    ['Delta-easier opening',(bg,seed)=>runDelta(bg,seed,budget,'gentle')],
    ['Delta-scouted',(bg,seed)=>runDelta(bg,seed,budget,'club',true)],
  ];
  for(const [label,fn] of cases){
    const runs=BACKGROUNDS.flatMap(bg=>SEEDS.map(seed=>fn(bg,seed)));
    const aggregate=aggregateRuns(label,runs);
    if(!aggregate.allLedgerOk)throw Error('Ledger mismatch '+label);
    compare.push({budget, ...aggregate});
    console.log('SHORT',JSON.stringify({budget,label,matches:aggregate.completedEncounters,winRate:aggregate.winRatePct,inputs:aggregate.mandatoryInputs,activeCash:aggregate.activeCashDollars,offlineCash:aggregate.offline8hCashDollars,spentCash:aggregate.actualSpentDollars,upgrades:aggregate.upgradesCompleted}));
  }
}
const policies:[Policy,number,number][]=[['balanced',1,1],['gear-first',1,3],['balanced',3,2],['balanced',0,2],['athlete-first',1,2],['housing-first',1,1]];
const long=BACKGROUNDS.flatMap(bg=>SEEDS.slice(0,2).flatMap(seed => policies.map(([policy,freq,matches])=>longRun(bg,seed,policy,freq,matches,1,'additive'))));
const sensitivity=BACKGROUNDS.flatMap(bg=>([0.5,1,1.5] as const).flatMap(scale=>(['additive','percentage'] as const)
  .flatMap(mode=>(['steady','low-entry'] as const).map(curve=>longRun(bg,1,'balanced',1,2,scale,mode,90,curve)))));
const openingTail = (['w19', 'club', 'gentle'] as const).flatMap(opening =>
  (['balanced', 'gear-first', 'athlete-first', 'housing-first'] as const).map(policy => {
    const samples = BACKGROUNDS.flatMap((bg, i) => Array.from({length: 20}, (_, seed) =>
      deltaSession(createDelta(BASE_T0 + seed * 1_000_000 + i * 100_000, bg), 300, policy, 1, 'additive', 300, opening).metrics));
    return {opening, policy, samples: samples.length, firstVictory: samples.filter(s => s.firstWinSec !== null).length,
      atLeastThreeOpeningLosses: samples.filter(s => s.openingLosses >= 3).length, maxOpeningLosses: Math.max(...samples.map(s => s.openingLosses))};
  }));
for(const r of long)console.log('LONG',JSON.stringify({bg:r.bg,policy:r.policy,frequency:r.frequency,days:r.snapshots}));
for(const r of sensitivity)console.log('SENSITIVITY',JSON.stringify({bg:r.bg,scale:r.scale,mode:r.mode,last:r.snapshots.at(-1)}));
import {mkdirSync,writeFileSync} from 'node:fs';
mkdirSync('artifacts/w19',{recursive:true});
const builds = scopedBuildChecks();
for (const event of DELTA_ARENA_EVENTS) {
  const cases = builds.filter(b=>b.event===event);
  if (!cases.some(b=>b.defaultRoleMastery>0 || b.guidedRoleMastery>0)) throw Error('Unattainable mastery: '+event);
  console.log('MASTERY',JSON.stringify({event,cases:cases.length,samples:cases.reduce((n,b)=>n+b.matches,0),wins:cases.reduce((n,b)=>n+b.defaultRoleWins,0),mastery:cases.reduce((n,b)=>n+b.defaultRoleMastery,0),legacyMastery:cases.reduce((n,b)=>n+b.legacyDefaultRoleMastery,0),best:cases.reduce((a,b)=>a.defaultRoleMastery>b.defaultRoleMastery?a:b)}));
}
writeFileSync('artifacts/w19/benchmark.json',JSON.stringify({method:'Modeled elapsed time. 15 matched starts per configuration and budget. W19 opening uses original rivals, investment policy, and champion retry policy, with corrected settlement time. Beta ordinary auto uses the sandbox 1.8s scheduled tick. Gamma exhibitions use full modeled 2x playback. Neither is a wall-time measurement. Browser timing is reported separately. Inputs exclude navigation. Long runs are scripted visit schedules. Delta-scouted uses the existing rival recommendation instead of the balanced default at identical starting seeds and investment policy. Scoped build matrix includes three Arena cups and measures optional mastery objective attainment for each recorded simulated set with V1 and V2 evaluated on identical traces. Scoped builds have equal axis sums, not equal XP expenditure.',compare,long,sensitivity,openingTail,builds},null,2));
console.log('W20 BENCHMARK INVARIANTS PASSED');
