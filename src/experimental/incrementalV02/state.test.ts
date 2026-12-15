import { describe, expect, it } from 'vitest';
import { creditCash } from '../../core/economy/ledger';
import { freshRpg } from '../../lib/legacies/progression';
import { advanceDevelopment, creditEffort, effortProgress, startHomeProgram } from '../v10c/development';
import { advanceCandidate, EARTH_EFFORT } from '../liveSettlement/candidateCareer';
import { createArchiveCareer } from '../v10g/sportFirst';
import { advanceDelta, type DeltaState } from '../w19/deltaEngine';
import { decodeCandidate, encodeCandidate, wrapCandidate } from '../liveSettlement/candidateSave';
import { bulkQuote, effortRequirement, globalOrdinal, PHASE2, price, tierCap, TRACKS, yieldAt } from './economy';
import { isIncOp, type IncSave } from './extension';
import {
  act, afterAdvance, freshInc, incCurve, incProgression, investedCents, moveQuote, reconcile, trackYield, validInc, type IncState,
} from './state';

const now = 1796800400000;
const rich = (d: DeltaState, cents: number): DeltaState =>
  ({ ...d, athlete: { ...d.athlete, economy: creditCash(d.athlete.economy, cents, 'test:' + cents).ledger } });
const base = (cash = 0): IncSave => {
  const delta = rich(createArchiveCareer(now, 'sport-stable'), cash);
  return reconcile({ ...wrapCandidate(delta), rpg: freshRpg() });
};
const cash = (s: IncSave) => s.delta.athlete.economy.cashCents;
const matchFansAt = (frontier: number) => Math.floor(6 * (frontier + 1));
const strip = (s: IncSave) => JSON.parse(JSON.stringify({ ...s, inc: { ...s.inc, last: null } }));

describe('V0.2 incremental state', () => {
  it('creates a versioned block whose counters start at the current career, so nothing is back-paid', () => {
    const s = base();
    expect(validInc(s.inc, s.delta)).toBe(true);
    expect(s.inc!.fans).toBe(0);
    expect(s.inc!.seen.matchSeq).toBe(s.delta.matchSeq);
  });

  it('Buy 1 and Buy Max debit the exact price through the ledger and raise the yield', () => {
    const s = base(0);
    const one = act(s, { op: 'buy', track: 'power', count: 1 })!;
    expect(cash(s) - cash(one)).toBe(2000);
    expect(one.inc!.local.power).toBe(1);
    expect(trackYield(one.inc!, 'power')).toBe(1100);
    expect(one.delta.txSeq).toBe(s.delta.txSeq + 1);
    const max = act(one, { op: 'buy', track: 'power', count: 'max' })!;
    const q = bulkQuote(PHASE2, 0, 1, cash(one));
    expect(q.count).toBeGreaterThan(1);
    expect(max.inc!.local.power).toBe(1 + q.count);
    let sum = 0;
    for (let g = 1; g <= q.count; g++) sum += price(PHASE2, g);
    expect(cash(one) - cash(max)).toBe(sum);
    expect(cash(max)).toBeLessThan(q.nextPrice!);
    expect(act(max, { op: 'buy', track: 'power', count: 1 })).toBeNull();
    expect(act(s, { op: 'buy', track: 'agility', count: 25 })).toBeNull(); // beyond the tier cap
  });

  it('moving house needs every track at the tier max, costs 5 x C(24) and keeps every yield equal', () => {
    let s = base(100_000_000);
    expect(moveQuote(s.inc!)).toBeNull();
    for (const t of TRACKS.slice(0, 4)) s = act(s, { op: 'buy', track: t, count: 'max' })!;
    expect(act(s, { op: 'move' })).toBeNull();
    s = act(s, { op: 'buy', track: 'computer', count: 'max' })!;
    const yields = TRACKS.map(t => trackYield(s.inc!, t));
    const moved = act(s, { op: 'move' })!;
    expect(cash(s) - cash(moved)).toBe(40490);
    expect(moved.inc!.tier).toBe(1);
    expect(TRACKS.map(t => trackYield(moved.inc!, t))).toEqual(yields);
    expect(yields[0]).toBe(yieldAt(PHASE2, globalOrdinal(PHASE2, 0, tierCap(PHASE2, 0))));
  });

  it('a finished Home drill credits base and trainer bonus once, in one authoritative step', () => {
    let s = base(1_000_000);
    s = act(s, { op: 'buy', track: 'power', count: 9 })!;
    expect(trackYield(s.inc!, 'power')).toBe(2850);
    const started = { ...s, delta: startHomeProgram(s.delta, 'power') };
    const progression = incProgression(PHASE2, started.inc);
    const advanced = advanceCandidate(started, now + 60_000, progression) as IncSave;
    const boosted = reconcile(afterAdvance(started, advanced));
    expect(boosted.inc!.bonusEffort.power).toBe(22);
    expect(boosted.inc!.last).toEqual({ kind: 'drill', track: 'power', base: 12, bonus: 22 });
    // Exactly one credit of 12 + 22 through the single path; afterAdvance never adds effort.
    const expected = creditEffort({ ...started.delta, development: { ...started.delta.development!, home: null } }, 'power', 12 + 22, incCurve(PHASE2));
    expect(boosted.delta.athlete.axes).toEqual(expected.athlete.axes);
    expect(boosted.delta.development!.effort).toEqual(expected.development!.effort);
    expect(afterAdvance(started, advanced).delta).toBe(advanced.delta);
    expect(reconcile(afterAdvance(boosted, boosted))).toEqual(reconcile(boosted));
  });

  it('a trainer bought while a drill runs counts at completion, and the preview says so', () => {
    let s = base(1_000_000);
    const started = { ...s, delta: startHomeProgram(s.delta, 'agility') };
    s = act(started, { op: 'buy', track: 'agility', count: 9 })!;
    const curve = incCurve(PHASE2, s.inc);
    expect(curve.bonus(s.delta.development!.home!, 'home')).toBe(22);
    const done = advanceCandidate(s, now + 60_000, incProgression(PHASE2, s.inc));
    const expected = creditEffort({ ...s.delta, development: { ...s.delta.development!, home: null } }, 'agility', 12 + 22, curve);
    expect(done.delta.athlete.axes.agility).toBe(expected.athlete.axes.agility);
    expect(effortProgress(done.delta, 'agility', curve)).toEqual(effortProgress(expected, 'agility', curve));
    const without = creditEffort({ ...s.delta, development: { ...s.delta.development!, home: null } }, 'agility', 12, curve);
    expect(effortProgress(done.delta, 'agility', curve)).not.toEqual(effortProgress(without, 'agility', curve));
  });

  it('a finished Endurance session credits base and bonus once under the session id', () => {
    let s = base(1_000_000);
    s = act(s, { op: 'buy', track: 'endurance', count: 9 })!;
    const id = s.identity + ':earth:7';
    const before: IncSave = { ...s, earth: { remaining: 60000, id } };
    const after = advanceCandidate(before, now + 60_000, incProgression(PHASE2, before.inc)) as IncSave;
    expect(after.earth).toBeUndefined();
    expect(after.rpg!.effort.endurance).toBe(EARTH_EFFORT + Math.floor(15 * 1850 / 1000));
    expect(after.rpg!.claimedTraining).toEqual([id]);
    const done = afterAdvance(before, after, EARTH_EFFORT);
    expect(done.rpg).toBe(after.rpg);
    expect(done.inc!.bonusEffort.endurance).toBe(27);
    expect(afterAdvance(done, done, EARTH_EFFORT)).toBe(done);
  });

  it('the effort curve matches 10 + 5L through level 12 and grows x1.6 above, with exact carry-over', () => {
    const curve = incCurve(PHASE2);
    for (let L = 0; L <= 12; L++) expect(curve.requirement(L)).toBe(10 + 5 * L);
    expect(curve.requirement(13)).toBe(effortRequirement(PHASE2, 13));
    expect(curve.requirement(13)).toBe(Math.ceil(75 * 1.6));
    expect(curve.requirement(30)).toBeNull();
    const s = base();
    let d = { ...s.delta, athlete: { ...s.delta.athlete, axes: { ...s.delta.athlete.axes, control: 12 } } };
    d = creditEffort(d, 'control', 70 + 50, curve); // 70 to reach 13, 50 carried
    expect(d.athlete.axes.control).toBe(13);
    expect(effortProgress(d, 'control', curve)).toEqual({ effort: 50, goal: 120 });
    // Legacy-unit projection keeps old builds valid: floor(50 * 75 / 120) = 31 < 75.
    expect(d.development!.effort.control).toBe(31);
    // Credit in pieces equals credit at once (no rounding drift).
    let e = { ...s.delta, athlete: { ...s.delta.athlete, axes: { ...s.delta.athlete.axes, control: 12 } } };
    for (let i = 0; i < 12; i++) e = creditEffort(e, 'control', 10, curve);
    expect(e.athlete.axes.control).toBe(13);
    expect(effortProgress(e, 'control', curve).effort).toBe(50);
    // Legacy behaviour is unchanged without a curve.
    const legacy = creditEffort({ ...s.delta, athlete: { ...s.delta.athlete, axes: { ...s.delta.athlete.axes, power: 0 } },
      development: { ...s.delta.development!, effort: { ...s.delta.development!.effort, power: 0 } } }, 'power', 10 + 15 + 3);
    expect(legacy.athlete.axes.power).toBe(2);
    expect(legacy.development!.effort.power).toBe(3);
    expect(legacy.development!.exact).toBeUndefined();
  });

  it('cancelling or reloading a drill never credits; reload keeps exact progress', () => {
    const s = base();
    const curve = incCurve(PHASE2);
    let d = { ...s.delta, athlete: { ...s.delta.athlete, axes: { ...s.delta.athlete.axes, power: 14 } } };
    d = creditEffort(d, 'power', 100, curve);
    const save = { ...s, delta: d };
    const again = decodeCandidate(encodeCandidate(save)) as IncSave;
    expect(effortProgress(again.delta, 'power', curve)).toEqual(effortProgress(d, 'power', curve));
    const running = startHomeProgram(again.delta, 'power');
    const half = advanceDevelopment(running, 30_000, false, curve);
    expect(effortProgress(half, 'power', curve)).toEqual(effortProgress(d, 'power', curve));
  });

  it('a stale or rolled-back exact record is re-derived conservatively from the legacy projection', () => {
    const s = base();
    const curve = incCurve(PHASE2);
    let d = { ...s.delta, athlete: { ...s.delta.athlete, axes: { ...s.delta.athlete.axes, power: 13 } } };
    d = creditEffort(d, 'power', 60, curve);
    // An older build credits 10 legacy units without touching `exact`.
    const old = { ...d, development: { ...d.development!, effort: { ...d.development!.effort, power: d.development!.effort.power + 10 } } };
    const p = effortProgress(old, 'power', curve);
    expect(p.goal).toBe(curve.requirement(13));
    expect(p.effort).toBeGreaterThan(60);
    expect(p.effort).toBeLessThan(p.goal);
  });

  it('fans come once per settled match, and reconcile is idempotent', () => {
    const s = base();
    const won = { ...s, delta: { ...s.delta, matchSeq: s.delta.matchSeq + 1, wins: s.delta.wins + 1 } };
    const r1 = reconcile(won);
    expect(r1.inc!.fans).toBe(6);
    expect(reconcile(r1)).toEqual(r1);
    const lost = reconcile({ ...r1, delta: { ...r1.delta, matchSeq: r1.delta.matchSeq + 1 } });
    expect(lost.inc!.fans).toBe(8);
    expect(lost.inc!.fansFrom).toEqual({ matches: 8, content: 0 });
  });

  it('one passive bank: sponsor accrual is moved, not copied; collect pays once; the bank is capped', () => {
    const b = base();
    const s: IncSave = { ...b, inc: { ...b.inc!, fans: 1000, fansFrom: { matches: 1000, content: 0 } } };
    const capped = reconcile({ ...b, delta: { ...b.delta, bankCents: 500 } });
    expect(capped.inc!.bankCents).toBe(0); // zero passive rate means zero capacity: nothing mints
    const withSponsor = reconcile({ ...s, delta: { ...s.delta, bankCents: 500 } });
    expect(withSponsor.delta.bankCents).toBe(0);
    expect(withSponsor.inc!.bankCents).toBe(500);
    expect(reconcile(withSponsor).inc!.bankCents).toBe(500);
    const paid = act(withSponsor, { op: 'collect' })!;
    expect(cash(paid) - cash(withSponsor)).toBe(500);
    expect(paid.inc!.bankCents).toBe(0);
    expect(act(paid, { op: 'collect' })).toBeNull();
    const famous: IncSave = paid;
    let t = famous;
    for (let h = 1; h <= 12; h++) t = reconcile({ ...t, delta: { ...t.delta, clockMs: famous.delta.clockMs + h * 3_600_000 } });
    expect(t.inc!.bankCents).toBe(8 * 3000);
  });

  it('content is optional, takes one minute of free time, pauses during drills and pays 20 fans', () => {
    const s = base();
    const started = act(s, { op: 'content' })!;
    expect(act(started, { op: 'content' })).toBeNull();
    const drilling = { ...started, delta: startHomeProgram(started.delta, 'control') };
    expect(act({ ...s, delta: drilling.delta }, { op: 'content' })).toBeNull();
    const paused = reconcile({ ...drilling, delta: { ...drilling.delta, clockMs: drilling.delta.clockMs + 60_000 } });
    expect(paused.inc!.content).toEqual({ remainingMs: 60_000 });
    const done = reconcile({ ...started, delta: { ...started.delta, clockMs: started.delta.clockMs + 60_000 } });
    expect(done.inc!.content).toBeNull();
    expect(done.inc!.fans).toBe(20);
    expect(done.inc!.fansFrom.content).toBe(20);
  });

  it('save/reload keeps the block; a damaged block keeps valid infrastructure and quarantines the raw block', () => {
    const s = act(base(50_000), { op: 'buy', track: 'agility', count: 3 })!;
    const again = decodeCandidate(encodeCandidate(s)) as IncSave;
    expect(strip(again)).toEqual(strip(s));
    const broken = reconcile({ ...s, inc: { ...s.inc!, fans: -1 } as IncState });
    expect(broken.inc!.recovered).toBe(1);
    expect(broken.inc!.local.agility).toBe(3);
    expect(broken.inc!.spentCents).toBe(s.inc!.spentCents);
    expect(broken.inc!.last).toEqual({ kind: 'recovered', refundCents: 0, levelsKept: true });
    expect(cash(broken)).toBe(cash(s));
    expect(broken.incQuarantine).toHaveLength(1);
    expect(reconcile(broken)).toEqual(broken);
    const decoded = decodeCandidate(encodeCandidate(broken)) as IncSave;
    expect(decoded.incQuarantine).toEqual(broken.incQuarantine);
  });

  it('unreadable infrastructure is refunded once through the ledger, never silently lost', () => {
    const s = act(base(50_000), { op: 'buy', track: 'agility', count: 3 })!;
    const spent = s.inc!.spentCents;
    expect(spent).toBe(investedCents(PHASE2, 0, s.inc!.local));
    const broken = reconcile({ ...s, inc: { ...s.inc!, local: { agility: 'x' } } as unknown as IncState });
    expect(broken.inc!.local.agility).toBe(0);
    expect(broken.inc!.spentCents).toBe(0);
    expect(cash(broken) - cash(s)).toBe(spent);
    expect(broken.inc!.last).toEqual({ kind: 'recovered', refundCents: spent, levelsKept: false });
    expect(reconcile(broken)).toEqual(broken);
    expect(reconcile({ ...s, inc: 'garbage' as unknown as IncState }).inc!.recovered).toBe(1);
    expect(cash(reconcile({ ...s, inc: 'garbage' as unknown as IncState }))).toBe(cash(s));
  });

  it('a block written by a newer version is held untouched and accepts no commands', () => {
    const s = base(50_000);
    const future = { ...s, inc: { ...s.inc!, version: 2 } as unknown as IncState };
    const r = reconcile({ ...future, delta: { ...future.delta, clockMs: future.delta.clockMs + 60_000, bankCents: 300 } });
    expect(r.inc).toEqual(future.inc);
    expect(r.delta.bankCents).toBe(300);
    expect(act(future, { op: 'collect' })).toBeNull();
  });

  it('repeat titles pay reduced fans and add no permanent fame; unique milestones do', () => {
    const s = base();
    const first = reconcile({ ...s, delta: { ...s.delta, matchSeq: s.delta.matchSeq + 1, wins: s.delta.wins + 1, titles: s.delta.titles + 1, cleared: s.delta.cleared + 1 } });
    expect(first.inc!.fans).toBe(6 + 60);
    expect(first.inc!.reputation).toBeUndefined();
    const repeat = reconcile({ ...first, delta: { ...first.delta, matchSeq: first.delta.matchSeq + 1, wins: first.delta.wins + 1, titles: first.delta.titles + 1 } });
    expect(repeat.inc!.fans - first.inc!.fans).toBe(matchFansAt(1) + Math.floor(60 * 2 / 4));
    expect(repeat.inc!.reputation).toEqual({ repeatTitles: 1 });
    // Content fame depends on unique milestones only.
    const clip = act(repeat, { op: 'content' })!;
    const done = reconcile({ ...clip, delta: { ...clip.delta, clockMs: clip.delta.clockMs + 60_000 } });
    expect(done.inc!.fansFrom.content).toBe(20 * 2);
  });

  it('manager auto-collect never bypasses the V0.2 bank, and content waits out a drill that ended since', () => {
    const s = base();
    const auto = { ...s, delta: { ...s.delta, managerAutoCollect: true, cleared: 1, bankCents: 0 } };
    const legacy = advanceDelta(auto.delta, auto.delta.clockMs + 3_600_000);
    const v02 = advanceDelta(auto.delta, auto.delta.clockMs + 3_600_000, 1, false, incProgression(PHASE2, auto.inc).advance);
    expect(v02.athlete.economy.cashCents).toBe(auto.delta.athlete.economy.cashCents);
    expect(v02.bankCents).toBeGreaterThanOrEqual(legacy.bankCents);
    const clip = act(s, { op: 'content' })!;
    const drilling = reconcile({ ...clip, delta: startHomeProgram(clip.delta, 'power') });
    const finished = reconcile({ ...drilling, delta: { ...drilling.delta, development: { ...drilling.delta.development!, home: null }, clockMs: drilling.delta.clockMs + 60_000 } });
    expect(finished.inc!.content).toEqual({ remainingMs: 60_000 });
  });

  it('collect never exceeds the ledger cap: the rest stays in the bank', () => {
    const b = base();
    const nearCap = { ...b.delta, athlete: { ...b.delta.athlete, economy: { ...b.delta.athlete.economy, lifetimeEarnedCents: 9_999_999_99 - 500 } } };
    const s: IncSave = { ...b, delta: nearCap, inc: { ...b.inc!, bankCents: 2_000_000_000 } };
    const paid = act(s, { op: 'collect' })!;
    expect(cash(paid) - cash(s)).toBe(500);
    expect(paid.inc!.bankCents).toBe(2_000_000_000 - 500);
    expect(act(paid, { op: 'collect' })).toBeNull();
  });

  it('rejects malformed commands', () => {
    expect(isIncOp({ op: 'buy', track: 'power', count: 0 })).toBe(false);
    expect(isIncOp({ op: 'buy', track: 'speed', count: 1 })).toBe(false);
    expect(isIncOp({ op: 'buy', track: 'computer', count: 'max' })).toBe(true);
    expect(isIncOp({ op: 'mint' })).toBe(false);
    expect(act({ ...base(), inc: undefined }, { op: 'collect' })).toBeNull();
    expect(freshInc(base().delta).version).toBe(1);
  });
});

it('preserves fractional audience earnings on same-tick reconciliation', () => {
  const before = base();
  const state = reconcile({ ...before, inc: { ...before.inc!, fans: 1000, fansFrom: { matches: 1000, content: 0 } },
    delta: { ...before.delta, clockMs: now + 1000 } });
  expect(state.inc!.remainder).toBeGreaterThan(0);
  expect(reconcile(state)).toEqual(state);
});

it('salvage preserves historic payment, accrued bank and content pause after an unrelated field error', () => {
  const bought = act(base(50_000), { op: 'buy', track: 'agility', count: 1 })!;
  const broken = { ...bought, inc: { ...bought.inc!, spentCents: 1900, bankCents: 1500, fans: -1, fansFrom: { matches: 1000, content: 0 },
    seen: { ...bought.inc!.seen, blocked: true }, content: { remainingMs: 1000 } },
    delta: { ...bought.delta, clockMs: now + 3000 } };
  const restored = reconcile(broken);
  expect(restored.inc!.spentCents).toBe(1900);
  expect(restored.inc!.bankCents).toBe(1502); // Three seconds at 3,000 cents per hour.
  expect(restored.inc!.content?.remainingMs).toBe(1000);
});

it('pins paid levels and bank to the saved definition even when reopening with the other ladder', () => {
  const s = act(base(50_000), { op: 'buy', track: 'agility', count: 3 })!;
  const saved = { ...s, inc: { ...s.inc!, bankCents: 900, fansFrom: { matches: 1000, content: 0 }, fans: 1000 } };
  const back = reconcile(saved, 'control-160');
  expect(back.inc.ladder).toBe('phase2-200');
  expect(back.inc.configPin).toBe('0b00f26ad3e53e');
  expect(freshInc(s.delta, 'control-160').configPin).toBe('0db127d9a4ee1b');
  expect(back.inc.spentCents).toBe(s.inc!.spentCents);
  expect(back.inc.bankCents).toBe(900);
  expect(validInc({ ...back.inc, configPin: undefined })).toBe(true);
  const mismatch = { ...saved, inc: { ...saved.inc, configPin: 'changed-price-or-tier' } };
  expect(reconcile(mismatch)).toBe(mismatch);
  expect(act(mismatch, { op: 'collect' })).toBeNull();
  expect(act(mismatch, { op: 'buy', track: 'power', count: 1 })).toBeNull();
});
