import { describe, expect, it } from 'vitest';
import { parseAndVerifyEnvelope, serializeEnvelope } from '../../src/adapters/storage/saveStorage';
import {
  CURRENT_PAYOUT_VERSION,
  ECONOMY,
  leagueMatchPayoutCents,
  payoutSchedule,
} from '../../src/content/catalogs/economyConfig';
import { createInitialAthleteState, processClockTick } from '../../src/core/engine';
import { isLeagueProgress, nextLocalFixture, playLocalFixture } from '../../src/core/match/localLeague';
import { simulatePracticeMatch } from '../../src/core/match/practiceMatch';
import {
  DEVELOPMENT_PROGRAMS,
  startDevelopment,
  validDevelopment,
} from '../../src/core/progression/developmentPrograms';
import { getPartnerGrowth } from '../../src/core/progression/partnerGrowth';
import {
  canTuneRacket,
  getRacketClassInfo,
  getRacketTuningLevel,
  hasWorkshopDiscount,
  nextTuningCostCents,
  racketTuningMatchModifiers,
  tuneRacket,
} from '../../src/core/progression/racketTuning';
import {
  canSignSponsorship,
  settleSponsorship,
  signSponsorship,
} from '../../src/core/progression/sponsorship';
import { SAVE_SCHEMA_VERSION, type AthleteState } from '../../src/core/types';

const NOW = 1_765_000_000_000;

function freshStarted(cashCents = 500_000): AthleteState {
  const base = createInitialAthleteState('cafe_runner', NOW, 'Alex');
  return {
    ...base,
    careerStarted: true,
    economy: {
      ...base.economy,
      cashCents,
      lifetimeEarnedCents: cashCents,
      lifetimeSpentCents: 0,
    },
  };
}

describe('W18 Incremental Economy & Progression Architecture', () => {
  it('preserves SAVE_SCHEMA_VERSION = 3 and validates historical payoutVersion=1 saves alongside v2', () => {
    expect(SAVE_SCHEMA_VERSION).toBe(3);
    expect(CURRENT_PAYOUT_VERSION).toBe(2);

    const v1Schedule = payoutSchedule(1)!;
    const v2Schedule = payoutSchedule(2)!;
    expect(v1Schedule.sponsorship.installmentCents).toBe(1200);
    expect(v1Schedule.sponsorship.installments).toBe(3);
    expect(v1Schedule.sponsorship.intervalMs).toBe(6 * 3600_000);
    expect(v2Schedule.sponsorship.installments).toBe(4);
    expect(v2Schedule.sponsorship.intervalMs).toBe(2 * 3600_000);

    // Historical v1 sponsorship pays exact v1 terms ($12 × 3 = $36) even after W18 update
    let playedForV1 = freshStarted(10_000);
    for (let i = 0; i < 3; i++) {
      const f = nextLocalFixture(playedForV1);
      const r = playLocalFixture(
        { ...playedForV1, axes: { power: 20, agility: 20, control: 20 }, readiness: { energy: 100, nutrition: 100, morale: 100, fatigue: 0 } },
        f.id,
        NOW - 10_000 + i * 1000,
        i,
      );
      expect(r.error).toBeUndefined();
      playedForV1 = r.state;
    }
    const withV1Sponsor: AthleteState = {
      ...playedForV1,
      sponsorship: { signedAtMs: NOW, earnedAtWins: playedForV1.league.totalWins, paidInstallments: 0, payoutVersion: 1 },
    };
    const roundTrip = parseAndVerifyEnvelope(serializeEnvelope(withV1Sponsor, NOW)).state!;
    expect(roundTrip).not.toBeNull();
    const settledV1 = settleSponsorship(roundTrip, NOW + 24 * 3600_000);
    expect(settledV1.paidCents).toBe(3600);
    expect(settledV1.state.sponsorship?.paidInstallments).toBe(3);

    // Legacy W14-W17 development runs (12/16/20 XP) still validate cleanly
    expect(
      validDevelopment({ id: 'placement', startedAtMs: NOW, endsAtMs: NOW + 30 * 60_000, xp: 12 }, true),
    ).toBe(true);
    expect(
      validDevelopment({ id: 'movement', startedAtMs: NOW, endsAtMs: NOW + 45 * 60_000, xp: 16 }, true),
    ).toBe(true);
    expect(
      validDevelopment({ id: 'attack', startedAtMs: NOW, endsAtMs: NOW + 60 * 60_000, xp: 20 }, true),
    ).toBe(true);
    // Tampered XP still rejected
    expect(
      validDevelopment({ id: 'placement', startedAtMs: NOW, endsAtMs: NOW + 30 * 60_000, xp: 500 }, true),
    ).toBe(false);
  });

  it('implements bounded H51 Hybrid C racket tuning with qualitative milestones, Workshop Mastery discount, and tamper protection', () => {
    let s: AthleteState = {
      ...freshStarted(300_000),
      ownedItemIds: ['racket_starter', 'racket_heavy_power', 'racket_light_control', 'bed_basic', 'gear_basic', 'desk_basic', 'decor_basic'],
      equippedItems: { ...freshStarted().equippedItems, racket: 'racket_heavy_power' },
    };

    // Starter racket caps cleanly at Lv 3
    for (let i = 1; i <= 3; i++) {
      const r = tuneRacket(s, 'racket_starter');
      expect(r.error).toBeUndefined();
      expect(r.newLevel).toBe(i);
      s = r.state;
    }
    expect(canTuneRacket(s, 'racket_starter').allowed).toBe(false);

    // Tune Heavy Power through all 3 qualitative milestones (Lv 3 Club Tuned, Lv 6 Circuit Spec, Lv 10 Pro Signature)
    const milestones: string[] = [];
    for (let lv = 1; lv <= 10; lv++) {
      const res = tuneRacket(s, 'racket_heavy_power');
      expect(res.error).toBeUndefined();
      expect(res.newLevel).toBe(lv);
      if (res.milestoneUnlocked) milestones.push(`${lv}:${res.milestoneUnlocked}`);
      s = res.state;
    }
    expect(milestones).toEqual(['3:club_tuned', '6:circuit_spec', '10:pro_signature']);
    expect(getRacketClassInfo('racket_heavy_power', 10).tier).toBe('pro_signature');
    expect(canTuneRacket(s, 'racket_heavy_power').allowed).toBe(false);
    expect(s.economy.cashCents).toBe(s.economy.lifetimeEarnedCents - s.economy.lifetimeSpentCents);

    // Workshop Mastery grants 25% discount when catching up a second specialized racket family
    expect(hasWorkshopDiscount(s, 'racket_light_control')).toBe(true);
    expect(nextTuningCostCents(s, 'racket_light_control')).toBe(1200); // 75% of 1600

    // Qualitative traits are distinct per family (no single universal optimal racket)
    const heavy10 = racketTuningMatchModifiers('racket_heavy_power', 10);
    const light10 = racketTuningMatchModifiers('racket_light_control', 10);
    const hybrid10 = racketTuningMatchModifiers('racket_balanced_hybrid', 10);
    expect(heavy10.overheadBonus).toBeGreaterThan(0);
    expect(heavy10.errorFloorMod).toBe(0);
    expect(light10.errorFloorMod).toBeLessThan(0);
    expect(light10.overheadBonus).toBe(0);
    expect(hybrid10.changeoverBonus).toBeGreaterThan(0);

    // Save round-trip preserves racketTuning cleanly and rejects tampered/unowned racket tuning
    const loaded = parseAndVerifyEnvelope(serializeEnvelope(s, NOW)).state;
    expect(loaded?.racketTuning).toEqual(s.racketTuning);
    expect(getRacketTuningLevel(loaded!, 'racket_heavy_power')).toBe(10);

    const tamperedUnowned = { ...s, racketTuning: { ...s.racketTuning, racket_balanced_hybrid: 5 } };
    expect(parseAndVerifyEnvelope(serializeEnvelope(tamperedUnowned, NOW)).state).toBeNull();
    const tamperedOvercap = { ...s, racketTuning: { ...s.racketTuning, racket_starter: 8 } };
    expect(parseAndVerifyEnvelope(serializeEnvelope(tamperedOvercap, NOW)).state).toBeNull();
  });

  it('derives bounded earned partner growth cleanly from chemistry and pair history with deterministic replays', () => {
    const rookie = freshStarted();
    expect(getPartnerGrowth(rookie, 'partner_mateo').rank).toBe(0);

    const veteran: AthleteState = {
      ...rookie,
      partnerChemistry: { ...rookie.partnerChemistry, partner_mateo: 95, partner_sofia: 70 },
      story: {
        ...rookie.story,
        pairHistory: {
          partner_mateo: { played: 16, wins: 10, sessions: 5 },
          partner_sofia: { played: 6, wins: 2, sessions: 2 },
        },
      },
    };
    const mateo = getPartnerGrowth(veteran, 'partner_mateo');
    const sofia = getPartnerGrowth(veteran, 'partner_sofia');
    expect(mateo.rank).toBe(4);
    expect(mateo.bonusAxes).toEqual({ power: 2, agility: 1, control: 2 });
    expect(sofia.rank).toBe(2);
    expect(sofia.bonusAxes).toEqual({ power: 1, agility: 1, control: 1 });

    // Deterministic replay check: identical inputs produce byte-identical match
    const m1 = simulatePracticeMatch(veteran, 'det-seed-w18', { name: 'Rivals', axes: { power: 9, agility: 8, control: 8 } }, 'balanced', 'net_pressure');
    const m2 = simulatePracticeMatch(veteran, 'det-seed-w18', { name: 'Rivals', axes: { power: 9, agility: 8, control: 8 } }, 'balanced', 'net_pressure');
    expect(m1).toEqual(m2);
  });

  it('pays bounded appearance purse on defeats (sport-only viability) while winning dominates 3.3x+', () => {
    const winLocal = leagueMatchPayoutCents(ECONOMY, 'court_opening', 0, 'local', true);
    const lossLocal = leagueMatchPayoutCents(ECONOMY, 'court_opening', 0, 'local', false);
    expect(winLocal).toBe(2000);
    expect(lossLocal).toBe(600);
    expect(winLocal / lossLocal).toBeGreaterThan(3);

    const winChamp = leagueMatchPayoutCents(ECONOMY, 'club_final', 18, 'champion', true);
    const lossChamp = leagueMatchPayoutCents(ECONOMY, 'club_final', 18, 'champion', false);
    expect(winChamp).toBeGreaterThan(winLocal * 2);
    expect(lossChamp).toBeGreaterThan(0);

    // Zero-cash athlete can play a league fixture for $0 entry and earn cash + XP + fans even on loss
    const broke = freshStarted(0);
    const f = nextLocalFixture(broke);
    const played = playLocalFixture(broke, f.id, NOW + 1000, 0);
    expect(played.error).toBeUndefined();
    expect(played.state.economy.cashCents).toBeGreaterThan(0);
    expect(isLeagueProgress(played.state.league)).toBe(true);
  });

  it('scales earned sponsorships by tier over a bounded 8h cycle and awards Career XP on 4h coaching completion', () => {
    const base = freshStarted(10_000);
    const regionalAthlete: AthleteState = {
      ...base,
      story: { ...base.story, completedTrainingSessions: 2 },
      league: { ...base.league, totalPlayed: 6, totalWins: 3 },
    };
    expect(canSignSponsorship(regionalAthlete)).toBe(true);
    const signed = signSponsorship(regionalAthlete, NOW);
    expect(signed.sponsorship?.tier).toBe('regional');
    expect(signed.sponsorship?.payoutVersion).toBe(2);

    // Start 4h half-day tactical camp coaching block before stepping away for 12h (capped at 8h)
    const withCamp = startDevelopment(signed, 'camp', NOW);
    expect(withCamp.developmentRun?.xp).toBe(DEVELOPMENT_PROGRAMS.camp.xp);

    const returned = processClockTick(withCamp, NOW + 12 * 3600_000, { recordOfflineSummaryIfSignificant: true });
    expect(returned.offlineSummary?.wasCapped).toBe(true);
    // 4 installments × $42 = $168 regional sponsor payout over 8h, strictly bounded
    expect(returned.offlineSummary?.sponsorCashCents).toBe(16800);
    // 4h camp awards +92 XP: crosses Lv 1→2 threshold (80 XP) with 12 XP remainder
    expect(returned.skills.tactical_iq.level).toBe(withCamp.skills.tactical_iq.level + 1);
    expect(returned.skills.tactical_iq.xp).toBe(12);
    expect(returned.careerXp).toBeGreaterThan(withCamp.careerXp);
    // Further idle time pays $0 until a fresh win is earned
    const later = processClockTick(returned, NOW + 72 * 3600_000);
    expect(later.economy.cashCents).toBe(returned.economy.cashCents);
    expect(canSignSponsorship(later)).toBe(false);
  });
});
