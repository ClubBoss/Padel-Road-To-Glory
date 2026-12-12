import { describe, expect, it } from 'vitest';
import { stageSetup } from '../livePractice/careerSetup';
import { MemoryClaims, webLocksOrNone, type LockProvider } from './claims';
import { applyLiveOutcome, careerIdentityOf, legacyAutoSettle, type CareerSave, type CareerStore } from './career';
import { playLiveSet } from './driver';
import { KEYS, QUARANTINE_MAX, clearCheckpoint, quarantine, readQuarantine, resumeRecorder, saveCheckpoint, type KV } from './isolation';
import { LiveMatchRecorder, type LiveMatchRecord } from './record';
import { reconcile, settleLiveMatch, REWARDS_ENABLED, type SettleDeps } from './settle';
import { createArchiveCareer } from '../v10g/sportFirst';
import { deserializeDelta, serializeDelta } from '../w19/deltaStorage';
import { sportingSetupFromCareer } from '../livePractice/sportingSetup';

const setup = stageSetup('intermediate').setup;
const a = playLiveSet(setup, undefined, 'wander', 0);
const b = playLiveSet(setup, undefined, 'wander', 12345);
const noLock: LockProvider = { kind: 'none', run: (_n, fn) => fn() };
/** A lock that interleaves callers (yields) to stress ordering; correctness must not depend on it. */
const yieldLock: LockProvider = { kind: 'none', run: async (_n, fn) => { await Promise.resolve(); return fn(); } };

class MemCareer implements CareerStore {
  save: CareerSave | null;
  failWrites = false;
  /** Hook run between a write and its read-back, to model another process overwriting. */
  afterWrite?: () => void;
  constructor(identity = careerIdentityOf(setup.seed), matchSeq = setup.seq - 1) { this.save = { identity, revision: 0, matchSeq, ledger: [] }; }
  read() { return this.save ? JSON.parse(JSON.stringify(this.save)) as CareerSave : null; }
  write(next: CareerSave) { if (this.failWrites) throw new DOMException('full', 'QuotaExceededError'); this.save = JSON.parse(JSON.stringify(next)); this.afterWrite?.(); }
}
const deps = (backend: MemoryClaims, career: CareerStore, extra: Partial<SettleDeps> = {}): SettleDeps => ({ backend, apply: (r, o) => applyLiveOutcome(career, r, o), ...extra });
const count = (career: MemCareer, id?: string) => career.save!.ledger.filter(e => !id || e.matchId === id).length;

describe('settlement exactly-once', () => {
  it('rewards stay disabled in this branch', () => { expect(REWARDS_ENABLED).toBe(false); });
  it('two distinct playthroughs of one slot have different match ids', () => {
    expect(a.slot).toBe(b.slot);
    expect(a.matchId).not.toBe(b.matchId);
  });

  for (const [name, lock] of [['no lock', noLock], ['interleaving lock', yieldLock]] as const) {
    it(`same match settled concurrently 20 times writes the career once (${name})`, async () => {
      const backend = new MemoryClaims(); const career = new MemCareer();
      const results = await Promise.all(Array.from({ length: 20 }, () => settleLiveMatch(a, deps(backend, career, { lock }))));
      expect(results.filter(r => r.status === 'applied')).toHaveLength(1);
      expect(results.filter(r => r.status === 'duplicate')).toHaveLength(19);
      expect(career.save!.ledger).toEqual([{ source: 'live', matchId: a.matchId, seq: setup.seq }]);
      expect(career.save!.matchSeq).toBe(setup.seq);
    });
    it(`two DISTINCT matches prepared from the same slot: exactly one wins (${name})`, async () => {
      const backend = new MemoryClaims(); const career = new MemCareer();
      const [x, y] = await Promise.all([settleLiveMatch(a, deps(backend, career, { lock })), settleLiveMatch(b, deps(backend, career, { lock }))]);
      expect([x.status, y.status].sort()).toEqual(['applied', 'conflict']);
      expect(count(career)).toBe(1);
      const loser = x.status === 'conflict' ? x : y;
      expect(loser.status === 'conflict' && loser.winnerMatchId).toBe(career.save!.ledger[0]!.matchId);
    });
  }

  it('re-settling after success is a no-op, and a rejected record never claims the slot', async () => {
    const backend = new MemoryClaims(); const career = new MemCareer();
    expect((await settleLiveMatch(a, deps(backend, career))).status).toBe('applied');
    expect(await settleLiveMatch(a, deps(backend, career))).toMatchObject({ status: 'duplicate', applied: true });
    const bad = { ...b, engine: 'causal_v4' } as never;
    expect(await settleLiveMatch(bad, deps(new MemoryClaims(), career))).toMatchObject({ status: 'rejected', reason: 'engine_mismatch' });
    expect(count(career)).toBe(1);
  });

  it('works when Web Locks is unavailable', async () => {
    expect(webLocksOrNone(null).kind).toBe('none');
    expect(webLocksOrNone({}).kind).toBe('none');
    expect(webLocksOrNone({ locks: { request: async (_n, cb) => cb() } }).kind).toBe('web-locks');
  });
});

describe('real career application: crash recovery, leases, concurrent writers', () => {
  const load = (rec: LiveMatchRecord) => async () => rec;
  const rec = (backend: MemoryClaims, career: MemCareer, owner: string, now: number) => reconcile({ ...deps(backend, career), owner, career, load: load(a), now: () => now, leaseMs: 100 });

  it('crash BEFORE the career write: claimed, nothing applied; a fresh lease blocks recovery, a stale one allows exactly one', async () => {
    const backend = new MemoryClaims(); const career = new MemCareer();
    const crashed = await settleLiveMatch(a, { backend, apply: () => { throw new Error('crash'); }, now: () => 1000, owner: 'dead' });
    expect(crashed).toMatchObject({ status: 'pending', reason: 'error' });
    expect(count(career)).toBe(0);
    expect(await Promise.all([1, 2, 3].map(n => rec(backend, career, 'r' + n, 1050)))).toSatisfy((r: Awaited<ReturnType<typeof rec>>[]) => r.every(x => x.finished.length === 0));
    expect(count(career)).toBe(0);
    const out = await Promise.all([1, 2, 3, 4].map(n => rec(backend, career, 'r' + n, 2000)));
    expect(out.flatMap(x => x.finished)).toEqual([a.matchId]);
    expect(count(career)).toBe(1);
    expect((await backend.get(a.slot))?.state).toBe('applied');
  });

  it('crash AFTER the career write, before the claim is finished: recovery finds the receipt and writes nothing twice', async () => {
    const backend = new MemoryClaims(); const career = new MemCareer();
    await backend.claim(a.slot, a.matchId, a.outcomeDigest, 1000, 'dead');
    expect(applyLiveOutcome(career, a, a.outcome)).toBe('applied');
    expect((await backend.get(a.slot))?.state).toBe('claimed');
    const r = await rec(backend, career, 'r1', 2000);
    expect(r.finished).toEqual([a.matchId]);
    expect(count(career)).toBe(1);
    expect(career.save!.revision).toBe(1);
  });

  it('recovery competing with a slow active apply: the receipt check keeps the career write single', async () => {
    const backend = new MemoryClaims(); const career = new MemCareer();
    let release!: () => void; const gate = new Promise<void>(r => { release = r; });
    // The original claimer is alive but slow past its lease; a recoverer takes the stale lease and applies first.
    const slow = settleLiveMatch(a, { backend, now: () => 1000, owner: 'slow', apply: async (r, o) => { await gate; return applyLiveOutcome(career, r, o); } });
    await Promise.resolve();
    const fast = await rec(backend, career, 'fast', 5000);
    expect(fast.finished).toEqual([a.matchId]);
    release();
    const late = await slow;
    expect(['applied', 'pending']).toContain(late.status);
    expect(count(career)).toBe(1);
    expect(career.save!.matchSeq).toBe(setup.seq);
  });

  it('a slot consumed by the legacy Auto path first is SUPERSEDED, never double-settled', async () => {
    const backend = new MemoryClaims(); const career = new MemCareer();
    expect(legacyAutoSettle(career, setup.seq)).toBe(true);
    expect(await settleLiveMatch(a, deps(backend, career))).toMatchObject({ status: 'superseded' });
    expect(career.save!.ledger).toHaveLength(1);
    expect(career.save!.ledger[0]!.source).toBe('auto');
    expect((await backend.get(a.slot))?.state).toBe('superseded');
  });

  it('a lost update by a stale legacy writer is detected and re-applied or superseded by reconciliation', async () => {
    // Case 1: the stale writer only restores the old state (nothing consumed the slot): live is re-applied once.
    let backend = new MemoryClaims(); let career = new MemCareer();
    expect((await settleLiveMatch(a, deps(backend, career))).status).toBe('applied');
    career.save = { identity: career.save!.identity, revision: 9, matchSeq: setup.seq - 1, ledger: [] };
    let r = await rec(backend, career, 'r', 1);
    expect(r.finished).toEqual([a.matchId]);
    expect(count(career)).toBe(1);
    // Case 2: the stale writer settled the same slot through Auto: live ends superseded, exactly one settlement remains.
    backend = new MemoryClaims(); career = new MemCareer();
    await settleLiveMatch(a, deps(backend, career));
    career.save = { identity: career.save!.identity, revision: 9, matchSeq: setup.seq, ledger: [{ source: 'auto', matchId: 'auto:' + setup.seq, seq: setup.seq }] };
    r = await rec(backend, career, 'r', 1);
    expect(r.superseded).toEqual([a.matchId]);
    expect(career.save!.ledger).toHaveLength(1);
    expect((await backend.get(a.slot))?.state).toBe('superseded');
  });

  it('write-then-verify retries when a concurrent writer overwrites the write, then stops', () => {
    const career = new MemCareer();
    let overwrites = 1;
    const original = career.save!;
    career.afterWrite = () => { if (overwrites-- > 0) career.save = { ...original, revision: original.revision + 5 }; };
    expect(applyLiveOutcome(career, a, a.outcome)).toBe('applied');
    expect(count(career)).toBe(1);
    const stubborn = new MemCareer();
    const base = stubborn.save!;
    stubborn.afterWrite = () => { stubborn.save = { ...base }; };
    expect(applyLiveOutcome(stubborn, a, a.outcome)).toBe('retry');
  });

  it('save identity, reset and storage failure', async () => {
    // A reset career (new identity) never receives the old outcome; the claim ends orphaned.
    const backend = new MemoryClaims(); const reset = new MemCareer('1796800499999');
    expect(await settleLiveMatch(a, deps(backend, reset))).toMatchObject({ status: 'orphaned' });
    expect(count(reset)).toBe(0);
    expect((await backend.get(a.slot))?.state).toBe('orphaned');
    // No save at all.
    const empty = new MemCareer(); empty.save = null;
    expect(await settleLiveMatch(b, deps(new MemoryClaims(), empty))).toMatchObject({ status: 'orphaned' });
    // Storage failure: the claim stays recoverable and a later reconcile applies it once.
    const b2 = new MemoryClaims(); const full = new MemCareer(); full.failWrites = true;
    expect(await settleLiveMatch(a, deps(b2, full, { now: () => 10, owner: 'x' }))).toMatchObject({ status: 'pending' });
    expect(count(full)).toBe(0);
    full.failWrites = false;
    const r = await reconcile({ ...deps(b2, full), owner: 'r', career: full, load: async () => a, now: () => 99999, leaseMs: 100 });
    expect(r.finished).toEqual([a.matchId]);
    expect(count(full)).toBe(1);
    // Claim backend failure is reported, not thrown, and nothing is applied.
    const broken = { ...new MemoryClaims(), claim: async () => { throw new Error('idb'); } } as unknown as MemoryClaims;
    const c3 = new MemCareer();
    expect(await settleLiveMatch(a, deps(broken, c3))).toMatchObject({ status: 'pending', reason: 'error' });
    expect(count(c3)).toBe(0);
  });

  it('a later slot is not blocked: sequence advances exactly once per slot', async () => {
    const backend = new MemoryClaims(); const career = new MemCareer();
    await settleLiveMatch(a, deps(backend, career));
    const next = { ...setup, seq: setup.seq + 1, seed: careerIdentityOf(setup.seed) + ':delta:' + (setup.seq + 1) };
    const n = playLiveSet(next, undefined, 'wander', 5);
    expect(await settleLiveMatch(n, deps(backend, career))).toMatchObject({ status: 'applied' });
    expect(career.save!.matchSeq).toBe(setup.seq + 1);
    expect(career.save!.ledger).toHaveLength(2);
  });
});

class MemKV implements KV {
  data = new Map<string, string>(); failWrites = false;
  getItem(k: string) { return this.data.get(k) ?? null; }
  setItem(k: string, v: string) { if (this.failWrites) throw new DOMException('full', 'QuotaExceededError'); this.data.set(k, v); }
  removeItem(k: string) { this.data.delete(k); }
}

describe('interrupted-match isolation and quarantine', () => {
  it('never touches the career save and leaves the legacy loader working', () => {
    const career = createArchiveCareer(1796800400000, 'sport-stable');
    const kv = new MemKV();
    const careerKey = 'padel_road_to_glory_experiment_bplus_archive_v1_sport-stable';
    kv.setItem(careerKey, serializeDelta(career));
    const before = kv.getItem(careerKey)!;
    const live = sportingSetupFromCareer(career)!;
    const rec = new LiveMatchRecorder(live);
    for (let i = 0; i < 3; i += 1) { const p = rec.newPoint(); for (let t = 0; t < 6000 && !p.result; t += 1) p.step(null); rec.complete(p); }
    expect(saveCheckpoint(kv, rec.checkpoint())).toBe(true);
    kv.setItem(KEYS.inProgress, kv.getItem(KEYS.inProgress)! + 'garbage');  // corruption of the live key only
    expect(resumeRecorder(kv, live)).toBeNull();
    quarantine(kv, { at: 1, reason: 'test', record: 'x' });
    expect(kv.getItem(careerKey)).toBe(before);
    expect(deserializeDelta(kv.getItem(careerKey)!)).not.toBeNull();
    expect([...kv.data.keys()].filter(k => k !== careerKey).every(k => k.includes('live_settlement'))).toBe(true);
  });

  it('resumes a checkpoint by replay, restarts the interrupted point, and finishes to the same record as an uninterrupted run', () => {
    const kv = new MemKV();
    const full = playLiveSet(setup, undefined);
    const first = new LiveMatchRecorder(setup);
    const play = (rec: LiveMatchRecorder, upTo = Infinity) => {
      let k = 0;
      while (!rec.finished && k < upTo) {
        const p = rec.newPoint();
        // Same wander policy as playLiveSet (salt 0)
        let s = (p.seed ^ 0) >>> 0; let move: { x: number; z: number } | null = null;
        for (let t = 0; t < 6000 && !p.result; t += 1) { if (t % 18 === 0) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; const q = (s >>> 8) % 9; move = q === 8 ? null : { x: Math.cos(q * Math.PI / 4), z: Math.sin(q * Math.PI / 4) }; } p.step(move, null); }
        rec.complete(p); k += 1;
      }
    };
    play(first, 7);
    expect(saveCheckpoint(kv, first.checkpoint())).toBe(true);
    const resumed = resumeRecorder(kv, setup)!;
    expect(resumed).not.toBeNull();
    expect(resumed.attempts).toHaveLength(7);
    play(resumed);
    expect(resumed.build().matchId).toBe(full.matchId);
    clearCheckpoint(kv);
    expect(kv.getItem(KEYS.inProgress)).toBeNull();
  });

  it('discards a checkpoint for another setup, and survives full storage', () => {
    const kv = new MemKV();
    const rec = new LiveMatchRecorder(setup);
    expect(saveCheckpoint(kv, rec.checkpoint())).toBe(true);
    expect(resumeRecorder(kv, stageSetup('early').setup)).toBeNull();
    expect(kv.getItem(KEYS.inProgress)).toBeNull();
    kv.failWrites = true;
    expect(saveCheckpoint(kv, rec.checkpoint())).toBe(false);
    expect(quarantine(kv, { at: 1, reason: 'x', record: 'y' })).toBe(false);
  });

  it('keeps quarantine bounded and readable', () => {
    const kv = new MemKV();
    for (let i = 0; i < QUARANTINE_MAX + 4; i += 1) quarantine(kv, { at: i, reason: 'r' + i, record: a });
    const list = readQuarantine(kv);
    expect(list.length).toBeLessThanOrEqual(QUARANTINE_MAX);
    expect(list.at(-1)?.reason).toBe('r' + (QUARANTINE_MAX + 3));
    kv.setItem(KEYS.quarantine, '{not json');
    expect(readQuarantine(kv)).toEqual([]);
  });
});
