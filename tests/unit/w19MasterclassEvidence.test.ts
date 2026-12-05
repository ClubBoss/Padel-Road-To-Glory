import { describe, expect, it } from 'vitest';
import { simulatePracticeMatch, type PracticeMatch } from '../../src/core/match/practiceMatch';
import { getRivalProfile } from '../../src/core/match/rivalProfiles';
import type { MatchPlan } from '../../src/core/match/rallyTrace';
import {
  advanceDelta, axisCost, buyDeltaCoaching, buyDeltaGear, canPlayChampion, chooseDeltaPerk,
  collectDelta, createDelta, DELTA_ARENA_EVENTS, DELTA_AXES, DELTA_CAP_MS, DELTA_COACH_COST_CENTS,
  DELTA_TIER_MAX, DELTA_ELITE_RIVAL_BOOST, deltaCupObjective, deltaEliteUnlocked, deltaRival, deltaTourAllowedPlans, deltaTourFeatured, effectiveAxes, equipDeltaEdition,
  gearLimit, improveDeltaAxis, improveDeltaEdition, improveDeltaHome, playDeltaMatch,
  prepareDeltaMatch, quoteDeltaEdition, selectDeltaSide, settleDeltaMatch, startDeltaStudy, startDeltaTour,
  type DeltaArenaEvent, type DeltaState,
} from '../../src/experimental/w19/deltaEngine';
import { deserializeDelta, serializeDelta } from '../../src/experimental/w19/deltaStorage';

const T = 1765200000000;
const PLANS: MatchPlan[] = ['balanced', 'net_pressure', 'patient_defense'];
const BACKGROUNDS = ['cafe_runner', 'club_intern', 'weekend_recreational'] as const;
const CUP_PLAN: Record<DeltaArenaEvent, MatchPlan> = {
  glass: 'patient_defense', overhead: 'net_pressure', precision: 'balanced',
};
function explicitCup(s: DeltaState, event: DeltaArenaEvent, plan: MatchPlan): DeltaState {
  return settleDeltaMatch(prepareDeltaMatch(s, true, plan, event), plan);
}
function arenaFixture(): DeltaState {
  let s = createDelta(T);
  // Scoped late-career test fixture, not a claim about natural time-to-Arena.
  s = { ...s, athlete: { ...s.athlete, axes: { power: 30, agility: 30, control: 30 } } };
  for (let i = 0; i < 120 && s.cleared < 4; i++) s = playDeltaMatch(s, canPlayChampion(s), 'balanced');
  expect(s.cleared).toBe(4);
  for (const event of DELTA_ARENA_EVENTS) {
    for (let i = 0; i < 90 && !s.arenaMedals?.includes(event); i++) {
      s = canPlayChampion(s) ? explicitCup(s, event, CUP_PLAN[event]) : playDeltaMatch(s, false, 'balanced');
    }
    expect(s.arenaMedals).toContain(event);
  }
  return s;
}
function saturatedFixture(): DeltaState {
  let s = arenaFixture();
  for (let day = 0; day < 300; day++) {
    s = collectDelta(advanceDelta(s, s.clockMs + DELTA_CAP_MS));
    s = buyDeltaGear(s, 100);
    s = improveDeltaHome(s);
    s = improveDeltaEdition(s, 'placement', 'steady', 13);
    s = improveDeltaEdition(s, 'overhead', 'steady', 13);
    if (s.gearLevel === gearLimit(s) && s.housing === 3 &&
        s.workshop?.placement === DELTA_TIER_MAX && s.workshop?.overhead === DELTA_TIER_MAX) break;
  }
  expect(s.gearLevel).toBe(gearLimit(s));
  expect(s.housing).toBe(3);
  expect(s.workshop?.placement).toBe(DELTA_TIER_MAX);
  expect(s.workshop?.overhead).toBe(DELTA_TIER_MAX);
  expect(deserializeDelta(serializeDelta(s))).not.toBeNull();
  return s;
}
// Same trace-based 2x duration approximation as the existing W19 benchmark.
function modeledDuration(match: PracticeMatch): number {
  let ms = 0;
  for (const event of match.events) {
    const strokes = event.rally?.strokes ?? [];
    if (!strokes.length) ms += 430;
    else {
      for (const stroke of strokes) ms += stroke.shot === 'lob' ? 500 : stroke.shot === 'smash' ? 340 : 410;
      ms += 260;
    }
  }
  return Math.max(8, Math.round(ms / 1000)) * 1000;
}
function earlyJourney(initial: DeltaState, minutes: number, gearFirst: boolean) {
  let s = initial, firstWin: number | null = null, firstTitle: number | null = null;
  let firstInvestment: number | null = null, losing = 0, longestLoss = 0, purchaseActions = 0;
  const deadline = s.clockMs + minutes * 60000;
  while (s.clockMs < deadline) {
    s = collectDelta(s);
    const before = s;
    s = buyDeltaGear(s, gearFirst ? 10 : 1);
    if (s !== before) {
      firstInvestment ??= (s.clockMs - initial.clockMs) / 1000;
      purchaseActions++;
    }
    if (!gearFirst && s.gearLevel >= 5) s = improveDeltaHome(s);
    for (const axis of [...DELTA_AXES].sort((a, b) => s.athlete.axes[a] - s.athlete.axes[b])) s = improveDeltaAxis(s, axis);
    if (s.cleared && !s.equipped) s = chooseDeltaPerk(s, 'control');
    if (!s.study) s = startDeltaStudy(s);
    const champion = canPlayChampion(s);
    const rival = deltaRival(s, champion);
    const plan = getRivalProfile(rival.name, rival.axes).recommendedPlan;
    const next = playDeltaMatch(s, champion, plan, undefined, 'additive', {
      durationMs: modeledDuration, deadlineMs: deadline, scale: 1, opening: 'club',
    });
    if (next === s) break;
    const elapsed = (next.clockMs - initial.clockMs) / 1000;
    if (next.last?.match.winner === 'player_pair') {
      firstWin ??= elapsed; losing = 0;
      if (next.last.advanced) firstTitle ??= elapsed;
    } else {
      losing++; longestLoss = Math.max(longestLoss, losing);
    }
    s = next;
  }
  s = advanceDelta(s, deadline);
  expect(s.athlete.economy.cashCents).toBe(s.athlete.economy.lifetimeEarnedCents - s.athlete.economy.lifetimeSpentCents);
  expect(deserializeDelta(serializeDelta(s))).not.toBeNull();
  return { firstWin, firstTitle, firstInvestment, longestLoss, purchaseActions, matches: s.matchSeq,
    titles: s.titles, gear: s.gearLevel, cash: s.athlete.economy.cashCents };
}
function median(xs: number[]): number | null {
  if (!xs.length) return null;
  const a = [...xs].sort((x, y) => x - y);
  const mid = Math.floor(a.length / 2);
  return a.length % 2 ? a[mid]! : (a[mid - 1]! + a[mid]!) / 2;
}
function allocate(build: 'balanced' | typeof DELTA_AXES[number], budget: number): DeltaState {
  let s = { ...createDelta(T), xp: budget };
  for (let i = 0; i < 90; i++) {
    const order = [...DELTA_AXES].sort((a, b) => {
      if (build !== 'balanced') {
        if (a === build && s.athlete.axes[a] < 30) return -1;
        if (b === build && s.athlete.axes[b] < 30) return 1;
      }
      return s.athlete.axes[a] - s.athlete.axes[b];
    });
    const axis = order.find(a => s.athlete.axes[a] < 30 && axisCost(s, a) <= s.xp);
    if (!axis) break;
    s = improveDeltaAxis(s, axis);
  }
  return s;
}

describe('Masterclass V5 targeted gameplay evidence', () => {
  it('keeps bulk carbon prices identical to sequential purchases and rejects unavailable orders', () => {
    let s = arenaFixture();
    s = collectDelta(advanceDelta(s, s.clockMs + DELTA_CAP_MS));
    const owned = improveDeltaEdition(s, 'placement');
    expect(owned.workshop?.placement).toBe(0);
    const q = quoteDeltaEdition(owned, 'placement', 5);
    expect(q.steps).toBe(5);
    let sequential = owned;
    for (let i = 0; i < 5; i++) sequential = improveDeltaEdition(sequential, 'placement');
    const bulk = improveDeltaEdition(owned, 'placement', 'steady', 5);
    expect(bulk.workshop).toEqual(sequential.workshop);
    expect(bulk.athlete.economy.cashCents).toBe(sequential.athlete.economy.cashCents);
    expect(bulk.athlete.economy.lifetimeSpentCents - owned.athlete.economy.lifetimeSpentCents).toBe(q.total);
    expect(bulk.txSeq).toBe(owned.txSeq + 1);
    expect(bulk.workshop?.active).toBe(owned.workshop?.active);
    expect(quoteDeltaEdition(bulk, 'placement', -1).steps).toBe(0);
    expect(quoteDeltaEdition(createDelta(T), 'placement', 5).steps).toBe(0);
    const draft = prepareDeltaMatch(bulk, false, 'balanced');
    expect(improveDeltaEdition(draft, 'placement', 'steady', 5)).toBe(draft);
    expect(deserializeDelta(serializeDelta(bulk))).not.toBeNull();
  });
  it('reports modeled first-session cadence under matched opening seeds', () => {
    for (const minutes of [5, 15, 30, 60]) {
      for (const gearFirst of [false, true]) {
        const samples = BACKGROUNDS.flatMap((bg, index) => Array.from({ length: 5 }, (_, seed) =>
          earlyJourney(createDelta(T + index * 100000 + seed * 1000000, bg), minutes, gearFirst)));
        const times = (key: 'firstWin' | 'firstTitle' | 'firstInvestment') =>
          median(samples.flatMap(s => s[key] === null ? [] : [s[key]!]));
        console.log('B1_B2_MODELED_CADENCE', JSON.stringify({
          minutes, policy: gearFirst ? 'gear-first' : 'balanced', samples: samples.length,
          firstWinSec: times('firstWin'), firstTitleSec: times('firstTitle'), firstInvestmentSec: times('firstInvestment'),
          wonFirst: samples.filter(s => s.firstWin !== null).length, titled: samples.filter(s => s.firstTitle !== null).length,
          medianMatches: median(samples.map(s => s.matches)), medianGear: median(samples.map(s => s.gear)),
          medianPurchaseActions: median(samples.map(s => s.purchaseActions)), maxLossStreak: Math.max(...samples.map(s => s.longestLoss)),
        }));
      }
    }
  });
  it('compares equal XP budgets, causal tactics, carbon sidegrades, and partner-side fit', () => {
    const budget = 4200;
    for (const build of ['balanced', ...DELTA_AXES] as const) {
      const s = allocate(build, budget);
      expect(s.xp).toBeGreaterThanOrEqual(0);
      const athlete = { ...s.athlete, readiness: { energy: 80, nutrition: 80, morale: 80, fatigue: 0 } };
      const rows = DELTA_ARENA_EVENTS.flatMap(event => PLANS.map(plan => {
        const rival = deltaRival({ ...s, cleared: 4 }, true, 'club', event);
        const matches = Array.from({ length: 20 }, (_, seed) =>
          simulatePracticeMatch(athlete, 'v5-equal-xp:' + seed, rival, plan));
        return { event, plan, wins: matches.filter(m => m.winner === 'player_pair').length,
          mastery: matches.filter(m => deltaCupObjective(event, m).achieved).length };
      }));
      console.log('B3_EQUAL_XP', JSON.stringify({ build, budget, spent: budget - s.xp, axes: s.athlete.axes, rows }));
    }
    const s = saturatedFixture();
    const rival = deltaRival(s, true, 'club', 'overhead');
    for (const edition of ['original', 'placement', 'overhead'] as const) {
      const next = equipDeltaEdition(s, edition);
      const athlete = { ...next.athlete, axes: effectiveAxes(next), readiness: { energy: 80, nutrition: 80, morale: 80, fatigue: 0 } };
      const wins = (side: 'left' | 'right') => Array.from({ length: 40 }, (_, seed) =>
        simulatePracticeMatch({ ...athlete, selectedPartnerId: 'partner_lucas', preferredSide: side },
          'v5-frame-fit:' + seed, rival, 'net_pressure')).filter(m => m.winner === 'player_pair').length;
      console.log('B3_FRAME_FIT', JSON.stringify({ edition, axes: athlete.axes, naturalWins: wins('left'), adjustedWins: wins('right'), samples: 40 }));
    }
  });
  it('calibrates fixed veteran rivals across matched seeds without modifying standard cups', () => {
    const s = saturatedFixture();
    for (const boost of [0, 6, 9, 12, 15]) {
      for (const event of DELTA_ARENA_EVENTS) {
        const base = deltaRival(s, true, 'club', event);
        const rival = { ...base, axes: { power: base.axes.power + boost, agility: base.axes.agility + boost, control: base.axes.control + boost } };
        const rows = PLANS.map(plan => {
          const chosen = equipDeltaEdition(s, event === 'overhead' ? 'overhead' : 'placement');
          const athlete = { ...chosen.athlete, axes: effectiveAxes(chosen), selectedPartnerId: 'partner_lucas',
            preferredSide: 'left' as const, readiness: { energy: 80, nutrition: 80, morale: 80, fatigue: 0 } };
          const matches = Array.from({ length: 60 }, (_, seed) => simulatePracticeMatch(athlete, 'v5-elite-calibration:' + seed, rival, plan));
          return { plan, wins: matches.filter(m => m.winner === 'player_pair').length,
            mastery: matches.filter(m => deltaCupObjective(event, m).achieved).length,
            pointPct: Math.round(1000 * matches.reduce((n,m) => n + m.events.filter(e => e.winningPair === 'player_pair').length / m.events.length, 0) / matches.length) / 10 };
        });
        console.log('B5_ELITE_CALIBRATION', JSON.stringify({ boost, event, rows, samplesPerPlan: 60 }));
      }
    }
  });
  it('completes separate Elite records with real stronger fixtures, normal fallback and exact-once settlement', () => {
    let s = saturatedFixture();
    expect(deltaEliteUnlocked(s)).toBe(false);
    expect(startDeltaTour(s, 'styles', true)).toBe(s);
    s = startDeltaTour(s, 'styles');
    const firstPlans: Record<DeltaArenaEvent, MatchPlan> = { glass: 'balanced', overhead: 'net_pressure', precision: 'patient_defense' };
    const qualify = (state: DeltaState): DeltaState => {
      for (let i = 0; i < 60 && !canPlayChampion(state); i++) state = playDeltaMatch(state, false, 'balanced');
      expect(canPlayChampion(state)).toBe(true);
      return state;
    };
    for (const event of DELTA_ARENA_EVENTS) {
      for (let i = 0; i < 60 && s.tour?.active && !s.tour.active.rounds.some(r => r.event === event); i++) {
        s = explicitCup(qualify(s), event, firstPlans[event]);
      }
    }
    expect(s.tour?.completed.styles).toBe(1);
    expect(deltaEliteUnlocked(s)).toBe(true);
    expect(deserializeDelta(serializeDelta(s))?.tour).toEqual(s.tour);
    const standardRecord = s.tour?.completed;
    s = startDeltaTour(s, 'styles', true);
    expect(s.tour?.active?.elite).toBe(true);
    s = qualify(s);
    const normal = prepareDeltaMatch(s, true, 'balanced', 'glass');
    expect(normal.draft?.arenaElite).toBeUndefined();
    expect(normal.draft?.rivalAxes).toEqual(deltaRival(s, true, 'club', 'glass').axes);
    s = settleDeltaMatch(normal, 'balanced');
    expect(s.tour?.active?.rounds).toHaveLength(0);
    const equipped = (state: DeltaState, event: DeltaArenaEvent) => selectDeltaSide(
      equipDeltaEdition(state, event === 'overhead' ? 'overhead' : 'placement'), event === 'overhead' ? 'left' : 'right');
    for (const format of ['styles', 'mastery'] as const) {
      if (format === 'mastery') s = startDeltaTour(s, 'mastery', true);
      let attempts = 0;
      for (const event of DELTA_ARENA_EVENTS) {
        const plan = format === 'styles' ? firstPlans[event] : CUP_PLAN[event];
        for (let i = 0; i < 100 && s.tour?.active && !s.tour.active.rounds.some(r => r.event === event); i++) {
          s = equipped(qualify(s), event);
          if (format === 'styles') expect(deltaTourAllowedPlans(s.tour!, event)).toContain(plan);
          const before = s;
          const draft = prepareDeltaMatch(s, true, plan, event, true);
          expect(draft.draft?.arenaElite).toBe(true);
          const baseAxes = deltaRival(s, true, 'club', event).axes;
          expect(draft.draft?.rivalAxes).toEqual({
            power: baseAxes.power + DELTA_ELITE_RIVAL_BOOST,
            agility: baseAxes.agility + DELTA_ELITE_RIVAL_BOOST,
            control: baseAxes.control + DELTA_ELITE_RIVAL_BOOST,
          });
          const restored = deserializeDelta(serializeDelta(draft));
          expect(restored?.draft).toEqual(draft.draft);
          expect(deserializeDelta(serializeDelta({ ...draft, draft: { ...draft.draft!, rivalAxes: baseAxes } }))).toBeNull();
          s = settleDeltaMatch(restored!, plan);
          attempts++;
          expect(s.matchSeq).toBe(before.matchSeq + 1);
          expect(s.athlete.economy.cashCents - before.athlete.economy.cashCents).toBe(s.last?.cashCents);
          expect(s.last?.arenaElite).toBe(true);
          expect(settleDeltaMatch(s, plan)).toBe(s);
          expect(deserializeDelta(serializeDelta(s))?.tour).toEqual(s.tour);
        }
      }
      expect(s.tour?.active).toBeUndefined();
      expect(s.tour?.eliteCompleted?.[format]).toBe(1);
      expect(s.tour?.completed).toEqual(standardRecord);
      console.log('B5_ELITE_REAL_TOUR', JSON.stringify({ format, attempts, completed: s.tour?.eliteCompleted }));
    }
    const repeat = startDeltaTour(s, 'styles', true);
    expect(deltaTourFeatured(repeat.tour!).event).toBe('overhead');
    expect(deserializeDelta(serializeDelta(repeat))?.tour).toEqual(repeat.tour);
  });
  it('measures renewable career and optional coaching against finite post-career control', () => {
    const base = saturatedFixture();
    for (const policy of ['finite', 'tour', 'tour-coach'] as const) {
      let s = base, coaching = 0, championAttempts = 0;
      const tacticSet = new Set<MatchPlan>();
      for (let day = 1; day <= 365; day++) {
        s = collectDelta(advanceDelta(s, s.clockMs + 24 * 3600000));
        if (policy !== 'finite' && !s.tour?.active) s = startDeltaTour(s, 'styles');
        for (let i = 0; i < 3; i++) {
          if (!canPlayChampion(s)) { s = playDeltaMatch(s, false, 'balanced'); continue; }
          const event = s.tour?.active ? DELTA_ARENA_EVENTS.find(e => !s.tour?.active?.rounds.some(r => r.event === e))!
            : DELTA_ARENA_EVENTS[championAttempts % 3]!;
          const featured = s.tour?.active ? deltaTourFeatured(s.tour).event : undefined;
          // Different legal mappings as the featured cup rotates. Free to play other sets outside this model.
          const plan = featured === 'overhead' ? ({ glass: 'patient_defense', overhead: 'balanced', precision: 'net_pressure' } as const)[event]
            : featured ? ({ glass: 'balanced', overhead: 'net_pressure', precision: 'patient_defense' } as const)[event] : CUP_PLAN[event];
          if (policy === 'tour-coach') {
            const next = buyDeltaCoaching(s, plan === 'net_pressure' ? 'power' : plan === 'patient_defense' ? 'agility' : 'control');
            if (next !== s) coaching++;
            s = next;
          }
          s = explicitCup(s, event, plan);
          championAttempts++; tacticSet.add(plan);
          if (policy !== 'finite' && !s.tour?.active) s = startDeltaTour(s, 'styles');
        }
        if ([1, 7, 30, 90, 180, 365].includes(day)) {
          const e = s.athlete.economy;
          expect(e.cashCents).toBe(e.lifetimeEarnedCents - e.lifetimeSpentCents);
          expect(e.lifetimeSpentCents - base.athlete.economy.lifetimeSpentCents).toBe(coaching * DELTA_COACH_COST_CENTS);
          expect(deserializeDelta(serializeDelta(s))).not.toBeNull();
          console.log('B5_B6_POSTCAREER', JSON.stringify({ policy, day, newMatches: s.matchSeq - base.matchSeq,
            titles: s.titles - base.titles, tours: s.tour?.completed.styles ?? 0, tactics: tacticSet.size, coaching,
            earnedCents: e.lifetimeEarnedCents - base.athlete.economy.lifetimeEarnedCents,
            spentCents: e.lifetimeSpentCents - base.athlete.economy.lifetimeSpentCents,
            cashCents: e.cashCents, deltaCashCents: e.cashCents - base.athlete.economy.cashCents }));
        }
      }
      if (policy !== 'finite') expect(s.tour?.completed.styles).toBeGreaterThan(0);
      else expect(s.tour).toBeUndefined();
    }
  });
});
