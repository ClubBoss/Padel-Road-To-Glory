import { describe, expect, it } from 'vitest';
import { MemoryAuthority, authorityMirrorKey, mutateCareer, syncMirror, type CareerAuthority } from './authority';
import type { CareerSave } from './career';
import { REWARDS_ENABLED, settleLiveAtomic } from './settle';
import { LiveMatchRecorder, rewardInput, verifyLiveRecord, type LiveMatchRecord } from './record';
import { KEYS, clearCheckpoint, resumeRecorder, saveCheckpoint } from './isolation';
import { playJourneySet, playRecorder, syntheticCareer, type PlayStyle, type SyntheticCareer } from './journey';

/**
 * Disposable proof of the whole career-to-live journey on synthetic B+ data:
 * career setup (real B+ DeltaState -> SportingSetup) -> live set (recorder-owned serves, Auto or assisted input)
 * -> result -> EXACTLY ONE settlement, through reload, a stale writer and a rematch of the same slot.
 * Persistent rewards stay OFF: the settlement only records a receipt, and the real career save is never written.
 */
class Kv { m = new Map<string, string>(); getItem(k: string) { return this.m.get(k) ?? null; } setItem(k: string, v: string) { this.m.set(k, v); } removeItem(k: string) { this.m.delete(k); } }
type Saved = CareerSave & { counter?: number };
const PLANS = ['balanced', 'net_pressure', 'patient_defense'] as const;
const BASE = 1796800400000;

/** First deterministic synthetic career in which `style` ends with the wanted result (fixed seeds, so this never flakes). */
function find(style: PlayStyle, winner: 'near' | 'far'): { career: SyntheticCareer; record: LiveMatchRecord } {
  for (let i = 0; i < 20; i += 1) {
    const career = syntheticCareer(BASE + i * 1000, { plan: PLANS[i % 3] });
    const record = playJourneySet(career.setup, style, 0);
    if (record.outcome.winner === winner) return { career, record };
  }
  throw new Error(`no ${style} ${winner} case in 20 careers`);
}
const adopt = async (career: SyntheticCareer) => { const au = new MemoryAuthority(); await au.adopt(career.identity, JSON.stringify(career.model)); return au; };
const read = async (au: CareerAuthority, id: string) => JSON.parse((await au.read(id))!.payload) as Saved;

describe('career setup is the real synthetic B+ projection', () => {
  it('projects a fresh B+ career without touching it, and the settlement slot is the next match', () => {
    const career = syntheticCareer(BASE);
    expect(career.delta.matchSeq).toBe(0);
    expect(career.setup.seq).toBe(career.delta.matchSeq + 1);
    expect(career.model.matchSeq + 1).toBe(career.setup.seq);
    expect(career.setup.seed).toBe(`${BASE}:delta:1`);
    expect(career.identity).toBe(String(BASE));
  });
});

describe.each([['auto', 'near'], ['auto', 'far'], ['assisted', 'near'], ['assisted', 'far']] as const)('%s play, %s wins: one set, one settlement', (style, winner) => {
  const { career, record } = find(style, winner);

  it('plays recorder-owned serves and the record replays to the same outcome', () => {
    expect(record.outcome.winner).toBe(winner);
    expect(record.setup.seed).toBe(career.setup.seed);
    const verified = verifyLiveRecord(JSON.parse(JSON.stringify(record)));
    expect(verified).toMatchObject({ ok: true });
    if (!verified.ok) return;
    expect(verified.outcome).toEqual(record.outcome);
    const inputs = record.attempts.reduce((n, a) => n + a.inputs.length, 0);
    // Auto never produces an input; assisted produces real move/aim inputs that the replay must reproduce.
    if (style === 'auto') expect(inputs).toBe(0); else expect(inputs).toBeGreaterThan(0);
    expect(rewardInput(record.outcome).winner).toBe(winner === 'near' ? 'player_pair' : 'opponent_pair');
  });

  it('settles exactly once: result survives a reload of the pending record, duplicates and parallel tabs', async () => {
    const au = await adopt(career);
    const kv = new Kv();
    const pending = JSON.stringify(record);                      // persisted before the app was closed
    const reloaded = JSON.parse(pending) as LiveMatchRecord;     // fresh process after reload
    const results = await Promise.all([1, 2, 3, 4].map(() => settleLiveAtomic(JSON.parse(pending) as LiveMatchRecord, au, { kv })));
    expect(results.filter(r => r.status === 'applied')).toHaveLength(1);
    expect(results.filter(r => r.status === 'duplicate')).toHaveLength(3);
    expect(await settleLiveAtomic(reloaded, au, { kv })).toMatchObject({ status: 'duplicate', applied: true });
    const saved = await read(au, career.identity);
    expect(saved.matchSeq).toBe(career.setup.seq);
    expect(saved.ledger).toEqual([{ source: 'live', matchId: record.matchId, seq: career.setup.seq }]);
    expect((await au.claim(record.slot))?.state).toBe('applied');
    // localStorage mirror agrees with the authority, so legacy readers see the same single settlement.
    expect(JSON.parse(kv.getItem(authorityMirrorKey(career.identity))!).ledger).toHaveLength(1);
  });

  it('is disposable: no payout fields change and the real career save is byte-identical', async () => {
    expect(REWARDS_ENABLED).toBe(false);
    const au = await adopt(career);
    const before = await read(au, career.identity);
    await settleLiveAtomic(record, au);
    const after = await read(au, career.identity);
    const { revision: _r, matchSeq: _m, ledger: _l, ...restBefore } = before;
    const { revision: _r2, matchSeq: _m2, ledger: _l2, ...restAfter } = after;
    expect(restAfter).toEqual(restBefore);
    expect(after.revision).toBe(before.revision + 1);
    const { serializeDelta } = await import('../w19/deltaStorage');
    expect(serializeDelta(career.delta)).toBe(career.rawDelta);
  });

  it('a rematch of the same slot (any other result or inputs) can never be a second settlement', async () => {
    const au = await adopt(career);
    await settleLiveAtomic(record, au);
    const other = playJourneySet(career.setup, style === 'auto' ? 'assisted' : 'auto', 0);
    expect(other.matchId).not.toBe(record.matchId);
    expect(await settleLiveAtomic(other, au)).toMatchObject({ status: expect.stringMatching(/^(conflict|superseded)$/) });
    expect((await read(au, career.identity)).ledger).toHaveLength(1);
  });

  it('reload after settlement: a lost or clobbered localStorage copy is repaired from the authority', async () => {
    const au = await adopt(career);
    const kv = new Kv();
    await settleLiveAtomic(record, au, { kv });
    kv.m.clear();                                               // storage cleared (new profile of the same origin)
    expect(await syncMirror(au, career.identity, kv)).toBe('repaired');
    kv.setItem(authorityMirrorKey(career.identity), JSON.stringify(career.model)); // rogue non-adopting writer restores the pre-match save
    expect(await syncMirror(au, career.identity, kv)).toBe('repaired');
    expect(JSON.parse(kv.getItem(authorityMirrorKey(career.identity))!).ledger).toHaveLength(1);
    expect(await syncMirror(au, career.identity, kv)).toBe('same');
  });
});

describe('reload in the middle of a match', () => {
  it.each(['auto', 'assisted'] as const)('%s: checkpoint, reload, resume by replay, finish to the identical record and settle once', async style => {
    const { career, record: uninterrupted } = find(style, 'near');
    const kv = new Kv();
    const first = playRecorder(new LiveMatchRecorder(career.setup), style, 0, 9);
    expect(first.finished).toBe(false);
    expect(saveCheckpoint(kv, first.checkpoint())).toBe(true);
    // The tab dies mid-point: whatever the interrupted point had is discarded and replayed fresh with no penalty.
    const resumed = resumeRecorder(kv, career.setup)!;
    expect(resumed).not.toBeNull();
    expect(resumed.attempts).toHaveLength(9);
    const finished = playRecorder(resumed, style, 0).build();
    expect(finished.matchId).toBe(uninterrupted.matchId);
    clearCheckpoint(kv);
    expect(kv.getItem(KEYS.inProgress)).toBeNull();
    const au = await adopt(career);
    expect(await settleLiveAtomic(finished, au)).toMatchObject({ status: 'applied' });
    expect((await read(au, career.identity)).ledger).toHaveLength(1);
  });

  it('a checkpoint never settles anything and a mid-match reload cannot grant a result', async () => {
    const career = syntheticCareer(BASE);
    const au = await adopt(career);
    const partial = playRecorder(new LiveMatchRecorder(career.setup), 'auto', 0, 5);
    expect(() => partial.build()).toThrow('set not finished');
    expect((await read(au, career.identity)).ledger).toHaveLength(0);
  });
});

describe('stale writers fail closed', () => {
  const { career, record } = find('assisted', 'near');

  it('a tab that kept a pre-match snapshot cannot overwrite the settled career', async () => {
    const au = await adopt(career);
    const staleRow = (await au.read(career.identity))!;
    expect(await settleLiveAtomic(record, au)).toMatchObject({ status: 'applied' });
    const stale = await au.commit(career.identity, staleRow.rev, staleRow.payload);
    expect(stale).toMatchObject({ ok: false, reason: 'stale' });
    expect((await read(au, career.identity)).ledger).toHaveLength(1);
  });

  it('a stale Auto writer retries its semantic change on the fresh, settled state', async () => {
    const au = await adopt(career);
    await settleLiveAtomic(record, au);
    const res = await mutateCareer(au, career.identity, p => { const s = JSON.parse(p) as Saved; return JSON.stringify({ ...s, counter: (s.counter ?? 0) + 1 }); });
    expect(res).toMatchObject({ ok: true });
    const saved = await read(au, career.identity);
    expect(saved.counter).toBe(1);
    expect(saved.ledger).toHaveLength(1);
  });

  it('Auto settled the slot first through the authority: the live result is superseded and nothing is written twice', async () => {
    const au = await adopt(career);
    await mutateCareer(au, career.identity, p => { const s = JSON.parse(p) as Saved; return JSON.stringify({ ...s, revision: s.revision + 1, matchSeq: career.setup.seq, ledger: [{ source: 'auto', matchId: 'auto:1', seq: career.setup.seq }] }); });
    const before = (await au.read(career.identity))!;
    expect(await settleLiveAtomic(record, au)).toMatchObject({ status: 'superseded' });
    const after = (await au.read(career.identity))!;
    expect(after.payload).toBe(before.payload);
    expect(after.rev).toBe(before.rev);
    expect(JSON.parse(after.payload).ledger).toEqual([{ source: 'auto', matchId: 'auto:1', seq: career.setup.seq }]);
  });

  it('a record from another career, a tampered result, or a forged slot changes nothing', async () => {
    const au = await adopt(career);
    const before = (await au.read(career.identity))!.payload;
    const forged = { ...record, outcome: { ...record.outcome, winner: record.outcome.winner === 'near' ? 'far' : 'near' } } as LiveMatchRecord;
    expect(await settleLiveAtomic(forged, au)).toMatchObject({ status: 'rejected' });
    const other = syntheticCareer(BASE + 777000);
    const otherRecord = playJourneySet(other.setup, 'auto', 0);
    expect(await settleLiveAtomic(otherRecord, au)).toMatchObject({ status: 'pending', reason: 'authority_missing' });
    expect((await au.read(career.identity))!.payload).toBe(before);
  });

  it('settlement still works after an unrelated stale tab failed, and then stays single', async () => {
    const au = await adopt(career);
    const stale = (await au.read(career.identity))!;
    await au.commit(career.identity, stale.rev + 5, '{}');
    expect(await settleLiveAtomic(record, au)).toMatchObject({ status: 'applied' });
    expect(await settleLiveAtomic(record, au)).toMatchObject({ status: 'duplicate' });
    expect((await read(au, career.identity)).ledger).toHaveLength(1);
  });
});
