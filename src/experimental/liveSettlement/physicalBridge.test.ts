import { describe, expect, it } from 'vitest';
import { PHYSICAL_COORDINATION_SCALE, setupBuilds } from '../livePractice/sportingSetup';
import { MemoryAuthority } from './authority';
import { CandidateCareer } from './candidateCareer';
import { decodeCandidate, encodeCandidate } from './candidateSave';
import { preparedLiveSetup } from './deltaAdapter';
import { playLiveSet } from './driver';
import { restoreCheckpoint } from './isolation';
import { PHYSICAL_COORDINATION_KERNEL, PHYSICAL_EXECUTION, verifyLiveRecord, CURRENT_KERNEL_VERSION } from './record';

const NOW = 1796800400000;
async function prepare(career: CandidateCareer) {
  expect(await career.write(await career.open(NOW), { type: 'prepare', args: [false, 'balanced'] })).toBe('applied');
  const snapshot = await career.open();
  return { snapshot, setup: preparedLiveSetup(snapshot.save.delta)!, reservation: snapshot.save.reservation! };
}

describe('Wave IV.B physical coordination execution in the disposable career', () => {

  it('plays a complete Auto set and an Assisted set, both verify by replay with the correct kernel and execution identity', async () => {
    const career = new CandidateCareer(new MemoryAuthority());
    const { setup } = await prepare(career);
    const physical = setupBuilds(setup, PHYSICAL_COORDINATION_SCALE);
    expect(physical.alex).not.toEqual(setupBuilds(setup).alex);
    for (const style of ['idle', 'assist'] as const) {
      const record = playLiveSet(setup, PHYSICAL_COORDINATION_SCALE, style);
      expect(record).toMatchObject({ kernelVersion: PHYSICAL_COORDINATION_KERNEL, scale: PHYSICAL_COORDINATION_SCALE });
      const verified = verifyLiveRecord(record);
      expect(verified.ok).toBe(true);
      if (style === 'assist') expect(record.attempts.some(a => a.inputs.some(i => i.racket?.held))).toBe(true);
    }
  });

  it('settles through the existing reward system exactly once, survives reload and continues the career', async () => {
    const authority = new MemoryAuthority();
    const career = new CandidateCareer(authority);
    const first = await prepare(career);
    const record = playLiveSet(first.setup, PHYSICAL_COORDINATION_SCALE, 'assist');
    const results = await Promise.all([career.settle(record, first.reservation), career.settle(record, first.reservation), career.settle(record, first.reservation)]);
    expect(results.map(r => r.status).sort()).toEqual(['applied', 'duplicate', 'duplicate']);
    const reloaded = await new CandidateCareer(authority).open();
    expect(reloaded.row.rev).toBe(first.snapshot.row.rev + 1);
    expect(reloaded.save.delta.matchSeq).toBe(1);
    expect(reloaded.save.result).toMatchObject({ source: 'live', receipt: { kernelVersion: PHYSICAL_COORDINATION_KERNEL, execution: PHYSICAL_EXECUTION, matchId: record.matchId, seq: 1 } });
    expect(decodeCandidate(encodeCandidate(reloaded.save))).toEqual(reloaded.save);
    // Replaying the identical claim after reload never grants twice.
    expect((await career.settle(record, first.reservation)).status).toBe('duplicate');
    expect((await new CandidateCareer(authority).open()).row.rev).toBe(reloaded.row.rev);
    // Training / equipment and the next match continue from the earned state.
    expect(await career.write(reloaded, { type: 'train', axis: 'control' })).toBe('applied');
    const second = await prepare(career);
    expect(second.setup.seq).toBe(2);
    const next = playLiveSet(second.setup, PHYSICAL_COORDINATION_SCALE, 'idle');
    expect((await career.settle(next, second.reservation)).status).toBe('applied');
    expect((await career.open()).save.delta.matchSeq).toBe(2);
  });

  it('rejects tampered, relabelled and stale physical claims', async () => {
    const authority = new MemoryAuthority();
    const career = new CandidateCareer(authority);
    const { setup, reservation } = await prepare(career);
    const record = playLiveSet(setup, PHYSICAL_COORDINATION_SCALE, 'assist');
    const flipped = { ...record, outcome: { ...record.outcome, winner: record.outcome.winner === 'near' ? 'far' as const : 'near' as const } };
    expect(verifyLiveRecord(flipped).ok).toBe(false);
    // Relabel as the legacy kernel: replay would use another engine, so it must not verify.
    expect(verifyLiveRecord({ ...record, kernelVersion: CURRENT_KERNEL_VERSION })).toMatchObject({ ok: false, reason: 'kernel_mismatch' });
    // Racket inputs smuggled into a legacy-scale record are refused.
    const legacy = playLiveSet(setup, undefined, 'idle');
    expect(verifyLiveRecord({ ...legacy, attempts: legacy.attempts.map(a => ({ ...a, inputs: [{ tick: 1, move: null, racket: { held: true } }, ...a.inputs] })) }).ok).toBe(false);
    // Tampered inputs (drop the held contact input of the first attempt that has one) must change replay outcome or fail identity.
    const edited = { ...record, attempts: record.attempts.map(a => ({ ...a, inputs: a.inputs.filter(i => !i.racket) })) };
    expect((await career.settle(edited, reservation)).status).toBe('rejected');
    // Stale reservation never applies.
    expect((await career.settle(record, reservation + 5)).status).not.toBe('applied');
    expect((await career.open()).save.delta.matchSeq).toBe(0);
    expect((await career.settle(record, reservation)).status).toBe('applied');
  });

  it('resumes a physical checkpoint with racket inputs and refuses it under the legacy scale', async () => {
    const career = new CandidateCareer(new MemoryAuthority());
    const { setup } = await prepare(career);
    const record = playLiveSet(setup, PHYSICAL_COORDINATION_SCALE, 'assist');
    const cp = { slot: record.slot, setupDigest: record.setupDigest, attempts: record.attempts.slice(0, 2) };
    const resumed = restoreCheckpoint(cp, setup, PHYSICAL_COORDINATION_SCALE);
    expect(resumed?.attempts).toHaveLength(2);
    expect(restoreCheckpoint(cp, setup)).toBeNull();
  });

  it('keeps historical legacy records valid under their original contract', async () => {
    const career = new CandidateCareer(new MemoryAuthority());
    const { setup, reservation } = await prepare(career);
    const legacy = playLiveSet(setup, undefined, 'idle');
    expect(legacy.kernelVersion).toBe(CURRENT_KERNEL_VERSION);
    expect(verifyLiveRecord(legacy).ok).toBe(true);
    expect((await career.settle(legacy, reservation)).status).toBe('applied');
    expect((await career.open()).save.result).not.toHaveProperty('receipt.execution');
  });
});
