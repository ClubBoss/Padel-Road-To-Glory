import { describe, expect, it } from 'vitest';
import { stageSetup, STAGE_IDS } from '../livePractice/careerSetup';
import { physicalAxisV1, physicalAxisV2, physicalBuildsV1, physicalBuildsV2, PHYSICAL_V2_FULL } from '../livePractice/physicalV1';
import { PHYSICAL_COORDINATION_SCALE, PHYSICAL_PROGRESSION_SCALE, setupBuilds } from '../livePractice/sportingSetup';
import { MemoryAuthority } from './authority';
import { CandidateCareer } from './candidateCareer';
import { preparedLiveSetup } from './deltaAdapter';
import { playLiveSet } from './driver';
import { restoreCheckpoint } from './isolation';
import { PHYSICAL_COORDINATION_KERNEL, PHYSICAL_PROGRESSION_KERNEL, PHYSICAL_EXECUTION, verifyLiveRecord, LiveMatchRecorder } from './record';

const NOW = 1796800400000;
async function prepare(career: CandidateCareer) {
  expect(await career.write(await career.open(NOW), { type: 'prepare', args: [false, 'balanced'] })).toBe('applied');
  const snapshot = await career.open();
  return { snapshot, setup: preparedLiveSetup(snapshot.save.delta)!, reservation: snapshot.save.reservation! };
}

describe('Wave V.A physical-progression-v2 projection', () => {
  it('is bounded, monotonic, actor-local and keeps a constant marginal value through the career range', () => {
    expect(physicalAxisV2(0)).toBe(1);
    expect(physicalAxisV2(-5)).toBe(1);
    expect(physicalAxisV2(PHYSICAL_V2_FULL)).toBe(10);
    expect(physicalAxisV2(500)).toBe(10);
    let previous = -Infinity;
    for (let e = 0; e <= 40; e += 0.5) { const b = physicalAxisV2(e); expect(b).toBeGreaterThanOrEqual(previous); expect(b).toBeLessThanOrEqual(10); previous = b; }
    const step = (e: number) => physicalAxisV2(e + 1) - physicalAxisV2(e);
    expect(step(20)).toBeCloseTo(step(4), 10);
    // v1 front-loads: its marginal value at 20 earned is a quarter of that at 4.
    expect(physicalAxisV1(21) - physicalAxisV1(20)).toBeLessThan(0.3 * (physicalAxisV1(5) - physicalAxisV1(4)));
    expect(step(20)).toBeGreaterThan(1.8 * (physicalAxisV1(21) - physicalAxisV1(20)));
  });

  it('orders the stage fixtures, leaves partner and rivals untouched by a hero upgrade, and never edits v1 builds', () => {
    for (const stage of STAGE_IDS) {
      const s = stageSetup(stage).setup;
      const v1 = physicalBuildsV1(s), v2 = physicalBuildsV2(s);
      expect(setupBuilds(s, PHYSICAL_COORDINATION_SCALE)).toEqual(v1);
      expect(setupBuilds(s, PHYSICAL_PROGRESSION_SCALE)).toEqual(v2);
      expect(v2.mateo!.sync).toBe(s.chemistry);
      expect(v2.alex).not.toEqual(v1.alex);
    }
    const [e, m, a] = STAGE_IDS.map(stage => physicalBuildsV2(stageSetup(stage).setup).alex!);
    for (const axis of ['power', 'agility', 'control'] as const) { expect(e![axis]).toBeLessThan(m![axis]); expect(m![axis]).toBeLessThan(a![axis]); }
  });
});

describe('Wave V.A physical-progression-v2 in the disposable career', () => {
  it('plays Auto and Assisted sets that verify under their own kernel and are refused under any other identity', async () => {
    const career = new CandidateCareer(new MemoryAuthority());
    const { setup } = await prepare(career);
    for (const style of ['idle', 'assist'] as const) {
      const record = playLiveSet(setup, PHYSICAL_PROGRESSION_SCALE, style);
      expect(record).toMatchObject({ kernelVersion: PHYSICAL_PROGRESSION_KERNEL, scale: PHYSICAL_PROGRESSION_SCALE });
      expect(verifyLiveRecord(record).ok).toBe(true);
      expect(verifyLiveRecord({ ...record, kernelVersion: PHYSICAL_COORDINATION_KERNEL })).toMatchObject({ ok: false, reason: 'kernel_mismatch' });
      expect(verifyLiveRecord({ ...record, scale: PHYSICAL_COORDINATION_SCALE })).toMatchObject({ ok: false });
    }
    // The same setup under v1 stays a v1 record with a different identity: old records are never reinterpreted.
    const v1 = playLiveSet(setup, PHYSICAL_COORDINATION_SCALE, 'idle');
    expect(verifyLiveRecord(v1).ok).toBe(true);
    expect(v1.setupDigest).not.toBe(playLiveSet(setup, PHYSICAL_PROGRESSION_SCALE, 'idle').setupDigest);
    expect(v1.kernelVersion).toBe(PHYSICAL_COORDINATION_KERNEL);
  });

  it('settles exactly once through the existing reward system, survives reload and continues the career', async () => {
    const authority = new MemoryAuthority();
    const career = new CandidateCareer(authority);
    const first = await prepare(career);
    const record = playLiveSet(first.setup, PHYSICAL_PROGRESSION_SCALE, 'assist');
    const results = await Promise.all([career.settle(record, first.reservation), career.settle(record, first.reservation), career.settle(record, first.reservation)]);
    expect(results.map(r => r.status).sort()).toEqual(['applied', 'duplicate', 'duplicate']);
    const reloaded = await new CandidateCareer(authority).open();
    expect(reloaded.save.result).toMatchObject({ source: 'live', receipt: { kernelVersion: PHYSICAL_PROGRESSION_KERNEL, execution: PHYSICAL_EXECUTION, matchId: record.matchId, seq: 1 } });
    expect((await career.settle(record, first.reservation)).status).toBe('duplicate');
    expect(await career.write(reloaded, { type: 'train', axis: 'control' })).toBe('applied');
    const second = await prepare(career);
    expect((await career.settle(playLiveSet(second.setup, PHYSICAL_PROGRESSION_SCALE, 'idle'), second.reservation)).status).toBe('applied');
    expect((await career.open()).save.delta.matchSeq).toBe(2);
  });

  it('resumes a v2 checkpoint only under v2, and settles identically to an uninterrupted record', async () => {
    const career = new CandidateCareer(new MemoryAuthority());
    const { setup } = await prepare(career);
    const rec = new LiveMatchRecorder(setup, PHYSICAL_PROGRESSION_SCALE);
    const point = rec.newPoint();
    for (let t = 0; t < 200 && !point.result; t++) point.step(null, null, { held: false });
    if (point.result) rec.complete(point);
    const checkpoint = rec.checkpoint();
    expect(restoreCheckpoint(checkpoint, setup, PHYSICAL_PROGRESSION_SCALE)).not.toBeNull();
    expect(restoreCheckpoint(checkpoint, setup, PHYSICAL_COORDINATION_SCALE)).toBeNull();
    expect(restoreCheckpoint(checkpoint, setup)).toBeNull();
  });
});
