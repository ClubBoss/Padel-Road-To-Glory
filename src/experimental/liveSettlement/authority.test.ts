import { describe, expect, it } from 'vitest';
import { IdbAuthority, MemoryAuthority, authorityMirrorKey, mutateCareer, syncMirror, type CareerAuthority } from './authority';
import { careerIdentityOf, type CareerSave } from './career';
import { playLiveSet } from './driver';
import { settleLiveAtomic } from './settle';
import { stageSetup } from '../livePractice/careerSetup';

const setup = stageSetup('intermediate').setup;
const a = playLiveSet(setup, undefined, 'wander', 0);
const b = playLiveSet(setup, undefined, 'wander', 999);
const id = careerIdentityOf(setup.seed);
const mirrorKey = authorityMirrorKey(id);
const fresh = (counter = 0): CareerSave & { counter: number } => ({ identity: id, revision: 0, matchSeq: setup.seq - 1, ledger: [], counter });
class Kv { m = new Map<string, string>(); getItem(k: string) { return this.m.get(k) ?? null; } setItem(k: string, v: string) { if (this.fail) throw new Error('quota'); this.m.set(k, v); } fail = false; }
const setupAuth = async (extra?: Partial<CareerSave>) => { const au = new MemoryAuthority(); await au.adopt(id, JSON.stringify({ ...fresh(), ...extra })); return au; };
const state = async (au: CareerAuthority) => JSON.parse((await au.read(id))!.payload) as CareerSave & { counter: number };

describe('shared career-write authority', () => {
  it('a stale writer fails closed and never overwrites newer progress', async () => {
    const au = await setupAuth();
    const row = (await au.read(id))!;
    expect((await au.commit(id, row.rev, JSON.stringify({ ...fresh(), counter: 1 }))).ok).toBe(true);
    const stale = await au.commit(id, row.rev, JSON.stringify({ ...fresh(), counter: 99 }));
    expect(stale).toMatchObject({ ok: false, reason: 'stale', currentRev: row.rev + 1 });
    expect((await state(au)).counter).toBe(1);
  });

  it('concurrent writers lose no committed mutation: 30 increments from interleaved callers all land', async () => {
    const au = await setupAuth();
    const kv = new Kv();
    const inc = () => mutateCareer(au, id, p => { const s = JSON.parse(p); return JSON.stringify({ ...s, counter: s.counter + 1 }); }, kv, 100);
    const res = await Promise.all(Array.from({ length: 30 }, inc));
    expect(res.every(r => r.ok)).toBe(true);
    expect((await state(au)).counter).toBe(30);
    expect(JSON.parse(kv.getItem(mirrorKey)!).counter).toBe(30);
  });

  it('live settlement is one transaction: claim, guard, career write and claim state land together', async () => {
    const au = await setupAuth();
    expect(await settleLiveAtomic(a, au)).toMatchObject({ status: 'applied' });
    const s = await state(au);
    expect(s.matchSeq).toBe(setup.seq);
    expect(s.ledger).toEqual([{ source: 'live', matchId: a.matchId, seq: setup.seq }]);
    expect((await au.claim(a.slot))?.state).toBe('applied');
    expect(await settleLiveAtomic(a, au)).toMatchObject({ status: 'duplicate', applied: true });
    expect((await state(au)).ledger).toHaveLength(1);
  });

  it('same match twice and two distinct matches from one slot, concurrently: exactly one settlement', async () => {
    let au = await setupAuth();
    const dup = await Promise.all(Array.from({ length: 10 }, () => settleLiveAtomic(a, au)));
    expect(dup.filter(r => r.status === 'applied')).toHaveLength(1);
    expect((await state(au)).ledger).toHaveLength(1);
    au = await setupAuth();
    const two = await Promise.all([settleLiveAtomic(a, au), settleLiveAtomic(b, au)]);
    expect(two.map(r => r.status).sort()).toEqual(['applied', 'conflict']);
    expect((await state(au)).ledger).toHaveLength(1);
  });

  it('the slot consumed through the authority by Auto makes live superseded; missing authority remains pending', async () => {
    const au = await setupAuth();
    await mutateCareer(au, id, p => { const s = JSON.parse(p); return JSON.stringify({ ...s, matchSeq: setup.seq, ledger: [{ source: 'auto', matchId: 'auto:1', seq: setup.seq }] }); });
    expect(await settleLiveAtomic(a, au)).toMatchObject({ status: 'superseded' });
    expect((await state(au)).ledger).toHaveLength(1);
    const reset = new MemoryAuthority();
    await reset.adopt(id, JSON.stringify({ ...fresh(), identity: 'other' }));
    expect(await settleLiveAtomic(a, reset)).toMatchObject({ status: 'superseded' });
    expect(await settleLiveAtomic(b, new MemoryAuthority())).toMatchObject({ status: 'pending', reason: 'authority_missing' });
  });

  it('a stale non-adopting writer clobbering the localStorage copy is repaired from the authority: the live result is NOT lost', async () => {
    const au = await setupAuth(); const kv = new Kv();
    const stale = JSON.stringify({ ...fresh(), revision: 7, matchSeq: setup.seq, ledger: [{ source: 'auto', matchId: 'auto:1', seq: setup.seq }] });
    await settleLiveAtomic(a, au, { kv });
    kv.setItem(mirrorKey, stale);                                   // rogue overwrite of the copy
    expect(await syncMirror(au, id, kv)).toBe('repaired');
    expect(JSON.parse(kv.getItem(mirrorKey)!).ledger[0].source).toBe('live');
    expect(await syncMirror(au, id, kv)).toBe('same');
  });

  it('crash between commit and mirror, and a full localStorage, are repaired later; the authority is never damaged', async () => {
    const au = await setupAuth(); const kv = new Kv();
    kv.fail = true;
    expect(await settleLiveAtomic(a, au, { kv })).toMatchObject({ status: 'applied' });
    expect(await syncMirror(au, id, kv)).toBe('write_failed');
    expect((await state(au)).ledger).toHaveLength(1);
    kv.fail = false;
    expect(await syncMirror(au, id, kv)).toBe('repaired');
    expect(await syncMirror(new MemoryAuthority(), id, kv)).toBe('unavailable');
  });

  it('a stale retry re-applies the SEMANTIC mutation to fresh state; it never writes an old snapshot', async () => {
    const au = await setupAuth();
    const seen: number[] = [];
    // Another writer commits between this writer's read and its commit, once.
    let interfered = false;
    const racing: CareerAuthority = { ...au, read: (c: string) => au.read(c), adopt: au.adopt.bind(au), settle: au.settle.bind(au), claim: au.claim.bind(au), restore: au.restore.bind(au),
      commit: async (c, rev, payload) => {
        if (!interfered) { interfered = true; const cur = (await au.read(c))!; await au.commit(c, cur.rev, JSON.stringify({ ...JSON.parse(cur.payload), counter: 10 })); }
        return au.commit(c, rev, payload);
      } };
    const res = await mutateCareer(racing, id, p => { const s = JSON.parse(p); seen.push(s.counter); return JSON.stringify({ ...s, counter: s.counter + 1 }); }, undefined, 5);
    expect(res).toMatchObject({ ok: true, retries: 1 });
    expect(seen).toEqual([0, 10]);                       // the second attempt saw the fresh state
    expect((await state(au)).counter).toBe(11);          // 10 from the other writer plus this writer's +1: nothing overwritten
  });

  it('retires the old generation and fences stale writers during a reset', async () => {
    const au = await setupAuth();
    const kv = new Kv();
    const old = (await au.read(id))!;
    await syncMirror(au, id, kv);
    expect(await au.resetCareer(id, old.rev - 1, 'next-generation', '{}')).toBe('stale');
    expect(await au.resetCareer(id, old.rev, id, '{}')).toBe('generation_conflict');
    const next = JSON.stringify({ ...fresh(), identity: 'next-generation' });
    expect(await au.resetCareer(id, old.rev, 'next-generation', next)).toBe('reset');
    expect(await au.commit(id, old.rev, old.payload)).toMatchObject({ reason: 'missing' });
    await expect(au.adopt(id, old.payload)).rejects.toThrow('unavailable');
    expect(await settleLiveAtomic(a, au, { kv })).toMatchObject({ status: 'orphaned' });
    expect(await syncMirror(au, id, kv)).toBe('unavailable');
    expect(await syncMirror(au, 'next-generation', kv)).toBe('repaired');
    expect(kv.getItem(authorityMirrorKey('next-generation'))).toBe(next);
  });

  it('keeps missing-authority settlement recoverable and preserves a conflicting mirror', async () => {
    const au = new MemoryAuthority();
    const kv = new Kv();
    kv.setItem(mirrorKey, JSON.stringify({ ...fresh(), identity: 'another-generation' }));
    expect(await settleLiveAtomic(a, au, { kv })).toMatchObject({ status: 'pending', reason: 'authority_missing' });
    expect(await au.claim(a.slot)).toBeUndefined();
    expect(await syncMirror(au, id, kv)).toBe('unavailable');
    await au.adopt(id, JSON.stringify(fresh()));
    expect(await syncMirror(au, id, kv)).toBe('identity_conflict');
    expect(await settleLiveAtomic(a, au, { kv })).toMatchObject({ status: 'applied' });
    expect(JSON.parse(kv.getItem(mirrorKey)!).identity).toBe('another-generation');
    expect((await state(au)).matchSeq).toBe(setup.seq);
  });

  it('returns typed synchronization and mutation failures', async () => {
    const au = await setupAuth();
    const unavailable = Object.assign(au, { read: async () => { throw new DOMException('new schema', 'VersionError'); } });
    expect(await syncMirror(unavailable, id, new Kv())).toEqual({ error: 'version' });
    expect(await mutateCareer(unavailable, id, p => p)).toMatchObject({ reason: 'authority_error', error: 'version' });
    const valid = await setupAuth();
    expect(await mutateCareer(valid, id, () => { throw new Error('invalid save'); })).toMatchObject({ reason: 'mutation_error' });
  });

  it('reset, eviction and storage failure fail closed', async () => {
    // Reset: a new career has a new identity and its own row; an old tab keeps writing only its own old row, and old records cannot settle on the new one.
    const au = await setupAuth();
    await au.adopt('newcareer', JSON.stringify({ ...fresh(), identity: 'newcareer' }));
    expect(await settleLiveAtomic(a, au)).toMatchObject({ status: 'applied' });                 // old career's record settles only into the old row
    expect(JSON.parse((await au.read('newcareer'))!.payload).ledger).toHaveLength(0);
    // Eviction: authority row gone while a stale tab still has a revision.
    const evicted = new MemoryAuthority();
    expect(await evicted.commit(id, 3, '{}')).toMatchObject({ ok: false, reason: 'missing' });
    expect(await mutateCareer(evicted, id, p => p)).toMatchObject({ ok: false, reason: 'missing' });
    expect(await settleLiveAtomic(b, evicted)).toMatchObject({ status: 'pending', reason: 'authority_missing' });
    // Re-adoption from the mirror restores a row; a stale tab holding a high revision is rejected, not trusted.
    await evicted.adopt(id, JSON.stringify(fresh()));
    expect(await evicted.commit(id, 7, '{}')).toMatchObject({ ok: false, reason: 'stale', currentRev: 1 });
    // Storage failure while mirroring never damages the authority (covered above) and an apply that cannot reach IDB is pending, not applied.
    const broken = { ...new MemoryAuthority(), settle: async () => { throw new Error('idb'); } } as unknown as CareerAuthority;
    expect(await settleLiveAtomic(a, broken)).toMatchObject({ status: 'pending', reason: 'error' });
  });
});

it('aborts queued transaction writes when the synchronous transaction body throws', async () => {
  const queued: string[] = [];
  let aborted = false;
  const tx = {
    objectStore: () => ({ put: (key: string) => queued.push(key) }),
    abort: () => { aborted = true; queued.length = 0; },
  };
  const factory = {
    open: () => {
      const request: { result: object; onsuccess?: () => void } = { result: { transaction: () => tx } };
      queueMicrotask(() => request.onsuccess?.());
      return request;
    },
  } as unknown as IDBFactory;
  const au = new IdbAuthority('isolated-fake-transaction', factory);
  const txn = (au as unknown as {
    txn: (stores: ['career'], body: (stores: { career: { put: (key: string) => void } }) => void) => Promise<unknown>;
  }).txn.bind(au);
  await expect(txn(['career'], s => {
    s.career.put('queued-write');
    throw new Error('synchronous failure');
  })).rejects.toThrow('synchronous failure');
  expect(aborted).toBe(true);
  expect(queued).toEqual([]);
});
