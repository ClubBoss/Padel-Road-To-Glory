import { describe, expect, it } from 'vitest';
import { stageSetup } from '../livePractice/careerSetup';
import { MemoryClaims, webLocksOrNone, type LockProvider } from './claims';
import { playLiveSet } from './driver';
import { KEYS, QUARANTINE_MAX, clearCheckpoint, quarantine, readQuarantine, resumeRecorder, saveCheckpoint, type KV } from './isolation';
import { LiveMatchRecorder } from './record';
import { PracticePoint } from '../livePractice/simulation';
import { recoverUnfinished, settleLiveMatch, REWARDS_ENABLED } from './settle';
import { createArchiveCareer } from '../v10g/sportFirst';
import { deserializeDelta, serializeDelta } from '../w19/deltaStorage';
import { sportingSetupFromCareer } from '../livePractice/sportingSetup';

const setup = stageSetup('intermediate').setup;
const a = playLiveSet(setup, 'field-relative', 'wander', 0);
const b = playLiveSet(setup, 'field-relative', 'wander', 12345);
const noLock: LockProvider = { kind: 'none', run: (_n, fn) => fn() };
/** A lock that interleaves callers (yields) to stress ordering; correctness must not depend on it. */
const yieldLock: LockProvider = { kind: 'none', run: async (_n, fn) => { await Promise.resolve(); return fn(); } };
const recorder = () => { const applied: string[] = []; return { applied, apply: async (r: { matchId: string }) => { await Promise.resolve(); if (!applied.includes(r.matchId)) applied.push(r.matchId); } }; };

describe('settlement exactly-once', () => {
  it('rewards stay disabled in this branch', () => { expect(REWARDS_ENABLED).toBe(false); });
  it('two distinct playthroughs of one slot have different match ids', () => {
    expect(a.slot).toBe(b.slot);
    expect(a.matchId).not.toBe(b.matchId);
  });

  for (const [name, lock] of [['no lock', noLock], ['interleaving lock', yieldLock]] as const) {
    it(`same match settled concurrently ${20} times applies once (${name})`, async () => {
      const backend = new MemoryClaims(); const { applied, apply } = recorder();
      const results = await Promise.all(Array.from({ length: 20 }, () => settleLiveMatch(a, { backend, apply, lock })));
      expect(results.filter(r => r.status === 'applied')).toHaveLength(1);
      expect(results.filter(r => r.status === 'duplicate')).toHaveLength(19);
      expect(applied).toEqual([a.matchId]);
    });
    it(`two DISTINCT matches prepared from the same slot: exactly one wins (${name})`, async () => {
      const backend = new MemoryClaims(); const { applied, apply } = recorder();
      const [x, y] = await Promise.all([settleLiveMatch(a, { backend, apply, lock }), settleLiveMatch(b, { backend, apply, lock })]);
      expect([x.status, y.status].sort()).toEqual(['applied', 'conflict']);
      expect(applied).toHaveLength(1);
      const loser = x.status === 'conflict' ? x : y;
      expect(loser.status === 'conflict' && loser.winnerMatchId).toBe(applied[0]);
    });
  }

  it('re-settling after success is a no-op, and a rejected record never claims the slot', async () => {
    const backend = new MemoryClaims(); const { applied, apply } = recorder();
    expect((await settleLiveMatch(a, { backend, apply })).status).toBe('applied');
    expect(await settleLiveMatch(a, { backend, apply })).toMatchObject({ status: 'duplicate', applied: true });
    const bad = { ...b, engine: 'causal_v4' } as never;
    expect(await settleLiveMatch(bad, { backend: new MemoryClaims(), apply })).toMatchObject({ status: 'rejected', reason: 'engine_mismatch' });
    expect(applied).toHaveLength(1);
  });

  it('a crash between claim and apply is recovered by exactly one of several recoverers', async () => {
    const backend = new MemoryClaims(); const { applied, apply } = recorder();
    await expect(settleLiveMatch(a, { backend, apply: () => { throw new Error('crash'); } })).rejects.toThrow('crash');
    expect((await backend.get(a.slot))?.state).toBe('claimed');
    // The duplicate path never applies: only recovery does.
    expect(await settleLiveMatch(a, { backend, apply })).toMatchObject({ status: 'duplicate', applied: false });
    expect(applied).toEqual([]);
    const load = async () => a;
    const done = await Promise.all([1, 2, 3, 4].map(n => recoverUnfinished({ backend, apply, owner: 'tab' + n, load, now: () => 1000 })));
    expect(done.flat()).toEqual([a.matchId]);
    expect(applied).toEqual([a.matchId]);
    expect((await backend.get(a.slot))?.state).toBe('applied');
  });

  it('a stale recovery lease can be retaken, a live one cannot', async () => {
    const backend = new MemoryClaims();
    await backend.claim('s', 'm', 'd', 0);
    expect(await backend.takeRecovery('s', 'x', 100, 50)).toBeTruthy();
    expect(await backend.takeRecovery('s', 'y', 120, 50)).toBeUndefined();
    expect(await backend.takeRecovery('s', 'y', 200, 50)).toBeTruthy();
  });

  it('works when Web Locks is unavailable', async () => {
    expect(webLocksOrNone(undefined).kind).toBe('none');
    expect(webLocksOrNone({}).kind).toBe('none');
    expect(webLocksOrNone({ locks: { request: async (_n, cb) => cb() } }).kind).toBe('web-locks');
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
    for (let i = 0; i < 3; i += 1) { const n = rec.next(); const p = new PracticePoint('serve', n.seed, n.styles, n.builds, 'near', n.spec); for (let t = 0; t < 6000 && !p.result; t += 1) p.step(null); rec.complete(p); }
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
    const full = playLiveSet(setup);
    const first = new LiveMatchRecorder(setup);
    const play = (rec: LiveMatchRecorder, upTo = Infinity) => {
      let k = 0;
      while (!rec.finished && k < upTo) {
        const n = rec.next(); const p = new PracticePoint('serve', n.seed, n.styles, n.builds, 'near', n.spec);
        // Same wander policy as playLiveSet (salt 0)
        let s = (n.seed ^ 0) >>> 0; let move: { x: number; z: number } | null = null;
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
