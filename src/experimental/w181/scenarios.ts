/**
 * W18.1 Equivalent Normalized Playtest Scenarios for Unbiased Owner Comparison.
 *
 * Guarantees Variant Alpha (Canonical W18 Hybrid B+D), Variant Beta (Champion-Gated
 * Sports Idle Battler), and Variant Gamma (Minimal Hybrid) all start from equivalent
 * cash, athlete axes, equipment, and deterministic seeds for each scenario.
 *
 * Zero interaction with canonical saves.
 */

import { EQUIPMENT_CATALOG } from '../../content/catalogs/gameCatalog';
import { createInitialLedger } from '../../core/economy/ledger';
import { createInitialAthleteState, processClockTick } from '../../core/engine';
import { nextLocalFixture, playLocalFixture } from '../../core/match/localLeague';
import { startDevelopment } from '../../core/progression/developmentPrograms';
import { signSponsorship } from '../../core/progression/sponsorship';
import type { AthleteState } from '../../core/types';
import { createIdleBattlerState, simulateBetaOfflineReturn, type IdleBattlerState } from './idleBattlerEngine';
import { createMinimalHybridState, type MinimalHybridState } from './minimalHybridEngine';

export type ScenarioId =
  | 'fresh_start'
  | 'affordable_upgrade'
  | 'strong_rival'
  | 'meaningful_defeat'
  | 'prep_and_rematch'
  | 'earned_milestone'
  | 'offline_return_8h';

export interface ScenarioDef {
  readonly id: ScenarioId;
  readonly label: string;
  readonly summary: string;
  readonly focusPrompt: string;
}

export const W181_SCENARIOS: readonly ScenarioDef[] = [
  {
    id: 'fresh_start',
    label: '1. Fresh Start',
    summary: 'Day-one amateur ($185, Lv 1, Starter Loaner). Compare opening rhythm and desire to keep tapping.',
    focusPrompt: 'How natural does the first 2 minutes feel?',
  },
  {
    id: 'affordable_upgrade',
    label: '2. Affordable Upgrade',
    summary: 'Brisa Feather Control owned at Lv 2 with $135 ready to unlock Lv 3 Club Tuned right away.',
    focusPrompt: 'Does upgrading feel tangible and exciting?',
  },
  {
    id: 'strong_rival',
    label: '3. Strong Rival / Champion',
    summary: 'Ready to face a headline rival (Inez & Dani / Camila & Diego) slightly above your base stats.',
    focusPrompt: 'Does the boss / finale feel earned and tense?',
  },
  {
    id: 'meaningful_defeat',
    label: '4. Meaningful Defeat',
    summary: 'Just lost a close showcase; appearance purse + attribute point ready so losing sparks curiosity.',
    focusPrompt: 'Does losing make you want to tweak and retry?',
  },
  {
    id: 'prep_and_rematch',
    label: '5. Prep & Rematch',
    summary: '2 attribute points + $160 tuning cash + 3 partners available before launching your deliberate rematch.',
    focusPrompt: 'Do tactical prep & tuning visibly swing the rematch?',
  },
  {
    id: 'earned_milestone',
    label: '6. Earned Milestone',
    summary: '1 tune away from Lv 6 Circuit Spec (family trait unlock) and at the doorstep of tier advancement.',
    focusPrompt: 'Does crossing a milestone feel memorable?',
  },
  {
    id: 'offline_return_8h',
    label: '7. Simulated 8h Return',
    summary: 'Instant deterministic 8h away return (no waiting 8 real hours) showing bounded passive earnings.',
    focusPrompt: 'Is the welcome-back reward satisfying without breaking active play?',
  },
] as const;

const SCENARIO_T0 = 1_765_100_000_000;

function baseAthlete(
  seedOffset: number,
  opts: {
    cashCents: number;
    level?: number;
    unspentPts?: number;
    axes?: { power: number; agility: number; control: number };
    racketId?: 'racket_starter' | 'racket_light_control' | 'racket_balanced_hybrid' | 'racket_heavy_power';
    tuningLv?: number;
    chem?: number;
    playedMatches?: number;
  },
): AthleteState {
  let s = createInitialAthleteState('cafe_runner', SCENARIO_T0 + seedOffset, 'Alex');
  const owned = new Set(s.ownedItemIds);
  if (opts.racketId) owned.add(opts.racketId);
  const racket = opts.racketId ?? 'racket_starter';
  const tuning = opts.tuningLv && opts.tuningLv > 0 ? { [racket]: opts.tuningLv } : undefined;
  const chem = opts.chem ?? 48;

  s = {
    ...s,
    careerStarted: true,
    careerLevel: opts.level ?? 1,
    unspentAxisPoints: opts.unspentPts ?? 1,
    axes: opts.axes ?? { power: 5, agility: 5, control: 5 },
    economy: createInitialLedger(opts.cashCents),
    ownedItemIds: [...owned],
    equippedItems: { ...s.equippedItems, racket },
    racketTuning: tuning,
    partnerChemistry: {
      partner_mateo: chem,
      partner_sofia: Math.max(42, chem - 6),
      partner_lucas: Math.max(42, chem - 4),
    },
    story: {
      ...s.story,
      completedTrainingSessions: Math.max(1, opts.playedMatches ?? 1),
      pairHistory: {
        partner_mateo: { played: opts.playedMatches ?? 0, wins: Math.floor((opts.playedMatches ?? 0) * 0.6), sessions: 1 },
      },
    },
    readiness: { energy: 92, nutrition: 90, morale: 85, fatigue: 8 },
  };

  if (opts.playedMatches && opts.playedMatches > 0) {
    let cur = s;
    for (let i = 0; i < opts.playedMatches; i += 1) {
      cur = {
        ...cur,
        readiness: { energy: 100, nutrition: 100, morale: 90, fatigue: 0 },
        story: { ...cur.story, completedTrainingSessions: cur.story.completedTrainingSessions + 1 },
      };
      const f = nextLocalFixture(cur);
      const r = playLocalFixture(cur, f.id, SCENARIO_T0 + 10_000 + i * 2000, cur.league.totalPlayed, 'balanced');
      if (!r.error) cur = r.state;
    }
    // Restore exact normalized scenario cash & readiness so variants stay equivalent
    s = {
      ...cur,
      economy: createInitialLedger(opts.cashCents),
      readiness: { energy: 92, nutrition: 90, morale: 85, fatigue: 8 },
      unspentAxisPoints: opts.unspentPts ?? cur.unspentAxisPoints,
      racketTuning: tuning,
    };
  }

  return s;
}

export interface ScenarioBundle {
  readonly scenario: ScenarioDef;
  readonly alpha: AthleteState;
  readonly beta: IdleBattlerState;
  readonly gamma: MinimalHybridState;
  readonly alphaOfflineApplied?: { cashCents: number; skillXp: number; careerXp: number; capped: boolean };
}

export function buildScenarioBundle(id: ScenarioId): ScenarioBundle {
  const scenario = W181_SCENARIOS.find((s) => s.id === id) ?? W181_SCENARIOS[0]!;

  switch (id) {
    case 'fresh_start': {
      const base = createInitialAthleteState('cafe_runner', SCENARIO_T0, 'Alex');
      const started: AthleteState = {
        ...base,
        careerStarted: true,
        story: { ...base.story, completedTrainingSessions: 1 },
      };
      return {
        scenario,
        alpha: started,
        beta: createIdleBattlerState(started, { frontierIndex: 0, incomeCalibration: 1.0 }),
        gamma: createMinimalHybridState(started),
      };
    }

    case 'affordable_upgrade': {
      const a = baseAthlete(101, {
        cashCents: 13500,
        level: 3,
        unspentPts: 1,
        axes: { power: 5, agility: 6, control: 6 },
        racketId: 'racket_light_control',
        tuningLv: 2,
        chem: 56,
        playedMatches: 3,
      });
      return {
        scenario,
        alpha: a,
        beta: createIdleBattlerState(a, { frontierIndex: 0, ordinaryWinsAtFrontier: 2, incomeCalibration: 1.0 }),
        gamma: createMinimalHybridState(a),
      };
    }

    case 'strong_rival': {
      // Positioned right before Match 3 (Club Showcase vs Inez & Dani) / Frontier 1 Champion
      const a = baseAthlete(202, {
        cashCents: 8200,
        level: 3,
        unspentPts: 0,
        axes: { power: 6, agility: 6, control: 6 },
        racketId: 'racket_balanced_hybrid',
        tuningLv: 2,
        chem: 58,
        playedMatches: 2,
      });
      return {
        scenario,
        alpha: a,
        beta: createIdleBattlerState(a, { frontierIndex: 0, ordinaryWinsAtFrontier: 2, incomeCalibration: 1.0 }),
        gamma: createMinimalHybridState(a),
      };
    }

    case 'meaningful_defeat': {
      const a = baseAthlete(303, {
        cashCents: 7400,
        level: 4,
        unspentPts: 1,
        axes: { power: 6, agility: 7, control: 6 },
        racketId: 'racket_heavy_power',
        tuningLv: 2,
        chem: 60,
        playedMatches: 5,
      });
      return {
        scenario,
        alpha: a,
        beta: createIdleBattlerState(a, {
          frontierIndex: 1,
          ordinaryWinsAtFrontier: 2,
          championAttemptsAtFrontier: 1,
          championDefeatsTotal: 1,
          incomeCalibration: 1.0,
        }),
        gamma: createMinimalHybridState(a),
      };
    }

    case 'prep_and_rematch': {
      const a = baseAthlete(404, {
        cashCents: 16000,
        level: 5,
        unspentPts: 2,
        axes: { power: 7, agility: 7, control: 7 },
        racketId: 'racket_balanced_hybrid',
        tuningLv: 3,
        chem: 70,
        playedMatches: 5,
      });
      return {
        scenario,
        alpha: a,
        beta: createIdleBattlerState(a, {
          frontierIndex: 1,
          ordinaryWinsAtFrontier: 3,
          championAttemptsAtFrontier: 1,
          championDefeatsTotal: 1,
          incomeCalibration: 1.0,
        }),
        gamma: createMinimalHybridState(a),
      };
    }

    case 'earned_milestone': {
      // 1 tune ($110) away from Lv 6 Circuit Spec qualitative unlock!
      const a = baseAthlete(505, {
        cashCents: 14500,
        level: 6,
        unspentPts: 1,
        axes: { power: 8, agility: 8, control: 8 },
        racketId: 'racket_light_control',
        tuningLv: 5,
        chem: 80,
        playedMatches: 8,
      });
      return {
        scenario,
        alpha: a,
        beta: createIdleBattlerState(a, {
          frontierIndex: 1,
          ordinaryWinsAtFrontier: 2,
          incomeCalibration: 1.0,
        }),
        gamma: createMinimalHybridState(a),
      };
    }

    case 'offline_return_8h': {
      // Build an identical Regional contender who signs a sponsor + starts Coach Elena's 4h Camp, then returns after 8h!
      const a = baseAthlete(606, {
        cashCents: 9500,
        level: 5,
        unspentPts: 0,
        axes: { power: 8, agility: 8, control: 8 },
        racketId: 'racket_balanced_hybrid',
        tuningLv: 4,
        chem: 74,
        playedMatches: 6,
      });
      const signed = signSponsorship(a, a.lastTickAtMs);
      const withCamp = startDevelopment(signed, 'camp', signed.lastTickAtMs);
      const returnedAlpha = processClockTick(withCamp, withCamp.lastTickAtMs + 8 * 3600_000, {
        recordOfflineSummaryIfSignificant: true,
      });
      const betaStart = createIdleBattlerState(a, {
        frontierIndex: 1,
        ordinaryWinsAtFrontier: 2,
        incomeCalibration: 1.0,
      });
      const betaRet = simulateBetaOfflineReturn(betaStart, 8, 'balanced');
      return {
        scenario,
        alpha: returnedAlpha,
        beta: betaRet.state,
        gamma: createMinimalHybridState(returnedAlpha),
        alphaOfflineApplied: {
          cashCents: returnedAlpha.offlineSummary?.sponsorCashCents ?? 0,
          skillXp: returnedAlpha.offlineSummary?.developmentCompleted?.xp ?? 0,
          careerXp: returnedAlpha.offlineSummary?.careerXpDelta ?? 0,
          capped: Boolean(returnedAlpha.offlineSummary?.wasCapped),
        },
      };
    }
  }
}

export function describeOwnedRacket(state: AthleteState): string {
  const id = state.equippedItems.racket;
  return EQUIPMENT_CATALOG[id]?.name ?? id;
}
