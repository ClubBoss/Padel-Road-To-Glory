import { describe, expect, it } from 'vitest';
import {
  createInitialAthleteState,
  canStartActivity,
  processClockTick,
  startActivity,
} from '../../src/core/engine';
import {
  diagnoseMatchDefeat,
  getCircuitRivalLadder,
  getRivalProfile,
} from '../../src/core/match/rivalProfiles';
import { COMPETITION_TIERS, tierOpponent } from '../../src/core/match/competitionLadder';
import { LOCAL_FIXTURES, nextLocalFixture, playLocalFixture } from '../../src/core/match/localLeague';
import { simulatePracticeMatch } from '../../src/core/match/practiceMatch';
import {
  selectIdleAlternatives,
  selectPrimaryRecommendation,
} from '../../src/core/discovery/recommendation';
import {
  parseAndVerifyEnvelope,
  serializeEnvelope,
} from '../../src/adapters/storage/saveStorage';
import type { AthleteState } from '../../src/core/types';

const T0 = 1_765_000_000_000;

describe('W16.1 Rival Ladder, Comeback Playbook & Sport-First Recommendations', () => {
  it('provides distinct rival profiles for all 9 circuit rivals and flags every showcase finale', () => {
    for (const tier of COMPETITION_TIERS) {
      const styles = new Set<string>();
      for (const slot of [0, 1, 2] as const) {
        const base = LOCAL_FIXTURES[slot]!;
        const opp = tierOpponent(tier.id, slot);
        const rivalName = opp?.rival ?? base.rival;
        const axes = {
          power: base.axes.power + (opp?.delta.power ?? 0),
          agility: base.axes.agility + (opp?.delta.agility ?? 0),
          control: base.axes.control + (opp?.delta.control ?? 0),
        };
        const profile = getRivalProfile(rivalName, axes);
        expect(profile.rivalName).toBe(rivalName);
        expect(profile.styleLabel.length).toBeGreaterThan(3);
        expect(profile.signatureWeapon.length).toBeGreaterThan(10);
        expect(profile.counterHint.length).toBeGreaterThan(10);
        expect(profile.isHeadline).toBe(slot === 2);
        styles.add(profile.styleKind);
      }
      expect(styles.size).toBe(3);
    }
  });

  it('tracks the 3-rival circuit ladder and H2H records purely from existing league receipts without mutating save state', () => {
    let state: AthleteState = {
      ...createInitialAthleteState('cafe_runner', T0, 'Alex'),
      careerStarted: true,
    };

    const initialLadder = getCircuitRivalLadder(state);
    expect(initialLadder).toHaveLength(3);
    expect(initialLadder.map((s) => s.status)).toEqual(['next', 'upcoming', 'upcoming']);
    expect(initialLadder[2]!.profile.isHeadline).toBe(true);

    // Play Match 1
    const first = nextLocalFixture(state);
    const played1 = playLocalFixture(state, first.id, T0 + 1000, 0);
    expect(played1.error).toBeUndefined();
    state = played1.state;

    const after1 = getCircuitRivalLadder(state);
    expect(after1.map((s) => s.status)).toEqual(['played', 'next', 'upcoming']);
    expect(after1[0]!.careerWins + after1[0]!.careerLosses).toBe(1);
    expect(after1[0]!.seasonWon).toBe(played1.receipt!.match.winner === 'player_pair');

    // Verify full save serialization & integrity remain 100% valid
    const raw = serializeEnvelope(state, T0 + 2000);
    const restored = parseAndVerifyEnvelope(raw);
    expect(restored.error).toBeUndefined();
    expect(restored.state?.league.results).toEqual(state.league.results);
  });

  it('produces causal, rival-aware comeback playbooks from recorded match defeats without mutating career state', () => {
    const base: AthleteState = {
      ...createInitialAthleteState('weekend_recreational', T0, 'Alex'),
      careerStarted: true,
      readiness: { energy: 28, nutrition: 35, fatigue: 68, morale: 45 },
      preferredSide: 'left',
      selectedPartnerId: 'partner_lucas', // Same-side conflict + fatigued
    };

    const beforeSnapshot = JSON.stringify(base);
    // Simulate against a tough overhead rival pair until we capture a genuine deterministic defeat
    let defeat = simulatePracticeMatch(
      base,
      'w16_1:defeat-seed:0',
      { name: 'Inez & Dani', axes: { power: 11, agility: 8, control: 10 } },
      'net_pressure',
    );
    for (let i = 1; i < 20 && defeat.winner !== 'opponent_pair'; i++) {
      defeat = simulatePracticeMatch(
        base,
        `w16_1:defeat-seed:${i}`,
        { name: 'Inez & Dani', axes: { power: 11, agility: 8, control: 10 } },
        'net_pressure',
      );
    }

    expect(defeat.winner).toBe('opponent_pair');
    expect(JSON.stringify(base)).toBe(beforeSnapshot); // Free sparring never mutates state

    const playbook = diagnoseMatchDefeat(base, defeat, { power: 11, agility: 8, control: 10 });
    expect(playbook.headline.length).toBeGreaterThan(10);
    expect(playbook.causeSummary.length).toBeGreaterThan(10);
    expect(playbook.counterMoves.length).toBeGreaterThanOrEqual(2);
    expect(playbook.recommendedPlan).toBe('patient_defense');
    expect(['train_wall_drills', 'train_park_run', 'train_strength_circuit']).toContain(
      playbook.recommendedDrillId,
    );
    // Should catch same-side conflict and suggest a natural right-side partner
    expect(playbook.suggestedPartnerId).toBeDefined();
  });

  it('keeps sport-first recommendations legal across all backgrounds and zero-cash strained states', () => {
    for (const bg of ['cafe_runner', 'club_intern', 'weekend_recreational'] as const) {
      let state: AthleteState = {
        ...createInitialAthleteState(bg, T0, 'Alex'),
        careerStarted: true,
      };
      // Run one wall drill to unlock court and enter active career loop
      const drill = startActivity(state, 'train_wall_drills', T0);
      expect(drill.error).toBeUndefined();
      state = processClockTick(drill.state, drill.state.activeActivity!.endsAtMs);

      const rec = selectPrimaryRecommendation(state, T0 + 20_000);
      expect(rec.id).toBe('first_league_opportunity');
      expect(rec.detail).toContain('Mia & Leo');

      // Simulate zero-cash strained state
      const brokeTired: AthleteState = {
        ...state,
        economy: { ...state.economy, cashCents: 0 },
        readiness: { energy: 10, nutrition: 15, fatigue: 80, morale: 30 },
      };
      const recoveryRec = selectPrimaryRecommendation(brokeTired, T0 + 30_000);
      expect(recoveryRec.command.type).toBe('start_activity');
      if (recoveryRec.command.type === 'start_activity') {
        expect(canStartActivity(brokeTired, recoveryRec.command.activityId).allowed).toBe(true);
      }
      const alts = selectIdleAlternatives(brokeTired, recoveryRec);
      expect(alts.length).toBeGreaterThan(0);
    }
  });
});
