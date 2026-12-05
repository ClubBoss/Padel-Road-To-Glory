import { describe, expect, it } from 'vitest';
import { simulatePracticeMatch } from '../../src/core/match/practiceMatch';
import type { MatchPlan } from '../../src/core/match/rallyTrace';
import {
  advanceDelta, buyDeltaCoaching, buyDeltaGear, cancelDeltaGear, cancelDeltaTour, canPlayChampion, chooseDeltaPerk,
  collectDelta, createDelta, DELTA_ARENA_EVENTS, DELTA_COACH_COST_CENTS, deltaCupObjective, deltaTourAllowedPlans, deltaTourFeatured, deltaTourUnlocked, deltaRival, DELTA_CAP_MS, deltaChapterCount, DELTA_CHAPTERS, dismissDeltaChapter, effectiveAxes,
  equipDeltaEdition, gearCost, gearLimit, improveDeltaAxis, improveDeltaEdition, improveDeltaHome, incomeCapacity, incomeRate,
  inviteDeltaTrial, lockDeltaTactic, respecDeltaAxes, selectDeltaSide, startDeltaTraining, startDeltaTour,
  pauseDeltaStudy, playDeltaMatch, prepareDeltaMatch, settleDeltaMatch, startDeltaStudy, switchDeltaPartner, toggleDeltaManager,
  type DeltaArenaEvent, type DeltaState,
} from '../../src/experimental/w19/deltaEngine';
import { DELTA_SAVE_KEY, deserializeDelta, serializeDelta } from '../../src/experimental/w19/deltaStorage';
import { PRIMARY_SAVE_KEY, BACKUP_SAVE_KEY } from '../../src/adapters/storage/saveStorage';
const T = 1765100000000;
function strong(): DeltaState {
  const s = createDelta(T);
  return { ...s, athlete: { ...s.athlete, axes: { power: 30, agility: 30, control: 30 } } };
}
function firstWin(): DeltaState {
  let s = strong();
  for (let i = 0; i < 20 && !s.wins; i++) s = playDeltaMatch(s, false, 'balanced');
  expect(s.wins).toBeGreaterThan(0);
  return s;
}
function championWin(): DeltaState {
  let s = firstWin();
  for (let i = 0; i < 20 && !canPlayChampion(s); i++) s = playDeltaMatch(s, false, 'balanced');
  expect(canPlayChampion(s)).toBe(true);
  for (let i = 0; i < 20 && !s.cleared; i++) s = playDeltaMatch(s, true, 'balanced');
  expect(s.cleared).toBe(1);
  return s;
}
function winCup(state: DeltaState, event: DeltaArenaEvent, plan: MatchPlan): DeltaState {
  let s = state;
  for (let i = 0; i < 90; i++) {
    if (!canPlayChampion(s)) { s = playDeltaMatch(s, false, 'balanced'); continue; }
    const before = s;
    s = settleDeltaMatch(prepareDeltaMatch(s, true, plan, event), plan);
    expect(s.matchSeq).toBe(before.matchSeq + 1);
    expect(s.athlete.economy.cashCents - before.athlete.economy.cashCents).toBe(s.last?.cashCents);
    if (s.last?.match.winner === 'player_pair') return s;
  }
  throw Error('Cup win unattained: ' + event);
}
function arenaMedalist(): DeltaState {
  let s = strong();
  for (let i = 0; i < 120 && s.cleared < 4; i++) s = playDeltaMatch(s, canPlayChampion(s), 'balanced');
  expect(s.cleared).toBe(4);
  for (const event of DELTA_ARENA_EVENTS) s = winCup(s, event, 'balanced');
  expect(deltaTourUnlocked(s)).toBe(true);
  return s;
}
describe('W19 Delta isolated career', () => {
  it('offers three post-Arena cups without changing legacy invitations or awarding unplayed medals', () => {
    let s = strong();
    expect(prepareDeltaMatch(s, true, 'balanced', 'precision')).toBe(s);
    for (let i = 0; i < 120 && s.cleared < 4; i++) s = playDeltaMatch(s, canPlayChampion(s), 'balanced');
    expect(s.cleared).toBe(4);
    const qualify = (state: DeltaState) => {
      let next = state;
      for (let i = 0; i < 30 && !canPlayChampion(next); i++) next = playDeltaMatch(next, false, 'balanced');
      expect(canPlayChampion(next)).toBe(true);
      return next;
    };
    s = qualify(s);
    const legacy = prepareDeltaMatch(s, true, 'balanced');
    expect(legacy.draft?.arenaEvent).toBeUndefined();
    expect(deserializeDelta(serializeDelta(legacy))?.draft).toEqual(legacy.draft);
    const rivals = DELTA_ARENA_EVENTS.map(event => deltaRival(s, true, 'club', event));
    expect(new Set(rivals.map(r => r.name)).size).toBe(3);
    expect(new Set(rivals.map(r => JSON.stringify(r.axes))).size).toBe(3);
    expect(prepareDeltaMatch(s, false, 'balanced', 'precision')).toBe(s);
    for (const event of [...DELTA_ARENA_EVENTS, 'precision'] as const) {
      const already = s.arenaMedals ?? [];
      let won = false;
      for (let i = 0; i < 30 && !won; i++) {
        s = qualify(s);
        const draft = prepareDeltaMatch(s, true, 'balanced', event);
        expect(draft.arenaMedals).toEqual(s.arenaMedals);
        expect(draft.draft?.rivalName).toBe(deltaRival(s, true, 'club', event).name);
        const saved = deserializeDelta(serializeDelta(lockDeltaTactic(draft, 'balanced')))!;
        expect(saved.draft?.arenaEvent).toBe(event);
        const next = settleDeltaMatch(saved, 'balanced');
        won = next.last?.match.winner === 'player_pair';
        expect(next.arenaMedals ?? []).toEqual(won ? [...new Set([...already, event])] : already);
        expect(settleDeltaMatch(next, 'balanced')).toBe(next);
        expect(deserializeDelta(serializeDelta(next))).not.toBeNull();
        s = next;
      }
      expect(won).toBe(true);
    }
    expect(s.arenaMedals).toEqual(DELTA_ARENA_EVENTS);
    expect(advanceDelta(s, T + DELTA_CAP_MS).arenaMedals).toEqual(s.arenaMedals);
    expect(deserializeDelta(serializeDelta({...s, arenaMedals: ['glass', 'glass']}))).toBeNull();
    // A first trophy cannot also grant mastery. Subsequent wins must satisfy
    // their actual point objective; no extra payout, replay, or offline award.
    for (const event of DELTA_ARENA_EVENTS) {
      for (let i=0; i<80 && !s.arenaMastery?.includes(event); i++) {
        s = qualify(s);
        const plan = event === 'overhead' ? 'net_pressure' : event === 'glass' ? 'patient_defense' : 'balanced';
        const draft = prepareDeltaMatch(s,true,plan,event);
        const selected = lockDeltaTactic(draft,plan);
        const restored = deserializeDelta(serializeDelta(selected))!;
        expect(restored.arenaMastery).toEqual(s.arenaMastery);
        const match = restored.draft!.choices[plan];
        const expected = deltaCupObjective(event,match).achieved;
        const next = settleDeltaMatch(restored,plan);
        expect(next.arenaMastery?.includes(event) ?? false).toBe(expected);
        expect(next.last?.arenaMastered ?? false).toBe(expected);
        expect(next.athlete.economy.cashCents - s.athlete.economy.cashCents).toBe(next.last?.cashCents);
        expect(settleDeltaMatch(next,plan)).toBe(next);
        expect(deserializeDelta(serializeDelta(next))).not.toBeNull();
        s = next;
      }
      expect(s.arenaMastery?.includes(event)).toBe(true);
    }
    expect(advanceDelta(s,T+DELTA_CAP_MS).arenaMastery).toEqual(s.arenaMastery);
    expect(deserializeDelta(serializeDelta({...s,arenaMastery:['glass','glass']}))).toBeNull();
    expect(deserializeDelta(serializeDelta({...s,arenaMedals:['glass']}))).toBeNull();
  });
  it('compares V1 and V2 mastery on identical recorded sets across all three tactics', () => {
    const initial = createDelta(T);
    const athlete = { ...initial.athlete, axes: { power: 24, agility: 24, control: 24 },
      readiness: { energy: 80, nutrition: 80, morale: 80, fatigue: 0 } };
    const plans: MatchPlan[] = ['balanced', 'net_pressure', 'patient_defense'];
    for (const event of DELTA_ARENA_EVENTS) {
      const rival = deltaRival({ ...initial, cleared: 4 }, true, 'club', event);
      const rows = plans.map(plan => {
        const matches = Array.from({ length: 40 }, (_, seed) =>
          simulatePracticeMatch(athlete, 'mastery-v5:' + seed, rival, plan));
        const wins = matches.filter(match => match.winner === 'player_pair').length;
        const legacy = matches.filter(match => deltaCupObjective(event, match, 1).achieved).length;
        const candidate = matches.filter(match => deltaCupObjective(event, match, 2).achieved).length;
        return { plan, matches: matches.length, wins, legacy, candidate };
      });
      console.log('B4_MATCHED_MASTERY', JSON.stringify({ event, rows }));
      const sum = (key: 'wins' | 'legacy' | 'candidate') => rows.reduce((n, row) => n + row[key], 0);
      expect(sum('candidate')).toBeGreaterThan(0);
      expect(sum('candidate')).toBeLessThanOrEqual(sum('wins'));
      if (event === 'overhead') expect(sum('candidate')).toBe(sum('legacy'));
      else expect(sum('candidate')).toBeLessThan(sum('legacy'));
    }
  });
  it('settles old Arena drafts with V1 rules and reloads V1 mastery receipts without revoking progress', () => {
    let s = strong();
    for (let i = 0; i < 120 && s.cleared < 4; i++) s = playDeltaMatch(s, canPlayChampion(s), 'balanced');
    expect(s.cleared).toBe(4);
    let legacyOnly = false;
    for (let i = 0; i < 120 && !legacyOnly; i++) {
      if (!canPlayChampion(s)) { s = playDeltaMatch(s, false, 'balanced'); continue; }
      const prepared = prepareDeltaMatch(s, true, 'net_pressure', 'glass');
      expect(prepared.draft?.arenaObjectiveVersion).toBe(2);
      const draft = { ...prepared.draft! };
      delete draft.arenaObjectiveVersion; // Represents a save made before V2.
      const restored = deserializeDelta(serializeDelta({ ...prepared, draft }))!;
      expect(restored.draft?.arenaObjectiveVersion).toBeUndefined();
      const match = draft.choices.net_pressure;
      if (!s.arenaMedals?.includes('glass')) {
        s = settleDeltaMatch(restored, 'net_pressure');
      } else if (deltaCupObjective('glass', match, 1).achieved && !deltaCupObjective('glass', match, 2).achieved) {
        s = settleDeltaMatch(restored, 'net_pressure');
        expect(s.last?.arenaMastered).toBe(true);
        expect(s.last?.arenaObjectiveVersion).toBeUndefined();
        expect(s.arenaMastery).toContain('glass');
        expect(deserializeDelta(serializeDelta(s))?.arenaMastery).toEqual(s.arenaMastery);
        expect(deserializeDelta(serializeDelta({ ...s, last: { ...s.last!, arenaObjectiveVersion: 2 } }))).toBeNull();
        expect(settleDeltaMatch(s, 'net_pressure')).toBe(s);
        legacyOnly = true;
      } else {
        // Use an ordinary explicit match to advance the deterministic seed without earning V1 mastery.
        s = playDeltaMatch(s, false, 'balanced');
      }
    }
    expect(legacyOnly).toBe(true);
  });
  it('runs renewable Styles and Mastery tours through actual cup wins without resetting the career', () => {
    const fresh = createDelta(T);
    expect(startDeltaTour(fresh, 'styles')).toBe(fresh);
    const base = arenaMedalist();
    expect(deltaChapterCount(base)).toBe(7);
    let s = startDeltaTour(base, 'styles');
    expect(deltaTourFeatured(s.tour!)).toEqual({ event: 'glass', usualPlan: 'patient_defense' });
    expect(startDeltaTour(s, 'mastery')).toBe(s);
    s = winCup(s, 'glass', 'patient_defense');
    expect(s.tour?.active?.rounds).toHaveLength(0);
    s = winCup(s, 'glass', 'balanced');
    expect(s.tour?.active?.rounds.map(r => r.event)).toEqual(['glass']);
    const saved = deserializeDelta(serializeDelta(s))!;
    expect(saved.tour).toEqual(s.tour);
    const away = advanceDelta(saved, saved.clockMs + DELTA_CAP_MS);
    expect(away.tour).toEqual(saved.tour);
    expect(away.matchSeq).toBe(saved.matchSeq);
    s = winCup(away, 'glass', 'net_pressure');
    expect(s.tour?.active?.rounds).toHaveLength(1);
    s = winCup(s, 'overhead', 'balanced');
    expect(s.tour?.active?.rounds).toHaveLength(1);
    s = winCup(s, 'overhead', 'net_pressure');
    expect(s.tour?.active?.rounds).toHaveLength(2);
    s = winCup(s, 'precision', 'patient_defense');
    expect(s.tour).toEqual({ completed: { styles: 1, mastery: 0 } });
    expect(settleDeltaMatch(s, 'balanced')).toBe(s);
    expect(s.arenaMedals).toEqual(base.arenaMedals);
    expect(s.cleared).toBe(base.cleared);
    expect(s.athlete.axes).toEqual(base.athlete.axes);
    expect(deserializeDelta(serializeDelta(s))?.tour).toEqual(s.tour);
    expect(deserializeDelta(serializeDelta({ ...s, tour: { completed: { styles: 999999, mastery: 0 } } }))).toBeNull();
    s = startDeltaTour(s, 'styles');
    expect(deltaTourFeatured(s.tour!)).toEqual({ event: 'overhead', usualPlan: 'net_pressure' });
    s = cancelDeltaTour(s);
    expect(s.tour?.completed.styles).toBe(1);
    s = startDeltaTour(s, 'mastery');
    for (const event of DELTA_ARENA_EVENTS) {
      const plan = event === 'glass' ? 'patient_defense' : event === 'overhead' ? 'net_pressure' : 'balanced';
      for (let i = 0; i < 30; i++) {
        s = winCup(s, event, plan);
        if (s.tour?.active?.rounds.some(round => round.event === event) || !s.tour?.active) break;
      }
    }
    expect(s.tour).toEqual({ completed: { styles: 1, mastery: 1 } });
    expect(deserializeDelta(serializeDelta(s))?.tour).toEqual(s.tour);
  });
  it('keeps a completable Styles assignment when cups are played out of order', () => {
    const base = arenaMedalist();
    let s = startDeltaTour(base, 'styles');
    expect(deltaTourAllowedPlans(s.tour!, 'overhead')).toEqual(['balanced', 'net_pressure', 'patient_defense']);
    s = winCup(s, 'overhead', 'balanced');
    expect(deltaTourAllowedPlans(s.tour!, 'precision')).toEqual(['patient_defense']);
    expect(deltaTourAllowedPlans(s.tour!, 'glass')).toEqual(['net_pressure']);
    const before = s;
    s = winCup(s, 'precision', 'net_pressure');
    expect(s.titles).toBe(before.titles + 1);
    expect(s.tour?.active?.rounds).toEqual(before.tour?.active?.rounds);
    s = winCup(s, 'precision', 'patient_defense');
    s = winCup(s, 'glass', 'net_pressure');
    expect(s.tour?.completed.styles).toBe(1);
    expect(deserializeDelta(serializeDelta(s))?.tour).toEqual(s.tour);
  });
  it('offers earned-cash coaching without stacking, extra XP, or blocking zero-cash preparation', () => {
    const early = firstWin();
    expect(buyDeltaCoaching(early, 'power')).toBe(early);
    let s = arenaMedalist();
    const paid = buyDeltaCoaching(s, 'power');
    expect(paid.athlete.economy.cashCents).toBe(s.athlete.economy.cashCents - DELTA_COACH_COST_CENTS);
    expect(paid.xp).toBe(s.xp);
    expect(paid.preparedAxis).toBe('power');
    expect(effectiveAxes(paid).power - effectiveAxes(s).power).toBeCloseTo(0.8);
    expect(buyDeltaCoaching(paid, 'agility')).toBe(paid);
    expect(startDeltaTraining(paid, 'agility')).toBe(paid);
    expect(deserializeDelta(serializeDelta(paid))?.preparedAxis).toBe('power');
    const draft = prepareDeltaMatch(paid, false, 'balanced');
    expect(draft.draft?.athleteAxes).toEqual(effectiveAxes(paid));
    s = settleDeltaMatch(draft, 'balanced');
    expect(s.preparedAxis).toBeUndefined();
    const zero = { ...s, athlete: { ...s.athlete, economy: { ...s.athlete.economy,
      cashCents: 0, lifetimeSpentCents: s.athlete.economy.lifetimeEarnedCents } } };
    expect(buyDeltaCoaching(zero, 'agility')).toBe(zero);
    const free = startDeltaTraining(zero, 'agility');
    expect(free.training?.axis).toBe('agility');
    expect(advanceDelta(free, free.clockMs + 60000).preparedAxis).toBe('agility');
  });
  it('switches court side freely only between sets, preserving the frozen match and save', () => {
    const s = championWin();
    const side = s.athlete.preferredSide === 'left' ? 'right' : 'left';
    const changed = selectDeltaSide(s, side);
    expect(changed.athlete.preferredSide).toBe(side);
    expect(changed.athlete.economy).toEqual(s.athlete.economy);
    expect(changed.xp).toBe(s.xp);
    expect(deserializeDelta(serializeDelta(changed))?.athlete.preferredSide).toBe(side);
    const draft = prepareDeltaMatch(changed, false, 'balanced');
    expect(draft.draft?.choices.balanced.playerSide).toBe(side);
    expect(selectDeltaSide(draft, s.athlete.preferredSide)).toBe(draft);
    expect(selectDeltaSide(createDelta(T), side).cleared).toBe(0);
  });
  it('unlocks story chapters only with sporting milestones and keeps acknowledgement reward-free', () => {
    const fresh = createDelta(1000);
    expect(deltaChapterCount(fresh)).toBe(1);
    const milestones = [
      { ...fresh, wins: 1 },
      ...[1, 2, 3, 4].map(cleared => ({ ...fresh, wins: 1, cleared })),
    ];
    expect(milestones.map(deltaChapterCount)).toEqual([2, 3, 4, 5, 6]);
    expect(DELTA_CHAPTERS).toHaveLength(7);
    const read = dismissDeltaChapter(fresh);
    expect(read).toEqual({ ...fresh, seenChapters: 1 });
    expect(dismissDeltaChapter(read)).toEqual(read);
    expect(deserializeDelta(serializeDelta(read))?.seenChapters).toBe(1);
  });
  it('starts without income and cannot advance the champion through time or unqualified attempts', () => {
    const s = createDelta(T);
    expect(incomeRate(s)).toBe(0);
    expect(playDeltaMatch(s,true,'balanced')).toBe(s);
    const away = advanceDelta(s, T + 20 * DELTA_CAP_MS);
    expect(away.matchSeq).toBe(0);
    expect(away.bankCents).toBe(0);
    expect(away.cleared).toBe(0);
  });
  it('earns income from real victories and collects each capped balance exactly once', () => {
    const s = firstWin();
    expect(incomeRate(s)).toBe(600);
    const away = advanceDelta(s, T + 20 * DELTA_CAP_MS);
    expect(away.bankCents).toBe(incomeCapacity(s));
    expect(away.matchSeq).toBe(s.matchSeq);
    expect(advanceDelta(away, T)).toBe(away);
    expect(advanceDelta(away, away.clockMs)).toBe(away);
    const collected = collectDelta(away);
    expect(collected.athlete.economy.cashCents - away.athlete.economy.cashCents).toBe(away.bankCents);
    expect(collectDelta(collected)).toBe(collected);
    expect(advanceDelta(collected, away.clockMs).bankCents).toBe(0);
    const restored = deserializeDelta(serializeDelta(collected));
    expect(restored).toEqual(JSON.parse(JSON.stringify(collected)));
    expect(collectDelta(restored!)).toBe(restored);
  });
  it('retains fractional income across ticks and discards excess at the cap', () => {
    const s = firstWin();
    let ticked = s;
    for (let i = 1; i <= 360; i++) ticked = advanceDelta(ticked, T + i*10000);
    expect(ticked.bankCents).toBe(incomeRate(s));
    expect(ticked.bankCents).toBe(advanceDelta(s, T+3600000).bankCents);
    expect(advanceDelta(ticked, T+100*DELTA_CAP_MS).incomeRemainder).toBe(0);
  });
  it('bulk purchases match individual purchases, retain current gear, and survive reload/cancel', () => {
    const s = createDelta(T);
    const bulk = buyDeltaGear(s,10);
    let single = s;
    for (let i=0;i<5;i++) single=buyDeltaGear(single,1);
    expect(bulk.gearLevel).toBe(4);
    expect(bulk.pending).toEqual(single.pending);
    expect(bulk.athlete.economy.cashCents).toBe(single.athlete.economy.cashCents);
    expect(bulk.athlete.equippedItems.racket).toBe(s.athlete.equippedItems.racket);
    const restored = deserializeDelta(serializeDelta(bulk))!;
    const installed = advanceDelta(restored,T+10000);
    expect(installed.gearLevel).toBe(5);
    expect(installed.pending).toBeNull();
    expect(installed.athlete.equippedItems.racket).toBe('racket_balanced_hybrid');
    expect(advanceDelta(installed,T+10000)).toBe(installed);
    const cancelled = cancelDeltaGear(restored);
    expect(cancelled.gearLevel).toBe(4);
    expect(cancelled.athlete.economy.cashCents-restored.athlete.economy.cashCents).toBe(gearCost(4));
    expect(cancelDeltaGear(cancelled)).toBe(cancelled);
    expect(cancelled.athlete.economy.lifetimeEarnedCents).toBe(restored.athlete.economy.lifetimeEarnedCents);
    expect(cancelled.athlete.economy.lifetimeSpentCents).toBe(restored.athlete.economy.lifetimeSpentCents-gearCost(4));
  });
  it('runs independent study and fitting; paused study does not progress, completion pays once', () => {
    let s = startDeltaStudy(buyDeltaGear(createDelta(T),10));
    const xp = s.xp;
    s = pauseDeltaStudy(s);
    s = advanceDelta(s,T+30000);
    expect(s.gearLevel).toBe(5);
    expect(s.study?.remainingMs).toBe(30000);
    expect(s.xp).toBe(xp);
    s = pauseDeltaStudy(s);
    s = advanceDelta(s,T+60000);
    expect(s.xp).toBe(xp+12);
    expect(s.study).toBeNull();
    expect(advanceDelta(s,T+90000).xp).toBe(xp+12);
  });
  it('keeps the same deterministic trace for the same state, gate and tactic', () => {
    const s = strong();
    const a = playDeltaMatch(s,false,'net_pressure','patient_defense');
    const b = playDeltaMatch(s,false,'net_pressure','patient_defense');
    expect(a).toEqual(b);
    expect(a.last?.match.events.length).toBeGreaterThan(0);
    expect(a.matchSeq).toBe(1);
  });
  it('a real champion victory advances exactly one circuit and improves the future income and workshop', () => {
    const s = championWin();
    expect(s.last?.advanced).toBe(true);
    expect(s.last?.match.winner).toBe('player_pair');
    expect(s.localWins).toBe(0);
    expect(incomeRate(s)).toBe(1200);
    expect(gearLimit(s)).toBe(25);
    expect(advanceDelta(s,T+DELTA_CAP_MS).cleared).toBe(1);
    expect(deserializeDelta(serializeDelta(s))).not.toBeNull();
  });
  it('uses base attributes, charges learning once, preserves partner history and has free switching', () => {
    const s = championWin();
    const low = { ...s, athlete: { ...s.athlete, axes: { power: 4, agility: 4, control: 4 } }, gearLevel: 20, xp: 300 };
    expect(effectiveAxes(low).control).toBeGreaterThan(4);
    expect(chooseDeltaPerk(low,'control')).toBe(low);
    const learned = chooseDeltaPerk({ ...s, xp: 300 },'power');
    const other = chooseDeltaPerk(learned,'agility');
    const back = chooseDeltaPerk(other,'power');
    expect(back.xp).toBe(other.xp);
    expect(back.equipped).toBe('power');
    const p = Object.keys(s.athlete.partnerChemistry).find(id => id !== s.athlete.selectedPartnerId)!;
    expect(switchDeltaPartner(s,p)).toBe(s);
    const trial = playDeltaMatch(inviteDeltaTrial(s,p), false, 'balanced');
    expect(trial.athlete.selectedPartnerId).toBe(s.athlete.selectedPartnerId);
    expect(trial.athlete.story.pairHistory?.[p]?.played).toBe(1);
    const swapped = switchDeltaPartner(trial,p);
    expect(swapped.athlete.selectedPartnerId).toBe(p);
    expect(swapped.athlete.story.pairHistory).toEqual(trial.athlete.story.pairHistory);
    expect(swapped.athlete.partnerChemistry).toEqual(trial.athlete.partnerChemistry);
  });
  it('saves a locked shared opening and settles only the selected continuation after reload', () => {
    const s = strong();
    const draft = prepareDeltaMatch(s,false,'balanced');
    expect(draft.draft).not.toBeNull();
    expect(draft.matchSeq).toBe(s.matchSeq);
    expect(draft.athlete.economy).toEqual(s.athlete.economy);
    expect(prepareDeltaMatch(draft,false,'net_pressure')).toBe(draft);
    const restored = deserializeDelta(serializeDelta(draft));
    expect(restored?.draft).toEqual(draft.draft);
    const d = restored!.draft!;
    const end = d.choices.balanced.events.findIndex(e => e.scoreAfter.gamesPlayer+e.scoreAfter.gamesOpponent===2)+1;
    expect(end).toBeGreaterThan(0);
    expect(d.choices.net_pressure.events.slice(0,end)).toEqual(d.choices.balanced.events.slice(0,end));
    expect(d.choices.patient_defense.events.slice(0,end)).toEqual(d.choices.balanced.events.slice(0,end));
    const after = settleDeltaMatch(restored!,'net_pressure');
    expect(after.last?.match).toEqual(d.choices.net_pressure);
    expect(after.draft).toBeNull();
    expect(after.matchSeq).toBe(1);
    expect(settleDeltaMatch(after,'patient_defense')).toBe(after);
    expect(deserializeDelta(serializeDelta(after))).not.toBeNull();
  });
  it('keeps an earned manager optional and caps the first return even after a very long absence', () => {
    expect(toggleDeltaManager(createDelta(T)).managerAutoCollect).toBe(false);
    const s = championWin();
    const managed = toggleDeltaManager(s);
    expect(managed.managerAutoCollect).toBe(true);
    const returned = advanceDelta(managed,T+50*DELTA_CAP_MS);
    expect(returned.bankCents).toBe(0);
    expect(returned.athlete.economy.cashCents - managed.athlete.economy.cashCents).toBe(incomeCapacity(s));
    expect(returned.matchSeq).toBe(s.matchSeq);
    expect(advanceDelta(returned,returned.clockMs)).toBe(returned);
    expect(deserializeDelta(serializeDelta(returned))).not.toBeNull();
  });
  it('bounds percentage projections and keeps stored base axes unchanged', () => {
    const s = { ...strong(), gearLevel: 55, cleared: 4 };
    expect(effectiveAxes(s,'percentage')).toEqual({ power:36.6, agility:34.95, control:37.5 });
    expect(s.athlete.axes).toEqual({power:30,agility:30,control:30});
    expect(effectiveAxes(s,'additive')).toEqual({power:33.3,agility:32.2,control:34.4});
  });
  it('allows free progress from zero cash, retains base stats and preserves chapters', () => {
    const initial = createDelta(T);
    let s = { ...initial, athlete: { ...initial.athlete, economy: { ...initial.athlete.economy, cashCents: 0, lifetimeSpentCents: initial.athlete.economy.cashCents } } };
    expect(buyDeltaGear(s,1)).toBe(s);
    expect(improveDeltaHome(s)).toBe(s);
    s = advanceDelta(startDeltaStudy(s),T+30000);
    expect(s.xp).toBe(initial.xp+12);
    s = improveDeltaAxis({ ...s, xp: 100 },'power');
    expect(s.athlete.axes.power).toBe(initial.athlete.axes.power+1);
    s = dismissDeltaChapter(s);
    expect(deserializeDelta(serializeDelta(s))?.seenChapters).toBe(1);
    expect(DELTA_SAVE_KEY).not.toBe(PRIMARY_SAVE_KEY);
    expect(DELTA_SAVE_KEY).not.toBe(BACKUP_SAVE_KEY);
    expect(deserializeDelta(serializeDelta(s).replace('checksum','invalid'))).toBeNull();
  });
  it('earns income only from the end of a timed victory and never from an unfinished set', () => {
    const s = strong();
    const timing = { durationMs: () => 90_000, deadlineMs: T + 90_000, scale: 1, opening: 'club' } as const;
    expect(playDeltaMatch(s, false, 'balanced', undefined, 'additive', { ...timing, deadlineMs: T + 10_000 })).toBe(s);
    const won = playDeltaMatch(s, false, 'balanced', undefined, 'additive', timing);
    expect(won.wins).toBe(1);
    expect(won.clockMs).toBe(T + 90_000);
    expect(won.bankCents).toBe(0);
    expect(advanceDelta(won, T + 150_000).bankCents).toBe(10);
  });

  it('saves tactics without settling and gates review, drills, and income independently', () => {
    const before = championWin();
    const s = startDeltaTraining(startDeltaStudy(before), 'agility');
    const prep = advanceDelta(s, T + 10_000);
    const draft = lockDeltaTactic(prepareDeltaMatch(prep, false, 'net_pressure'), 'patient_defense');
    expect(draft.matchSeq).toBe(before.matchSeq);
    const restored = deserializeDelta(serializeDelta(draft))!;
    expect(restored.draft?.selected).toBe('patient_defense');
    expect(settleDeltaMatch(restored, 'net_pressure')).toBe(restored);
    const during = advanceDelta(restored, T + 90_000);
    expect(during.training?.remainingMs).toBe(50_000);
    expect(during.study).toBeNull();
    expect(during.bankCents).toBe(30);
    const finished = settleDeltaMatch(during, 'patient_defense');
    expect(settleDeltaMatch(finished, 'patient_defense')).toBe(finished);
    const trained = advanceDelta(finished, T + 140_000);
    expect(trained.xp - finished.xp).toBe(24);
    expect(trained.preparedAxis).toBe('agility');
    expect(playDeltaMatch(trained, false, 'balanced').preparedAxis).toBeUndefined();
  });

  it('opens sidegrade frames after two titles and preserves the original tuning and save', () => {
    let s = championWin();
    expect(improveDeltaEdition(s,'placement')).toBe(s);
    for (let i = 0; i < 30 && s.cleared < 2; i++) s = playDeltaMatch(s, canPlayChampion(s), 'balanced');
    expect(s.cleared).toBe(2);
    const original = buyDeltaGear(s, 2);
    const ordered = improveDeltaEdition(original, 'placement');
    expect(ordered.workshop?.placement).toBe(0);
    const equipped = equipDeltaEdition(ordered, 'placement');
    expect(equipped.athlete.equippedItems.racket).toBe('racket_light_control');
    expect(effectiveAxes(equipped).control).toBeGreaterThan(effectiveAxes(original).control);
    expect(effectiveAxes(equipped).power).toBeLessThan(effectiveAxes(original).power);
    expect(deserializeDelta(serializeDelta(equipped))).not.toBeNull();
    expect(equipDeltaEdition(equipped, 'original').athlete.equippedItems.racket).toBe(original.athlete.equippedItems.racket);
    expect(equipped.gearLevel).toBe(original.gearLevel);
  });

  it('refunds only attribute purchases and does so once', () => {
    const original = { ...createDelta(T), xp: 100 };
    const upgraded = improveDeltaAxis(improveDeltaAxis(original, 'power'), 'agility');
    const restored = respecDeltaAxes(upgraded);
    expect(restored.xp).toBe(original.xp);
    expect(restored.athlete.axes).toEqual(original.athlete.axes);
    expect(respecDeltaAxes(restored)).toBe(restored);
  });

});
