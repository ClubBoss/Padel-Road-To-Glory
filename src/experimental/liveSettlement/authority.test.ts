import { describe, expect, it } from 'vitest';
import { MemoryAuthority, mutateCareer, syncMirror, type CareerAuthority } from './authority';
import { careerIdentityOf, type CareerSave } from './career';
import { playLiveSet } from './driver';
import { settleLiveAtomic } from './settle';
import { stageSetup } from '../livePractice/careerSetup';

const setup = stageSetup('intermediate').setup;
const a = playLiveSet(setup, undefined, 'wander', 0);
const b = playLiveSet(setup, undefined, 'wander', 999);
const id = careerIdentityOf(setup.seed);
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
    const inc = () => mutateCareer(au, id, p => { const s = JSON.parse(p); return JSON.stringify({ ...s, counter: s.counter + 1 }); }, kv, 'save', 100);
    const res = await Promise.all(Array.from({ length: 30 }, inc));
    expect(res.every(r => r.ok)).toBe(true);
    expect((await state(au)).counter).toBe(30);
    expect(JSON.parse(kv.getItem('save')!).counter).toBe(30);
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

  it('the slot consumed through the authority by Auto makes live superseded; a reset career is orphaned', async () => {
    const au = await setupAuth();
    await mutateCareer(au, id, p => { const s = JSON.parse(p); return JSON.stringify({ ...s, matchSeq: setup.seq, ledger: [{ source: 'auto', matchId: 'auto:1', seq: setup.seq }] }); });
    expect(await settleLiveAtomic(a, au)).toMatchObject({ status: 'superseded' });
    expect((await state(au)).ledger).toHaveLength(1);
    const reset = new MemoryAuthority();
    await reset.adopt(id, JSON.stringify({ ...fresh(), identity: 'other' }));
    expect(await settleLiveAtomic(a, reset)).toMatchObject({ status: 'superseded' });
    expect(await settleLiveAtomic(b, new MemoryAuthority())).toMatchObject({ status: 'orphaned' });
  });

  it('a stale non-adopting writer clobbering the localStorage copy is repaired from the authority: the live result is NOT lost', async () => {
    const au = await setupAuth(); const kv = new Kv();
    const stale = JSON.stringify({ ...fresh(), revision: 7, matchSeq: setup.seq, ledger: [{ source: 'auto', matchId: 'auto:1', seq: setup.seq }] });
    await settleLiveAtomic(a, au, { kv, key: 'save' });
    kv.setItem('save', stale);                                   // rogue overwrite of the copy
    expect(await syncMirror(au, id, kv, 'save')).toBe('repaired');
    expect(JSON.parse(kv.getItem('save')!).ledger[0].source).toBe('live');
    expect(await syncMirror(au, id, kv, 'save')).toBe('same');
  });

  it('crash between commit and mirror, and a full localStorage, are repaired later; the authority is never damaged', async () => {
    const au = await setupAuth(); const kv = new Kv();
    kv.fail = true;
    expect(await settleLiveAtomic(a, au, { kv, key: 'save' })).toMatchObject({ status: 'applied' });
    expect(await syncMirror(au, id, kv, 'save')).toBe('write_failed');
    expect((await state(au)).ledger).toHaveLength(1);
    kv.fail = false;
    expect(await syncMirror(au, id, kv, 'save')).toBe('repaired');
    expect(await syncMirror(new MemoryAuthority(), id, kv, 'save')).toBe('unavailable');
  });
});
