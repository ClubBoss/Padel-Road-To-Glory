/**
 * W18.D — Canonical Engine Mathematical Economy & Progression Validation.
 *
 * Exercises the ACTUAL implemented W18 production engine (no mocked formulas!) across:
 * 1. Progression Cliff Verification (S1-S3, S4-S6, S7-S9, S10-S12) across 15 matched careers.
 * 2. Multi-Horizon Balance Audit: 5m, 15m, 30m, 1h, Day 1, Day 7, Day 30, Day 90, Day 180
 *    under 3 session schedules (Casual Short, Active, Irregular Return).
 * 3. Controlled Strategy Matrix:
 *    - 3 Specializations (Power/Heavy, Agility/Light, Control/Hybrid)
 *    - Sport-Only (0 work shifts) vs Mixed
 *    - Fixed-Partner vs Counter-Swap
 *    - Auto-Watch vs Tactical Changeover
 *    - Zero-Cash & Repeated-Loss Recovery
 *    - 1h, 2h, 4h, 8h, 12h (capped) Offline Returns.
 */

import {
  allocateAxisPoint,
  canStartActivity,
  createInitialAthleteState,
  processClockTick,
  selectPartner,
  setPreferredSide,
  startActivity,
} from '../src/core/engine';
import { orderEquipment, canOrderEquipment, equipOwnedItem } from '../src/core/delivery/delivery';
import {
  beginTacticalFixture,
  canPlayLocalFixture,
  leagueSeason,
  needsSeasonPreparation,
  nextLocalFixture,
  playLocalFixture,
} from '../src/core/match/localLeague';
import { competitionProgress } from '../src/core/match/competitionLadder';
import { getRivalProfile } from '../src/core/match/rivalProfiles';
import { moveHome } from '../src/core/progression/housing';
import { getPartnerGrowth } from '../src/core/progression/partnerGrowth';
import { quickRecoveryPlan, startQuickRecovery } from '../src/core/progression/preparation';
import { canTuneRacket, getRacketTuningLevel, tuneRacket } from '../src/core/progression/racketTuning';
import { contractOfferAvailable, signSeasonContract } from '../src/core/progression/seasonContracts';
import { canSignSponsorship, signSponsorship } from '../src/core/progression/sponsorship';
import { developmentAvailable, startDevelopment } from '../src/core/progression/developmentPrograms';
import { getNextImprovementPreview } from '../src/core/progression/effects';
import { parseAndVerifyEnvelope, serializeEnvelope } from '../src/adapters/storage/saveStorage';
import { PARTNERS_CATALOG } from '../src/content/catalogs/gameCatalog';
import type { AthleteState, BackgroundId, PrimaryAxisId } from '../src/core/types';
import type { MatchPlan } from '../src/core/match/rallyTrace';
import type { PracticeMatch } from '../src/core/match/practiceMatch';

const BASE_T0 = 1_765_000_000_000;
const BACKGROUNDS: readonly BackgroundId[] = ['cafe_runner', 'club_intern', 'weekend_recreational'];
const SEEDS = [0, 1, 2, 3, 4] as const;

function playbackSecAt2x(match: PracticeMatch): number {
  let totalMs = 0;
  for (const ev of match.events) {
    const strokes = ev.rally?.strokes ?? [];
    totalMs += Math.max(1, strokes.length) * 380 + 520;
  }
  return Math.round(totalMs / 1000);
}

interface PlayPolicy {
  spec: 'balanced' | 'power' | 'agility' | 'control';
  sportOnly: boolean;
  counterSwap: boolean;
  tacticalChangeover: boolean;
  delayedGear?: boolean;
}

function chooseAxis(state: AthleteState, spec: PlayPolicy['spec']): PrimaryAxisId {
  if (spec === 'power') return state.axes.power <= state.axes.control + 3 ? 'power' : 'control';
  if (spec === 'agility') return state.axes.agility <= state.axes.control + 3 ? 'agility' : 'control';
  if (spec === 'control') return state.axes.control <= state.axes.agility + 3 ? 'control' : 'agility';
  const { power, agility, control } = state.axes;
  if (control <= power && control <= agility) return 'control';
  if (agility <= power) return 'agility';
  return 'power';
}

function preferredRacket(spec: PlayPolicy['spec']): string {
  if (spec === 'power') return 'racket_heavy_power';
  if (spec === 'agility') return 'racket_light_control';
  if (spec === 'control') return 'racket_light_control';
  return 'racket_balanced_hybrid';
}

function runActiveSession(
  initialState: AthleteState,
  startMs: number,
  budgetSec: number,
  policy: PlayPolicy,
  onMatch?: (season: number, won: boolean, tier: string, effGap: number) => void,
): { state: AthleteState; nowMs: number; matches: number; wins: number; upgrades: number; workShifts: number } {
  let state = initialState;
  let nowMs = startMs;
  const endMs = startMs + budgetSec * 1000;
  let matches = 0;
  let wins = 0;
  let upgrades = 0;
  let workShifts = 0;

  let guard = 0;
  while (nowMs < endMs && guard < 180) {
    guard++;
    // 1. Spend axis points
    while (state.unspentAxisPoints > 0) {
      const r = allocateAxisPoint(state, chooseAxis(state, policy.spec));
      if (r.error) break;
      state = r.state;
    }

    // 2. Sign earned sponsorship or season contract whenever available
    if (canSignSponsorship(state)) {
      state = signSponsorship(state, nowMs);
    }
    if (contractOfferAvailable(state)) {
      const contractId = state.league.totalWins >= 3 ? 'performance' : 'club_ambassador';
      const signed = signSeasonContract(state, contractId);
      if (!signed.error) state = signed.state;
    }

    // 3. Buy preferred specialized racket + key home gear + tune owned racket + housing
    const targetRacket = preferredRacket(policy.spec);
    const delayDone = !policy.delayedGear || state.league.totalPlayed >= 6;
    if (delayDone && !state.ownedItemIds.includes(targetRacket) && canOrderEquipment(state, targetRacket).allowed) {
      const ord = orderEquipment(state, targetRacket, nowMs);
      if (!ord.error) {
        state = ord.state;
        upgrades++;
      }
    } else if (delayDone && state.ownedItemIds.includes(targetRacket) && state.equippedItems.racket !== targetRacket) {
      const eq = equipOwnedItem(state, targetRacket);
      if (!eq.error) state = eq.state;
    }

    // Tune equipped specialized racket when affordable
    if (delayDone && state.equippedItems.racket !== 'racket_starter') {
      const tuneCheck = canTuneRacket(state, state.equippedItems.racket);
      if (tuneCheck.allowed) {
        const t = tuneRacket(state, state.equippedItems.racket);
        if (!t.error) {
          state = t.state;
          upgrades++;
        }
      }
    }

    // Buy next room improvement if affordable
    if (delayDone) {
      const nextGear = getNextImprovementPreview(state);
      if (nextGear?.canOrderNow && nextGear.item.slot !== 'racket') {
        const ord = orderEquipment(state, nextGear.item.id, nowMs);
        if (!ord.error) {
          state = ord.state;
          upgrades++;
        }
      }
    }

    // Upgrade home when comfortably funded
    if ((state.story.home ?? 'spare_room') === 'spare_room' && state.economy.cashCents >= 22000) {
      const m = moveHome(state, 'rental');
      if (m.home) {
        state = m.state;
        upgrades++;
      }
    } else if (state.story.home === 'rental' && state.economy.cashCents >= 34000) {
      const m = moveHome(state, 'loft');
      if (m.home) {
        state = m.state;
        upgrades++;
      }
    }

    // 4. First drill / season warm-up
    if (state.story.completedTrainingSessions === 0 || needsSeasonPreparation(state)) {
      const drillId =
        policy.spec === 'power'
          ? 'train_strength_circuit'
          : policy.spec === 'agility'
            ? 'train_park_run'
            : 'train_wall_drills';
      if (canStartActivity(state, drillId).allowed) {
        const started = startActivity(state, drillId, nowMs);
        if (!started.error && started.state.activeActivity) {
          if (started.state.activeActivity.endsAtMs > endMs) {
            nowMs = endMs;
            state = processClockTick(started.state, nowMs);
            break;
          }
          nowMs = started.state.activeActivity.endsAtMs;
          state = processClockTick(started.state, nowMs);
          continue;
        }
      }
    }

    // 5. Optional mixed-economy work shift (never in sportOnly mode)
    if (!policy.sportOnly && state.economy.cashCents < 5000 && canStartActivity(state, 'work_cafe_shift').allowed) {
      const w = startActivity(state, 'work_cafe_shift', nowMs);
      if (!w.error && w.state.activeActivity && w.state.activeActivity.endsAtMs <= endMs) {
        nowMs = w.state.activeActivity.endsAtMs;
        state = processClockTick(w.state, nowMs);
        workShifts++;
        continue;
      }
    }

    // 6. Play next league fixture
    const fixture = nextLocalFixture(state);
    if (!canPlayLocalFixture(state, fixture.id)) {
      const rivalProfile = getRivalProfile(fixture.rival, fixture.axes);
      if (policy.counterSwap) {
        // Pick partner whose primary axis counters rival's weakest or matches natural side
        const pick =
          fixture.axes.power >= fixture.axes.agility && fixture.axes.power >= fixture.axes.control
            ? 'partner_sofia'
            : fixture.axes.agility >= fixture.axes.control
              ? 'partner_lucas'
              : 'partner_mateo';
        state = selectPartner(state, pick).state;
        const pSide = PARTNERS_CATALOG[pick]!.preferredSide;
        state = setPreferredSide(state, pSide === 'left' ? 'right' : 'left');
      }

      const plan: MatchPlan = rivalProfile.recommendedPlan;
      if (policy.tacticalChangeover) {
        const began = beginTacticalFixture(state, plan);
        if (began.draft) {
          state = began.state;
          const opening = began.draft.choices[plan];
          // Choose best changeover tactic from opening score (realistic tactical adjustment)
          const g2 = opening.events.find(e => e.scoreAfter.gamesPlayer + e.scoreAfter.gamesOpponent === 2);
          const trailing = g2 ? g2.scoreAfter.gamesPlayer < g2.scoreAfter.gamesOpponent : false;
          const shift: MatchPlan = trailing
            ? plan === 'net_pressure'
              ? 'patient_defense'
              : 'net_pressure'
            : plan;
          const watchSec = playbackSecAt2x(began.draft.choices[shift]);
          if (nowMs + watchSec * 1000 > endMs) {
            // Unfinished encounter: do not settle!
            state = { ...state, tacticalFixture: undefined };
            nowMs = endMs;
            break;
          }
          nowMs += watchSec * 1000;
          state = processClockTick(state, nowMs);
          const season = leagueSeason(state);
          const tier = competitionProgress(state).tier.id;
          const played = playLocalFixture(state, fixture.id, nowMs, fixture.ordinal, plan, {
            tactic: shift,
            preview: opening,
          });
          if (!played.error && played.receipt) {
            state = played.state;
            matches++;
            const won = played.receipt.match.winner === 'player_pair';
            if (won) wins++;
            const pAxes = getPartnerGrowth(state, state.selectedPartnerId).effectiveAxes;
            const pairSum = (state.axes.power + pAxes.power + state.axes.agility + pAxes.agility + state.axes.control + pAxes.control) / 2;
            const rivalSum = fixture.axes.power + fixture.axes.agility + fixture.axes.control;
            onMatch?.(season, won, tier, pairSum - rivalSum);
            continue;
          }
        }
      } else {
        const played = playLocalFixture(state, fixture.id, nowMs, fixture.ordinal, plan);
        if (!played.error && played.receipt) {
          const watchSec = playbackSecAt2x(played.receipt.match);
          if (nowMs + watchSec * 1000 > endMs) {
            nowMs = endMs;
            break;
          }
          nowMs += watchSec * 1000;
          state = processClockTick(played.state, nowMs);
          matches++;
          const won = played.receipt.match.winner === 'player_pair';
          if (won) wins++;
          const pAxes = getPartnerGrowth(state, state.selectedPartnerId).effectiveAxes;
          const pairSum = (state.axes.power + pAxes.power + state.axes.agility + pAxes.agility + state.axes.control + pAxes.control) / 2;
          const rivalSum = fixture.axes.power + fixture.axes.agility + fixture.axes.control;
          onMatch?.(leagueSeason(state), won, competitionProgress(state).tier.id, pairSum - rivalSum);
          continue;
        }
      }
    }

    // 7. Quick free recovery
    const rec = quickRecoveryPlan(state, nowMs);
    if (rec && nowMs + rec.seconds * 1000 <= endMs) {
      const started = startQuickRecovery(state, nowMs);
      if (!started.error) {
        state = started.state;
        while (state.activeActivity && state.activeActivity.endsAtMs <= endMs) {
          nowMs = state.activeActivity.endsAtMs;
          state = processClockTick(state, nowMs);
        }
        continue;
      }
    }

    // Fallback: free drill if idle with budget left
    if (canStartActivity(state, 'train_wall_drills').allowed && nowMs + 16_000 <= endMs) {
      const d = startActivity(state, 'train_wall_drills', nowMs);
      if (!d.error && d.state.activeActivity) {
        nowMs = d.state.activeActivity.endsAtMs;
        state = processClockTick(d.state, nowMs);
        continue;
      }
    }

    nowMs = endMs;
    state = processClockTick(state, nowMs);
    break;
  }

  return { state, nowMs, matches, wins, upgrades, workShifts };
}

// ============================================================================
// 1. W18 CANONICAL PROGRESSION CLIFF CHECK (15 matched careers × 12 seasons = 540 matches)
// ============================================================================
console.log('=== 1. W18 CANONICAL PROGRESSION CLIFF VERIFICATION (15 careers × 36 matches) ===');
const cliffBuckets: Record<string, { played: number; won: number; gapSum: number }> = {};
for (const bg of BACKGROUNDS) {
  for (const seed of SEEDS) {
    const t0 = BASE_T0 + seed * 997_000;
    let state: AthleteState = { ...createInitialAthleteState(bg, t0, 'Alex'), careerStarted: true };
    let nowMs = t0;
    // Simulate up to 36 matches (12 seasons) across realistic sessions + offline gaps
    for (let day = 0; day < 18 && state.league.totalPlayed < 36; day++) {
      const sess = runActiveSession(
        state,
        nowMs,
        900, // 15m active session
        { spec: 'balanced', sportOnly: true, counterSwap: false, tacticalChangeover: true },
        (season, won, _tier, gap) => {
          const key = season <= 3 ? 'S1-S3' : season <= 6 ? 'S4-S6' : season <= 9 ? 'S7-S9' : 'S10-S12';
          const b = cliffBuckets[key] ?? (cliffBuckets[key] = { played: 0, won: 0, gapSum: 0 });
          b.played++;
          if (won) b.won++;
          b.gapSum += gap;
        },
      );
      state = sess.state;
      nowMs = sess.nowMs;
      if (canSignSponsorship(state)) state = signSponsorship(state, nowMs);
      if (developmentAvailable(state) && !state.developmentRun) {
        state = startDevelopment(state, 'camp', nowMs);
      }
      nowMs += 8 * 3600_000;
      state = processClockTick(state, nowMs, { recordOfflineSummaryIfSignificant: true });
      // Verify save integrity every day
      const verified = parseAndVerifyEnvelope(serializeEnvelope(state, nowMs)).state;
      if (!verified) throw new Error(`Save validation failed at day ${day} bg=${bg} seed=${seed}`);
    }
  }
}
for (const [k, b] of Object.entries(cliffBuckets)) {
  console.log(k, JSON.stringify({ matches: b.played, winRatePct: Math.round((b.won / b.played) * 1000) / 10, rawPairGap: Math.round((b.gapSum / b.played) * 10) / 10 }));
}

// ============================================================================
// 2. MULTI-HORIZON PROGRESSION AUDIT: 5m, 15m, 30m, 1h, Day 1, 7, 30, 90, 180
// ============================================================================
console.log('\n=== 2. MULTI-HORIZON AUDIT (5m / 15m / 30m / 1h / Day 1 / 7 / 30 / 90 / 180) ===');

for (const schedule of [
  { name: 'Casual_10m_Daily', sessionSec: 600, gapHours: 23.8, everyNDays: 1 },
  { name: 'Active_25m_Daily', sessionSec: 1500, gapHours: 23.5, everyNDays: 1 },
  { name: 'Irregular_15m_Every2d', sessionSec: 900, gapHours: 47.7, everyNDays: 2 },
] as const) {
  let state: AthleteState = { ...createInitialAthleteState('cafe_runner', BASE_T0, 'Alex'), careerStarted: true };
  let nowMs = BASE_T0;
  const snapshots: Record<string, unknown> = {};

  // Short active horizons on Day 0 (5m, 15m, 30m, 1h)
  if (schedule.name === 'Active_25m_Daily') {
    for (const [label, deltaSec] of [
      ['5m', 300],
      ['15m', 600],
      ['30m', 900],
      ['1h', 1800],
    ] as const) {
      const r = runActiveSession(state, nowMs, deltaSec, {
        spec: 'balanced',
        sportOnly: true,
        counterSwap: false,
        tacticalChangeover: true,
      });
      state = r.state;
      nowMs = r.nowMs;
      snapshots[label] = {
        matches: state.league.totalPlayed,
        wins: state.league.totalWins,
        level: state.careerLevel,
        cashDollars: Math.round(state.economy.cashCents / 100),
        racketLv: getRacketTuningLevel(state, state.equippedItems.racket),
        tier: competitionProgress(state).tier.id,
        partnerRank: getPartnerGrowth(state, state.selectedPartnerId).rank,
      };
    }
  }

  // Day 1, 7, 30, 90, 180
  let sDay: AthleteState = { ...createInitialAthleteState('cafe_runner', BASE_T0, 'Alex'), careerStarted: true };
  let tDay = BASE_T0;
  for (let day = 1; day <= 180; day++) {
    if (day % schedule.everyNDays === 0) {
      const r = runActiveSession(sDay, tDay, schedule.sessionSec, {
        spec: 'balanced',
        sportOnly: true,
        counterSwap: false,
        tacticalChangeover: true,
      });
      sDay = r.state;
      tDay = r.nowMs;
      if (canSignSponsorship(sDay)) sDay = signSponsorship(sDay, tDay);
      if (developmentAvailable(sDay) && !sDay.developmentRun) {
        sDay = startDevelopment(sDay, 'camp', tDay);
      }
    }
    tDay += Math.round(schedule.gapHours * 3600_000);
    sDay = processClockTick(sDay, tDay, { recordOfflineSummaryIfSignificant: true });

    if ([1, 7, 30, 90, 180].includes(day)) {
      snapshots[`Day${day}`] = {
        matches: sDay.league.totalPlayed,
        winPct: sDay.league.totalPlayed ? Math.round((sDay.league.totalWins / sDay.league.totalPlayed) * 1000) / 10 : 0,
        level: sDay.careerLevel,
        cashDollars: Math.round(sDay.economy.cashCents / 100),
        spentDollars: Math.round(sDay.economy.lifetimeSpentCents / 100),
        racketLv: getRacketTuningLevel(sDay, sDay.equippedItems.racket),
        home: sDay.story.home ?? 'shared_room',
        tier: competitionProgress(sDay).tier.id,
        partnerRank: getPartnerGrowth(sDay, sDay.selectedPartnerId).rank,
      };
    }
  }
  console.log(schedule.name, JSON.stringify(snapshots));
}

// ============================================================================
// 3. CONTROLLED STRATEGY MATRIX (15-match careers × 3 backgrounds × 3 seeds = 9 runs each)
// ============================================================================
console.log('\n=== 3. CONTROLLED STRATEGY MATRIX (9 runs each × 1800s active + 8h offline) ===');
const strategies: { name: string; policy: PlayPolicy }[] = [
  { name: 'SportOnly_Power_Heavy', policy: { spec: 'power', sportOnly: true, counterSwap: false, tacticalChangeover: true } },
  { name: 'SportOnly_Agility_Light', policy: { spec: 'agility', sportOnly: true, counterSwap: false, tacticalChangeover: true } },
  { name: 'SportOnly_Control_Light', policy: { spec: 'control', sportOnly: true, counterSwap: false, tacticalChangeover: true } },
  { name: 'SportOnly_Balanced_Hybrid', policy: { spec: 'balanced', sportOnly: true, counterSwap: false, tacticalChangeover: true } },
  { name: 'Mixed_WithWork_Hybrid', policy: { spec: 'balanced', sportOnly: false, counterSwap: false, tacticalChangeover: true } },
  { name: 'AutoWatch_FixedPartner', policy: { spec: 'balanced', sportOnly: true, counterSwap: false, tacticalChangeover: false } },
  { name: 'Tactical_CounterSwap', policy: { spec: 'balanced', sportOnly: true, counterSwap: true, tacticalChangeover: true } },
  { name: 'DelayedGear_SportOnly', policy: { spec: 'balanced', sportOnly: true, counterSwap: false, tacticalChangeover: true, delayedGear: true } },
];

for (const st of strategies) {
  let totMatches = 0;
  let totWins = 0;
  let totUpgrades = 0;
  let totCash = 0;
  let totWork = 0;
  for (const bg of BACKGROUNDS) {
    for (const seed of [0, 1, 2]) {
      const t0 = BASE_T0 + seed * 777_000;
      let s: AthleteState = { ...createInitialAthleteState(bg, t0, 'Alex'), careerStarted: true };
      const r = runActiveSession(s, t0, 1800, st.policy);
      s = r.state;
      totMatches += r.matches;
      totWins += r.wins;
      totUpgrades += r.upgrades;
      totCash += s.economy.cashCents;
      totWork += r.workShifts;
    }
  }
  console.log(
    st.name,
    JSON.stringify({
      avgMatches: Math.round((totMatches / 9) * 10) / 10,
      winPct: Math.round((totWins / Math.max(1, totMatches)) * 1000) / 10,
      avgUpgrades: Math.round((totUpgrades / 9) * 10) / 10,
      avgCashDollars: Math.round(totCash / 900),
      avgWorkShifts: Math.round((totWork / 9) * 10) / 10,
    }),
  );
}

// ============================================================================
// 4. OFFLINE RETURN INTERVALS (1h, 2h, 4h, 8h, 12h capped)
// ============================================================================
console.log('\n=== 4. OFFLINE RETURN INTERVALS (Local vs Regional vs Champions) ===');
for (const tier of ['local', 'regional', 'champion'] as const) {
  const row: Record<string, { sponsorDollars: number; skillXp: number; careerXp: number; capped: boolean }> = {};
  for (const hours of [1, 2, 4, 8, 12]) {
    const base = createInitialAthleteState('cafe_runner', BASE_T0, 'Alex');
    const played = tier === 'champion' ? 12 : tier === 'regional' ? 6 : 3;
    const wins = tier === 'champion' ? 7 : tier === 'regional' ? 3 : 2;
    let s: AthleteState = {
      ...base,
      careerStarted: true,
      story: { ...base.story, completedTrainingSessions: 2 },
      league: { ...base.league, totalPlayed: played, totalWins: wins },
    };
    s = signSponsorship(s, BASE_T0);
    s = startDevelopment(s, hours >= 4 ? 'camp' : hours >= 2 ? 'attack' : 'movement', BASE_T0);
    const ret = processClockTick(s, BASE_T0 + hours * 3600_000, { recordOfflineSummaryIfSignificant: true });
    row[`${hours}h`] = {
      sponsorDollars: Math.round((ret.offlineSummary?.sponsorCashCents ?? 0) / 100),
      skillXp: ret.lastDevelopment?.xp ?? 0,
      careerXp: ret.careerXp - s.careerXp,
      capped: Boolean(ret.offlineSummary?.wasCapped),
    };
  }
  console.log(tier, JSON.stringify(row));
}
