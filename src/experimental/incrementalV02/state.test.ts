import { describe, expect, it } from 'vitest';
import { creditCash } from '../../core/economy/ledger';
import { freshRpg } from '../../lib/legacies/progression';
import { startHomeProgram } from '../v10c/development';
import { createArchiveCareer } from '../v10g/sportFirst';
import { advanceDelta, type DeltaState } from '../w19/deltaEngine';
import { decodeCandidate, encodeCandidate, wrapCandidate } from '../liveSettlement/candidateSave';
import { bulkQuote, globalOrdinal, PHASE2, price, tierCap, TRACKS, yieldAt } from './economy';
import { isIncOp, type IncSave } from './extension';
import { act, addAxisEffort, afterAdvance, freshInc, moveQuote, reconcile, trackYield, validInc, type IncState } from './state';

const now = 1796800400000;
const rich = (d: DeltaState, cents: number): DeltaState =>
  ({ ...d, athlete: { ...d.athlete, economy: creditCash(d.athlete.economy, cents, 'test:' + cents).ledger } });
const base = (cash = 0): IncSave => {
  const delta = rich(createArchiveCareer(now, 'sport-stable'), cash);
  return reconcile({ ...wrapCandidate(delta), rpg: freshRpg() });
};
const cash = (s: IncSave) => s.delta.athlete.economy.cashCents;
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

  it('a finished Home drill earns the trainer bonus exactly once through the 10 + 5L rule', () => {
    let s = base(1_000_000);
    s = act(s, { op: 'buy', track: 'power', count: 9 })!;
    expect(trackYield(s.inc!, 'power')).toBe(2850);
    const started = { ...s, delta: startHomeProgram(s.delta, 'power') };
    const effort0 = started.delta.development!.effort.power;
    const advanced = { ...started, delta: advanceDelta(started.delta, now + 60_000) };
    const boosted = reconcile(afterAdvance(started, advanced));
    expect(boosted.inc!.bonusEffort.power).toBe(22);
    expect(boosted.inc!.last).toEqual({ kind: 'drill', track: 'power', base: 12, bonus: 22 });
    // Same 10 + 5L rule as development.ts: 12 base + 22 bonus effort from the starting level.
    const expected = addAxisEffort({ ...started.delta, development: { ...started.delta.development!, home: null } }, 'power', 12 + 22);
    expect(boosted.delta.athlete.axes.power).toBe(expected.athlete.axes.power);
    expect(boosted.delta.development!.effort.power).toBe(expected.development!.effort.power);
    expect(boosted.delta.athlete.axes.power).toBeGreaterThan(advanced.delta.athlete.axes.power - 1);
    expect(effort0).toBeGreaterThanOrEqual(0);
    expect(reconcile(afterAdvance(boosted, boosted))).toEqual(reconcile(boosted));
  });

  it('a finished Endurance session earns the Endurance trainer bonus under its own one-time id', () => {
    let s = base(1_000_000);
    s = act(s, { op: 'buy', track: 'endurance', count: 9 })!;
    const id = s.identity + ':earth:7';
    const before: IncSave = { ...s, earth: { remaining: 60000, id } };
    const after: IncSave = { ...s, earth: undefined, rpg: { ...s.rpg!, effort: { ...s.rpg!.effort, endurance: 15 }, claimedTraining: [id] } };
    const done = afterAdvance(before, after);
    expect(done.rpg!.effort.endurance).toBe(15 + Math.floor(15 * 1850 / 1000));
    expect(done.rpg!.claimedTraining).toEqual([id, id + ':v02']);
    expect(afterAdvance(before, done).rpg!.effort.endurance).toBe(done.rpg!.effort.endurance);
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

  it('save/reload keeps the block; a corrupt block recovers to a fresh one without touching cash', () => {
    const s = act(base(50_000), { op: 'buy', track: 'agility', count: 3 })!;
    const again = decodeCandidate(encodeCandidate(s)) as IncSave;
    expect(strip(again)).toEqual(strip(s));
    const broken = reconcile({ ...s, inc: { ...s.inc!, fans: -1 } as IncState });
    expect(broken.inc!.recovered).toBe(1);
    expect(broken.inc!.local.agility).toBe(0);
    expect(cash(broken)).toBe(cash(s));
    expect(reconcile({ ...s, inc: 'garbage' as unknown as IncState }).inc!.recovered).toBe(1);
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
