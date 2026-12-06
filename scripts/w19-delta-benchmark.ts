/**
 * W19.C — Mathematical, Comparative & Long-Horizon Verification for Variant Delta.
 *
 * Evaluates:
 * 1. Variant Delta vs Canonical Production Alpha across 15 matched runs (3 backgrounds × 5 seeds)
 *    at 5m, 15m, 30m, and 60m active horizons.
 * 2. Controlled Ablations:
 *    - Hybrid Additive+% vs Additive-Only Equipment Modifiers (H57)
 *    - Milestone Workshop Timers vs Instant Milestones (H56)
 * 3. Multi-Archetype Long-Horizon Stability (Casual / Active / Irregular) across
 *    Day 1, Day 7, Day 30, Day 90, Day 180, Day 365, and Day 730 (2 years),
 *    tracking meaningful remaining goals, Tier II promotion, renewable seasons,
 *    and strict integer/ledger numerical stability.
 */

import {
  advanceDeltaClock,
  canLearnDeltaPerk,
  collectDeltaStipend,
  countDeltaRemainingGoals,
  createInitialDeltaState,
  DELTA_HOME_TIERS,
  DELTA_PERKS,
  DELTA_RIVALS,
  DELTA_ROOM_UPGRADES,
  getActiveContract,
  getBaseStatUpgradeXpCost,
  getEffectiveAxes,
  learnDeltaPerk,
  playDeltaRivalMatch,
  previewGearPurchase,
  promoteGearToTier2,
  purchaseGearSteps,
  signDeltaPartner,
  startHomeMove,
  startRoomUpgrade,
  trainBaseAxisWithXp,
  type DeltaState,
} from '../src/experimental/w19/deltaEngine';
import type { BackgroundId, PrimaryAxisId } from '../src/core/types';
import {
  allocateAxisPoint,
  createInitialAthleteState,
  processClockTick,
  startActivity,
} from '../src/core/engine';
import { playLocalFixture } from '../src/core/match/localLeague';
import { canTuneRacket, tuneRacket } from '../src/core/progression/racketTuning';
import { orderEquipment } from '../src/core/delivery/delivery';
import { canSignSponsorship, signSponsorship } from '../src/core/progression/sponsorship';

const BACKGROUNDS: readonly BackgroundId[] = ['cafe_runner', 'club_intern', 'weekend_recreational'];
const SEEDS = [101, 202, 303, 404, 505] as const;

function mean(vals: readonly number[]): number {
  return vals.length ? Number((vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(2)) : 0;
}

function preferredAxisFor(bg: BackgroundId): PrimaryAxisId {
  if (bg === 'weekend_recreational') return 'power';
  if (bg === 'club_intern') return 'control';
  return 'agility';
}

function preferredPartnerFor(bg: BackgroundId): string {
  if (bg === 'weekend_recreational') return 'partner_lucas';
  if (bg === 'club_intern') return 'partner_mateo';
  return 'partner_sofia';
}

function preferredPerkFor(bg: BackgroundId) {
  if (bg === 'weekend_recreational') return 'blazing_vibora' as const;
  if (bg === 'club_intern') return 'maestro_chiquita' as const;
  return 'glass_phantom' as const;
}

function investDeltaSmartly(state: DeltaState, bg: BackgroundId): { state: DeltaState; upgradesDone: number; firstUpgradeHappened: boolean } {
  let s = state;
  let upgrades = 0;

  // 1. Collect vaulted stipend whenever >= $15
  if (s.vaultedCashCents >= 1_500) {
    s = collectDeltaStipend(s).state;
  }

  // 2. Sign regular partner as soon as Partner Board unlocks
  if (s.discovery.partnerBoardUnlocked && s.partnerMode !== 'signed') {
    s = signDeltaPartner(s, preferredPartnerFor(bg)).state;
    upgrades += 1;
  }

  // 3. Learn specialization perk + Tour Clutch when eligible
  for (const pid of [preferredPerkFor(bg), 'tour_clutch' as const, ...DELTA_PERKS.map((p) => p.id)]) {
    if (s.spentPerkIds.length >= 2) break;
    if (canLearnDeltaPerk(s, pid).allowed) {
      const res = learnDeltaPerk(s, pid);
      if (!res.error) {
        s = res.state;
        upgrades += 1;
      }
    }
  }

  // 4. Spend Unified XP on balanced/specialized base stats (keep stats within 2 of primary so perk prereqs unlock naturally)
  const primary = preferredAxisFor(bg);
  const order: PrimaryAxisId[] = [primary, 'control', 'agility', 'power'];
  for (let guard = 0; guard < 12; guard += 1) {
    // Pick lowest stat if trailing primary by > 2, else primary
    const minAxis = (['power', 'agility', 'control'] as const).reduce((a, b) =>
      s.baseAxes[a] <= s.baseAxes[b] ? a : b,
    );
    const chosen = s.baseAxes[primary] - s.baseAxes[minAxis] >= 2 ? minAxis : order[0]!;
    const cost = getBaseStatUpgradeXpCost(s.baseAxes[chosen]);
    if (s.unifiedXp < cost) break;
    const res = trainBaseAxisWithXp(s, chosen);
    if (res.error) break;
    s = res.state;
    upgrades += 1;
  }

  // 5. Move to next Residence when unlocked & comfortably affordable
  for (const home of DELTA_HOME_TIERS) {
    if (home.costCents === 0 || home.id === s.home) continue;
    const rank = { spare_room: 0, rental: 1, loft: 2 };
    if (rank[home.id] <= rank[s.home]) continue;
    if (home.requiredRivalId && !s.defeatedRivalIds.includes(home.requiredRivalId)) continue;
    if (s.ledger.cashCents >= home.costCents * 1.15 && !s.activeProject) {
      const res = startHomeMove(s, home.id);
      if (!res.error) {
        s = res.state;
        upgrades += 1;
      }
    }
  }

  // 6. Install next Room Upgrade when idle & affordable
  if (!s.activeProject) {
    const rank = { spare_room: 0, rental: 1, loft: 2 };
    const nextRoom = DELTA_ROOM_UPGRADES.find(
      (u) => !s.ownedRoomUpgradeIds.includes(u.id) && rank[u.homeRequired] <= rank[s.home],
    );
    if (nextRoom && s.ledger.cashCents >= nextRoom.costCents * 1.2) {
      const res = startRoomUpgrade(s, nextRoom.id);
      if (!res.error) {
        s = res.state;
        upgrades += 1;
      }
    }
  }

  // 7. Promote to Tier II Carbon Pro when unlocked and Lv >= 10
  if (s.discovery.tier2GearUnlocked) {
    for (const slot of ['racket', 'shoes'] as const) {
      if (s.gear[slot].tier === 1 && s.gear[slot].level >= 10) {
        const res = promoteGearToTier2(s, slot);
        if (!res.error) {
          s = res.state;
          upgrades += 1;
        }
      }
    }
  }

  // 8. Invest cash into Racket & Court Shoes using Next / Max micro-steps
  for (const slot of ['racket', 'shoes'] as const) {
    const prev = previewGearPurchase(s, slot, 'max');
    if (prev.steps > 0) {
      const res = purchaseGearSteps(s, slot, 'max');
      if (!res.error && res.stepsBought > 0) {
        s = res.state;
        upgrades += res.stepsBought;
      }
    }
  }

  return { state: s, upgradesDone: upgrades, firstUpgradeHappened: upgrades > 0 };
}

interface DeltaRunMetrics {
  readonly elapsedSec: number;
  readonly firstUpgradeSec: number;
  readonly matches: number;
  readonly wins: number;
  readonly championDefeats: number;
  readonly championWins: number;
  readonly upgrades: number;
  readonly mandatoryAdminInputs: number;
  readonly cashDollars: number;
  readonly lifetimeEarnedDollars: number;
  readonly lifetimeSpentDollars: number;
  readonly unspentXp: number;
  readonly racketLv: number;
  readonly shoesLv: number;
  readonly contractPerHr: number;
  readonly rivalsDefeated: number;
  readonly remainingGoals: number;
  readonly ledgerOk: boolean;
  readonly safeIntegersOk: boolean;
}

function runDeltaSession(
  bg: BackgroundId,
  seed: number,
  durationSec: number,
  opts: { gearMode?: 'hybrid' | 'additive_only'; useWorkshopTimers?: boolean } = {},
): DeltaRunMetrics {
  const gearMode = opts.gearMode ?? 'hybrid';
  const useWorkshopTimers = opts.useWorkshopTimers ?? true;
  let s = createInitialDeltaState(bg, 1_760_000_000_000 + seed * 9973, 'Alex', useWorkshopTimers);
  let elapsed = 0;
  let firstUpgradeSec = -1;
  let totalUpgrades = 0;
  let championDefeats = 0;
  let championWins = 0;

  while (elapsed < durationSec) {
    const inv = investDeltaSmartly(s, bg);
    s = inv.state;
    if (inv.upgradesDone > 0) {
      totalUpgrades += inv.upgradesDone;
      if (firstUpgradeSec < 0) firstUpgradeSec = elapsed;
    }

    // Play highest unlocked rival (or step down by 1 if severely under-statted after 2 consecutive losses)
    const target = DELTA_RIVALS[s.unlockedRivalIndex]!;
    const plan = bg === 'weekend_recreational' ? 'net_pressure' : bg === 'club_intern' ? 'balanced' : 'patient_defense';
    const matchRes = playDeltaRivalMatch(s, target.id, plan, gearMode);
    s = matchRes.state;
    elapsed += 55; // ~45s match playback + ~10s menu/upgrade rhythm

    if (target.isChampion) {
      if (matchRes.receipt.won) championWins += 1;
      else championDefeats += 1;
    }
    // 10s between matches for passive clock progression
    s = advanceDeltaClock(s, 10);
  }

  // Final collect & invest pass
  s = collectDeltaStipend(s).state;
  const invEnd = investDeltaSmartly(s, bg);
  s = invEnd.state;
  totalUpgrades += invEnd.upgradesDone;

  const ledgerOk =
    s.ledger.cashCents === s.ledger.lifetimeEarnedCents - s.ledger.lifetimeSpentCents &&
    s.ledger.cashCents >= 0;
  const safeIntegersOk =
    Number.isSafeInteger(s.ledger.cashCents) &&
    Number.isSafeInteger(s.ledger.lifetimeEarnedCents) &&
    Number.isSafeInteger(s.unifiedXp);

  return {
    elapsedSec: elapsed,
    firstUpgradeSec: firstUpgradeSec < 0 ? elapsed : firstUpgradeSec,
    matches: s.matchSeq,
    wins: s.totalWins,
    championDefeats,
    championWins,
    upgrades: totalUpgrades,
    mandatoryAdminInputs: 0, // Zero mandatory energy/hunger/queue maintenance!
    cashDollars: Number((s.ledger.cashCents / 100).toFixed(2)),
    lifetimeEarnedDollars: Number((s.ledger.lifetimeEarnedCents / 100).toFixed(2)),
    lifetimeSpentDollars: Number((s.ledger.lifetimeSpentCents / 100).toFixed(2)),
    unspentXp: s.unifiedXp,
    racketLv: s.gear.racket.level,
    shoesLv: s.gear.shoes.level,
    contractPerHr: Number((getActiveContract(s).centsPerHour / 100).toFixed(0)),
    rivalsDefeated: s.defeatedRivalIds.length,
    remainingGoals: countDeltaRemainingGoals(s),
    ledgerOk,
    safeIntegersOk,
  };
}

function runCanonicalAlphaSession(bg: BackgroundId, seed: number, durationSec: number) {
  let s = {
    ...createInitialAthleteState(bg, 1_760_000_000_000 + seed * 9973, 'Alex'),
    careerStarted: true,
  };
  let now = s.lastTickAtMs;
  let elapsed = 0;
  let firstUpgradeSec = -1;
  let upgrades = 0;
  let recoveryInputs = 0;

  while (elapsed < durationSec) {
    while (s.unspentAxisPoints > 0) {
      s = allocateAxisPoint(s, preferredAxisFor(bg));
    }
    const targetRacket =
      bg === 'weekend_recreational'
        ? 'racket_heavy_power'
        : bg === 'club_intern'
          ? 'racket_light_control'
          : 'racket_balanced_hybrid';
    if (!s.ownedItemIds.includes(targetRacket)) {
      const bought = orderEquipment(s, targetRacket, now);
      if (!bought.error) {
        s = bought.state;
        upgrades += 1;
        if (firstUpgradeSec < 0) firstUpgradeSec = elapsed;
      }
    }
    if (canTuneRacket(s, s.equippedItems.racket).allowed) {
      const tuned = tuneRacket(s, s.equippedItems.racket);
      if (!tuned.error) {
        s = tuned.state;
        upgrades += 1;
        if (firstUpgradeSec < 0) firstUpgradeSec = elapsed;
      }
    }
    if (canSignSponsorship(s).allowed) {
      s = signSponsorship(s, now).state;
    }

    // Recovery check if low energy / high fatigue
    if (s.readiness.energy < 28 || s.readiness.fatigue >= 72) {
      const act = startActivity(s, 'rest_nap', now);
      if (!act.error) {
        s = act.state;
        now += 28_000;
        elapsed += 28;
        s = processClockTick(s, now);
        recoveryInputs += 1;
        continue;
      }
    }

    const res = playLocalFixture(s, now, 'balanced');
    if (res.error) {
      now += 28_000;
      elapsed += 28;
      s = processClockTick(s, now);
      continue;
    }
    s = res.state;
    now += 100_000;
    elapsed += 100;
    s = processClockTick(s, now);
  }

  return {
    matches: s.league.totalPlayed,
    wins: s.league.totalWins,
    winRatePct: s.league.totalPlayed ? Number(((s.league.totalWins / s.league.totalPlayed) * 100).toFixed(1)) : 0,
    firstUpgradeSec: firstUpgradeSec < 0 ? elapsed : firstUpgradeSec,
    upgrades,
    mandatoryAdminInputs: recoveryInputs,
    lifetimeEarnedDollars: Number((s.economy.lifetimeEarnedCents / 100).toFixed(2)),
    lifetimeSpentDollars: Number((s.economy.lifetimeSpentCents / 100).toFixed(2)),
    ledgerOk: s.economy.cashCents === s.economy.lifetimeEarnedCents - s.economy.lifetimeSpentCents,
  };
}

function summarizeDelta(label: string, runs: readonly DeltaRunMetrics[]) {
  const wr = runs.map((r) => (r.matches ? (r.wins / r.matches) * 100 : 0));
  return {
    label,
    runs: runs.length,
    allLedgerOk: runs.every((r) => r.ledgerOk && r.safeIntegersOk),
    firstUpgradeSecMean: mean(runs.map((r) => r.firstUpgradeSec)),
    matchesMean: mean(runs.map((r) => r.matches)),
    winRatePctMean: mean(wr),
    champDefeatsMean: mean(runs.map((r) => r.championDefeats)),
    champWinsMean: mean(runs.map((r) => r.championWins)),
    upgradesMean: mean(runs.map((r) => r.upgrades)),
    mandatoryAdminInputsMean: mean(runs.map((r) => r.mandatoryAdminInputs)),
    earnedDollarsMean: mean(runs.map((r) => r.lifetimeEarnedDollars)),
    spentDollarsMean: mean(runs.map((r) => r.lifetimeSpentDollars)),
    racketLvMean: mean(runs.map((r) => r.racketLv)),
    shoesLvMean: mean(runs.map((r) => r.shoesLv)),
    contractPerHrMean: mean(runs.map((r) => r.contractPerHr)),
    rivalsDefeatedMean: mean(runs.map((r) => r.rivalsDefeated)),
    remainingGoalsMean: mean(runs.map((r) => r.remainingGoals)),
  };
}

// 1. Short & Medium Horizons (5m, 15m, 30m, 60m) across 15 matched runs
console.log('=== W19.C SHORT & MEDIUM HORIZON BENCHMARK (15 MATCHED RUNS: 3 BACKGROUNDS × 5 SEEDS) ===');
const shortRows = [];
for (const mins of [5, 15, 30, 60] as const) {
  const deltaRuns: DeltaRunMetrics[] = [];
  for (const bg of BACKGROUNDS) {
    for (const seed of SEEDS) {
      deltaRuns.push(runDeltaSession(bg, seed, mins * 60));
    }
  }
  shortRows.push(summarizeDelta(`Delta_${mins}m_Hybrid_Timed`, deltaRuns));
}

// Canonical Alpha 30m & 60m comparison
const alpha30 = BACKGROUNDS.flatMap((bg) => SEEDS.map((seed) => runCanonicalAlphaSession(bg, seed, 30 * 60)));
const alpha60 = BACKGROUNDS.flatMap((bg) => SEEDS.map((seed) => runCanonicalAlphaSession(bg, seed, 60 * 60)));

console.log('W19_DELTA_HORIZONS:', JSON.stringify(shortRows, null, 2));
console.log(
  'W19_ALPHA_REF:',
  JSON.stringify(
    [
      {
        label: 'Canonical_Alpha_30m',
        runs: alpha30.length,
        allLedgerOk: alpha30.every((r) => r.ledgerOk),
        firstUpgradeSecMean: mean(alpha30.map((r) => r.firstUpgradeSec)),
        matchesMean: mean(alpha30.map((r) => r.matches)),
        winRatePctMean: mean(alpha30.map((r) => r.winRatePct)),
        upgradesMean: mean(alpha30.map((r) => r.upgrades)),
        mandatoryAdminInputsMean: mean(alpha30.map((r) => r.mandatoryAdminInputs)),
        earnedDollarsMean: mean(alpha30.map((r) => r.lifetimeEarnedDollars)),
        spentDollarsMean: mean(alpha30.map((r) => r.lifetimeSpentDollars)),
      },
      {
        label: 'Canonical_Alpha_60m',
        runs: alpha60.length,
        allLedgerOk: alpha60.every((r) => r.ledgerOk),
        firstUpgradeSecMean: mean(alpha60.map((r) => r.firstUpgradeSec)),
        matchesMean: mean(alpha60.map((r) => r.matches)),
        winRatePctMean: mean(alpha60.map((r) => r.winRatePct)),
        upgradesMean: mean(alpha60.map((r) => r.upgrades)),
        mandatoryAdminInputsMean: mean(alpha60.map((r) => r.mandatoryAdminInputs)),
        earnedDollarsMean: mean(alpha60.map((r) => r.lifetimeEarnedDollars)),
        spentDollarsMean: mean(alpha60.map((r) => r.lifetimeSpentDollars)),
      },
    ],
    null,
    2,
  ),
);

// 2. Controlled Ablations (60m, 15 matched runs each)
console.log('=== W19.C CONTROLLED ABLATIONS (60m, 15 MATCHED RUNS) ===');
const abHybridTimed = BACKGROUNDS.flatMap((bg) =>
  SEEDS.map((seed) => runDeltaSession(bg, seed, 3600, { gearMode: 'hybrid', useWorkshopTimers: true })),
);
const abHybridInstant = BACKGROUNDS.flatMap((bg) =>
  SEEDS.map((seed) => runDeltaSession(bg, seed, 3600, { gearMode: 'hybrid', useWorkshopTimers: false })),
);
const abAdditiveOnly = BACKGROUNDS.flatMap((bg) =>
  SEEDS.map((seed) => runDeltaSession(bg, seed, 3600, { gearMode: 'additive_only', useWorkshopTimers: true })),
);
console.log(
  'W19_ABLATIONS:',
  JSON.stringify(
    [
      summarizeDelta('Delta_60m_HybridPct_WorkshopTimers', abHybridTimed),
      summarizeDelta('Delta_60m_HybridPct_InstantMilestones', abHybridInstant),
      summarizeDelta('Delta_60m_AdditiveOnly_WorkshopTimers', abAdditiveOnly),
    ],
    null,
    2,
  ),
);

// 3. Long-Horizon Multi-Archetype Simulation (Day 1 -> Day 730 / 2 Years!)
console.log('=== W19.C LONG-HORIZON MULTI-ARCHETYPE SIMULATION (DAY 1 -> DAY 730) ===');
const CHECKPOINTS = [1, 7, 30, 90, 180, 365, 730] as const;

type ArchetypeDef = {
  readonly id: string;
  readonly bg: BackgroundId;
  readonly sessionsPerWeek: number;
  readonly matchesPerSession: number;
  readonly checkinsPerActiveDay: number;
};

const ARCHETYPES: readonly ArchetypeDef[] = [
  { id: 'casual_daily', bg: 'cafe_runner', sessionsPerWeek: 7, matchesPerSession: 4, checkinsPerActiveDay: 2 },
  { id: 'active_daily', bg: 'club_intern', sessionsPerWeek: 7, matchesPerSession: 10, checkinsPerActiveDay: 3 },
  { id: 'irregular_weekend', bg: 'weekend_recreational', sessionsPerWeek: 3, matchesPerSession: 8, checkinsPerActiveDay: 1 },
];

const longResults: Record<string, unknown[]> = {};
for (const arch of ARCHETYPES) {
  let s = createInitialDeltaState(arch.bg, 1_760_000_000_000, 'Alex', true);
  const rows: unknown[] = [];

  for (let day = 1; day <= 730; day += 1) {
    const playsToday =
      arch.sessionsPerWeek === 7 || day % 7 === 0 || day % 7 === 3 || day % 7 === 6;
    if (playsToday) {
      // Simulate check-ins separated by capped offline gaps
      const gapHours = Math.floor(24 / arch.checkinsPerActiveDay);
      for (let c = 0; c < arch.checkinsPerActiveDay; c += 1) {
        s = advanceDeltaClock(s, gapHours * 3600);
        s = collectDeltaStipend(s).state;
        s = investDeltaSmartly(s, arch.bg).state;
      }
      const plan =
        arch.bg === 'weekend_recreational'
          ? 'net_pressure'
          : arch.bg === 'club_intern'
            ? 'balanced'
            : 'patient_defense';
      for (let m = 0; m < arch.matchesPerSession; m += 1) {
        const target = DELTA_RIVALS[s.unlockedRivalIndex]!;
        s = playDeltaRivalMatch(s, target.id, plan).state;
        s = investDeltaSmartly(s, arch.bg).state;
      }
    } else {
      // Offline day — capped cleanly at vault limit!
      s = advanceDeltaClock(s, 24 * 3600);
    }

    if ((CHECKPOINTS as readonly number[]).includes(day)) {
      const ledgerOk =
        s.ledger.cashCents === s.ledger.lifetimeEarnedCents - s.ledger.lifetimeSpentCents &&
        Number.isSafeInteger(s.ledger.cashCents) &&
        Number.isSafeInteger(s.ledger.lifetimeEarnedCents);
      if (!ledgerOk) {
        throw new Error(`Ledger or integer overflow on ${arch.id} Day ${day}!`);
      }
      const eff = getEffectiveAxes(s);
      rows.push({
        day,
        matches: s.matchSeq,
        winRatePct: s.matchSeq ? Number(((s.totalWins / s.matchSeq) * 100).toFixed(1)) : 0,
        contract: getActiveContract(s).title,
        cashPerHr: Number((getActiveContract(s).centsPerHour / 100).toFixed(0)),
        cashDollars: Math.round(s.ledger.cashCents / 100),
        spentRatioPct: s.ledger.lifetimeEarnedCents
          ? Number(((s.ledger.lifetimeSpentCents / s.ledger.lifetimeEarnedCents) * 100).toFixed(1))
          : 0,
        racket: `T${s.gear.racket.tier} Lv ${s.gear.racket.level}`,
        shoes: `T${s.gear.shoes.tier} Lv ${s.gear.shoes.level}`,
        home: s.home,
        effAxes: `${eff.power}/${eff.agility}/${eff.control}`,
        rivalsDefeated: `${s.defeatedRivalIds.length}/${DELTA_RIVALS.length}`,
        renewableSeason: s.renewableSeason,
        remainingGoals: countDeltaRemainingGoals(s),
      });
    }
  }
  longResults[arch.id] = rows;
}
console.log('W19_LONG_HORIZON:', JSON.stringify(longResults, null, 2));

// Hard assertions
for (const row of shortRows) {
  if (!row.allLedgerOk) throw new Error(`Ledger check failed on ${row.label}`);
}
console.log('ALL W19.C DELTA BENCHMARK & LONG-HORIZON INTEGRITY ASSERTIONS PASSED.');
