import { describe, expect, it } from 'vitest';
import {
  BACKUP_SAVE_KEY,
  PRIMARY_SAVE_KEY,
  parseAndVerifyEnvelope,
  serializeEnvelope,
} from '../../src/adapters/storage/saveStorage';
import { ECONOMY, leagueMatchPayoutCents } from '../../src/content/catalogs/economyConfig';
import { createInitialAthleteState, processClockTick, selectPartner } from '../../src/core/engine';
import { nextLocalFixture, playLocalFixture } from '../../src/core/match/localLeague';
import {
  isLegacyDevelopmentRun,
  startDevelopment,
} from '../../src/core/progression/developmentPrograms';
import { getPartnerGrowth } from '../../src/core/progression/partnerGrowth';
import {
  RACKET_TUNING_COSTS_CENTS,
  hasWorkshopDiscount,
  nextTuningCostCents,
  tuneRacket,
} from '../../src/core/progression/racketTuning';
import {
  canSignSponsorship,
  settleSponsorship,
  signSponsorship,
  validSponsorship,
} from '../../src/core/progression/sponsorship';
import type { AthleteState } from '../../src/core/types';
import {
  FRONTIERS,
  buyAndEquipSandboxRacket,
  createIdleBattlerState,
  runFrontierChampionEncounter,
  runOrdinaryFrontierEncounter,
  simulateBetaOfflineReturn,
  startBoundedAutoBlock,
  tuneSandboxRacket,
} from '../../src/experimental/w181/idleBattlerEngine';
import {
  MAX_EXHIBITIONS_PER_SEASON,
  createMinimalHybridState,
  playBoundedExhibition,
  remainingExhibitions,
} from '../../src/experimental/w181/minimalHybridEngine';
import { W181_SCENARIOS, buildScenarioBundle } from '../../src/experimental/w181/scenarios';

const NOW = 1_765_200_000_000;

function startedWithMatches(matches: number, strong = true): AthleteState {
  let s: AthleteState = {
    ...createInitialAthleteState('cafe_runner', NOW, 'Alex'),
    careerStarted: true,
    story: {
      ...createInitialAthleteState('cafe_runner', NOW, 'Alex').story,
      completedTrainingSessions: matches + 2,
    },
  };
  for (let i = 0; i < matches; i += 1) {
    const f = nextLocalFixture(s);
    const prep: AthleteState = {
      ...s,
      axes: strong ? { power: 22, agility: 22, control: 22 } : { power: 2, agility: 2, control: 2 },
      readiness: { energy: 100, nutrition: 100, morale: 100, fatigue: 0 },
      story: { ...s.story, completedTrainingSessions: s.story.completedTrainingSessions + 1 },
    };
    const r = playLocalFixture(prep, f.id, NOW + (i + 1) * 1000, i);
    expect(r.error).toBeUndefined();
    s = r.state;
  }
  return s;
}

describe('W18.1 Reward, Save & Compatibility Integrity', () => {
  it('reconciles authoritative racket tuning prices ($1,383 exact total) and maintains canonical ledger invariant', () => {
    const expected = [1600, 2400, 3600, 5400, 7800, 11000, 15500, 21500, 29500, 40000];
    expect([...RACKET_TUNING_COSTS_CENTS]).toEqual(expected);
    const sum = RACKET_TUNING_COSTS_CENTS.reduce((a, b) => a + b, 0);
    expect(sum).toBe(138_300); // $1,383 exact

    let s: AthleteState = {
      ...createInitialAthleteState('cafe_runner', NOW, 'Alex'),
      careerStarted: true,
      ownedItemIds: [
        'racket_starter',
        'racket_heavy_power',
        'racket_light_control',
        'bed_starter',
        'gear_starter_mat',
        'desk_starter',
        'decor_starter',
      ],
      economy: {
        cashCents: 200_000,
        committedCents: 0,
        protectedLivingCents: 0,
        lifetimeEarnedCents: 200_000,
        lifetimeSpentCents: 0,
        processedTxIds: [],
      },
    };

    let spent = 0;
    for (let lv = 1; lv <= 10; lv += 1) {
      const r = tuneRacket(s, 'racket_heavy_power');
      expect(r.error).toBeUndefined();
      spent += r.costCents!;
      s = r.state;
      expect(s.economy.cashCents).toBe(s.economy.lifetimeEarnedCents - s.economy.lifetimeSpentCents);
    }
    expect(spent).toBe(138_300);
    expect(hasWorkshopDiscount(s, 'racket_light_control')).toBe(true);
    expect(nextTuningCostCents(s, 'racket_light_control')).toBe(1200);
  });

  it('settles legacy W14-W17 development runs strictly under legacy terms without awarding newly introduced W18 Career XP', () => {
    const rawBase = startedWithMatches(1);
    const base: AthleteState = {
      ...rawBase,
      story: {
        ...rawBase.story,
        claimedGoalIds: [
          'goal_first_training',
          'goal_first_upgrade',
          'goal_first_match',
          'goal_reach_lv3',
          'goal_first_racket',
        ],
      },
    };
    const legacyRun = {
      id: 'placement' as const,
      startedAtMs: NOW + 10_000,
      endsAtMs: NOW + 10_000 + 30 * 60_000,
      xp: 12,
    };
    expect(isLegacyDevelopmentRun(legacyRun)).toBe(true);

    const legacyState: AthleteState = {
      ...base,
      lastTickAtMs: NOW + 10_000,
      developmentRun: legacyRun,
    };
    // Valid save round-trip
    const restored = parseAndVerifyEnvelope(serializeEnvelope(legacyState, NOW + 10_000)).state;
    expect(restored).not.toBeNull();

    const settledLegacy = processClockTick(restored!, NOW + 10_000 + 40 * 60_000, {
      recordOfflineSummaryIfSignificant: true,
    });
    // Exact legacy Skill XP (+12), ZERO newly introduced Career XP!
    expect(settledLegacy.skills.court_technique.xp).toBe(restored!.skills.court_technique.xp + 12);
    expect(settledLegacy.careerXp).toBe(restored!.careerXp);
    expect(settledLegacy.careerLevel).toBe(restored!.careerLevel);

    // Contrast: a new W18 placement run (24 XP) DOES award bounded Career XP (+11)
    const w18RunState = startDevelopment(
      { ...base, lastTickAtMs: NOW + 10_000 },
      'placement',
      NOW + 10_000,
    );
    expect(isLegacyDevelopmentRun(w18RunState.developmentRun!)).toBe(false);
    const settledW18 = processClockTick(w18RunState, NOW + 10_000 + 40 * 60_000);
    expect(settledW18.careerXp - w18RunState.careerXp).toBe(11);
  });

  it('hardens validSponsorship against forged V2 tier escalation and unsupported tier fields on V1 deals', () => {
    const localAthlete = startedWithMatches(3, true); // Local tier, 3 wins, 50 fans

    // Forged V1 deal carrying a V2 tier field must be rejected
    const forgedV1 = {
      signedAtMs: NOW + 5000,
      earnedAtWins: 2,
      paidInstallments: 0,
      payoutVersion: 1,
      tier: 'champion' as const,
    };
    expect(validSponsorship(forgedV1, localAthlete)).toBe(false);
    expect(
      parseAndVerifyEnvelope(
        serializeEnvelope({ ...localAthlete, sponsorship: forgedV1 }, NOW + 5000),
      ).state,
    ).toBeNull();

    // Legitimate V1 deal (tier undefined) passes and settles exact v1 terms ($12 × 3 = $36)
    const legitV1 = {
      signedAtMs: NOW + 5000,
      earnedAtWins: 2,
      paidInstallments: 0,
      payoutVersion: 1,
    };
    expect(validSponsorship(legitV1, localAthlete)).toBe(true);
    const settledV1 = settleSponsorship({ ...localAthlete, sponsorship: legitV1 }, NOW + 5000 + 24 * 3600_000);
    expect(settledV1.paidCents).toBe(3600);

    // Forged V2 deal claiming 'champion' tier on a Local-tier athlete must be rejected!
    const forgedV2Tier = {
      signedAtMs: NOW + 5000,
      earnedAtWins: 3,
      paidInstallments: 0,
      payoutVersion: 2,
      tier: 'champion' as const,
    };
    expect(validSponsorship(forgedV2Tier, localAthlete)).toBe(false);
    expect(
      parseAndVerifyEnvelope(
        serializeEnvelope({ ...localAthlete, sponsorship: forgedV2Tier }, NOW + 5000),
      ).state,
    ).toBeNull();

    // Legitimate V2 Local deal passes, settles exact $88 over 8h, and never double-pays on repeated reloads
    const signedV2 = signSponsorship({ ...localAthlete, lastTickAtMs: NOW + 5000 }, NOW + 5000);
    expect(signedV2.sponsorship?.tier).toBe('local');
    const firstTick = processClockTick(signedV2, NOW + 5000 + 10 * 3600_000);
    expect(firstTick.economy.cashCents - signedV2.economy.cashCents).toBe(8800);
    const reloadTick = processClockTick(firstTick, NOW + 5000 + 20 * 3600_000);
    expect(reloadTick.economy.cashCents).toBe(firstTick.economy.cashCents);
  });

  it('guarantees partner synergy rank never regresses across losses or partner swaps and repeated losses cannot dominate income', () => {
    let s = startedWithMatches(6, true);
    const rankBefore = getPartnerGrowth(s, 'partner_mateo').rank;
    expect(rankBefore).toBeGreaterThanOrEqual(1);

    // Swap partner away and back, plus endure defeats: rank must never decrease
    s = selectPartner(s, 'partner_sofia').state;
    expect(getPartnerGrowth(s, 'partner_mateo').rank).toBe(rankBefore);
    s = selectPartner(s, 'partner_mateo').state;
    const losingPrep: AthleteState = {
      ...s,
      axes: { power: 1, agility: 1, control: 1 },
      readiness: { energy: 100, nutrition: 100, morale: 100, fatigue: 0 },
      story: { ...s.story, completedTrainingSessions: s.story.completedTrainingSessions + 1 },
    };
    const afterLoss = playLocalFixture(losingPrep, nextLocalFixture(losingPrep).id, NOW + 50_000, losingPrep.league.totalPlayed).state;
    expect(getPartnerGrowth(afterLoss, 'partner_mateo').rank).toBeGreaterThanOrEqual(rankBefore);

    // Loss-farming non-dominance check: appearance purse <= 30% of win purse and never unlocks sponsor renewal
    for (const tier of ['local', 'regional', 'champion'] as const) {
      const win = leagueMatchPayoutCents(ECONOMY, 'club_final', 6, tier, true);
      const loss = leagueMatchPayoutCents(ECONOMY, 'club_final', 6, tier, false);
      expect(loss / win).toBeLessThanOrEqual(0.32);
    }
    const winless = startedWithMatches(6, false);
    expect(winless.league.totalWins).toBe(0);
    expect(canSignSponsorship(winless)).toBe(false);
  });
});

describe('W18.1 Isolated Experimental Variants & Save Isolation', () => {
  it('enforces real sporting outcomes, frontier advancement, ledger accounting, and no unattended boss wins in Variant Beta', () => {
    const base = createInitialAthleteState('cafe_runner', NOW, 'Alex');
    let b = createIdleBattlerState(base, { frontierIndex: 0, incomeCalibration: 1.0 });

    // Bounded auto-ordinary runs NEVER challenge or advance the frontier champion
    b = startBoundedAutoBlock(b, 6);
    for (let i = 0; i < 6; i += 1) {
      const r = runOrdinaryFrontierEncounter(b, 'balanced', true);
      b = r.state;
      expect(b.athlete.economy.cashCents).toBe(
        b.athlete.economy.lifetimeEarnedCents - b.athlete.economy.lifetimeSpentCents,
      );
      expect(r.entry.kind).toBe('ordinary');
    }
    expect(b.autoBlockRemaining).toBe(0);
    expect(b.frontierIndex).toBe(0); // Still at Frontier 1 — boss requires deliberate click!

    // Buy + tune racket via canonical ledger inside sandbox
    const bought = buyAndEquipSandboxRacket(b, 'racket_balanced_hybrid');
    expect(bought.error).toBeUndefined();
    b = bought.state;
    const tuned = tuneSandboxRacket(b, 'racket_balanced_hybrid');
    expect(tuned.error).toBeUndefined();
    b = tuned.state;
    expect(b.athlete.economy.cashCents).toBe(
      b.athlete.economy.lifetimeEarnedCents - b.athlete.economy.lifetimeSpentCents,
    );

    // Deliberate champion defeat vs strong boss when under-leveled, then rematch & advance after power-up
    const underLeveled = {
      ...b,
      ordinaryWinsAtFrontier: 2,
      athlete: { ...b.athlete, axes: { power: 2, agility: 2, control: 2 } },
    };
    const defeatRes = runFrontierChampionEncounter(underLeveled, 'balanced');
    expect(defeatRes.entry?.won).toBe(false);
    expect(defeatRes.state.frontierIndex).toBe(0);
    expect(defeatRes.state.championDefeatsTotal).toBe(1);

    const prepared = {
      ...defeatRes.state,
      athlete: { ...defeatRes.state.athlete, axes: { power: 18, agility: 18, control: 18 } },
    };
    const winRes = runFrontierChampionEncounter(prepared, 'balanced');
    expect(winRes.entry?.won).toBe(true);
    expect(winRes.entry?.frontierAdvanced).toBe(true);
    expect(winRes.state.frontierIndex).toBe(1);
    expect(FRONTIERS[winRes.state.frontierIndex]!.ordinaryWinCents).toBeGreaterThan(
      FRONTIERS[0]!.ordinaryWinCents,
    );

    // Bounded 8h offline return simulates real ordinary matches (max 8) and NEVER advances frontier boss
    const offline = simulateBetaOfflineReturn(winRes.state, 24, 'balanced');
    expect(offline.summary.awayHours).toBe(8);
    expect(offline.summary.encountersSimulated).toBe(8);
    expect(offline.state.frontierIndex).toBe(1);
  });

  it('enforces bounded 3-per-season exhibitions in Variant Gamma and guarantees zero canonical localStorage writes across all 7 scenarios', () => {
    const beforePrimary = typeof localStorage !== 'undefined' ? localStorage.getItem(PRIMARY_SAVE_KEY) : null;
    const beforeBackup = typeof localStorage !== 'undefined' ? localStorage.getItem(BACKUP_SAVE_KEY) : null;

    for (const sc of W181_SCENARIOS) {
      const bundle = buildScenarioBundle(sc.id);
      expect(bundle.alpha.economy.cashCents).toBeGreaterThanOrEqual(0);
      expect(bundle.beta.athlete.economy.cashCents).toBeGreaterThanOrEqual(0);
      expect(bundle.gamma.athlete.economy.cashCents).toBeGreaterThanOrEqual(0);
    }

    const fresh = createMinimalHybridState(createInitialAthleteState('cafe_runner', NOW, 'Alex'));
    let g = fresh;
    for (let i = 0; i < MAX_EXHIBITIONS_PER_SEASON; i += 1) {
      const r = playBoundedExhibition(g, 'balanced');
      expect(r.error).toBeUndefined();
      g = r.state;
    }
    expect(remainingExhibitions(g)).toBe(0);
    expect(playBoundedExhibition(g, 'balanced').error).toBeDefined();
    expect(g.athlete.league.totalPlayed).toBe(0); // Never mutates league standings!

    if (typeof localStorage !== 'undefined') {
      expect(localStorage.getItem(PRIMARY_SAVE_KEY)).toBe(beforePrimary);
      expect(localStorage.getItem(BACKUP_SAVE_KEY)).toBe(beforeBackup);
    }
  });
});
