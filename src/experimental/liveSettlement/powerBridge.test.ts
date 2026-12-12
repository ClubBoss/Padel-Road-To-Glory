import { expect, it } from 'vitest';
import { PHYSICAL_COORDINATION_SCALE, PHYSICAL_POWER_V1_SCALE, PHYSICAL_POWER_V2_SCALE, PHYSICAL_PROGRESSION_SCALE, setupBuilds } from '../livePractice/sportingSetup';
import { RACKET_POWER_V1 } from '../livePractice/simulation';
import { MemoryAuthority } from './authority';
import { CandidateCareer } from './candidateCareer';
import { preparedLiveSetup } from './deltaAdapter';
import { playLiveSet } from './driver';
import { restoreCheckpoint } from './isolation';
import { PHYSICAL_COORDINATION_KERNEL, PHYSICAL_POWER_V1_KERNEL, PHYSICAL_POWER_V2_KERNEL, verifyLiveRecord } from './record';

it('binds each Power execution to its existing projection and replay identity', async () => {
  const career = new CandidateCareer(new MemoryAuthority());
  expect(await career.write(await career.open(1796800400000), { type: 'prepare', args: [false, 'balanced'] })).toBe('applied');
  const reserved = await career.open();
  const setup = preparedLiveSetup(reserved.save.delta)!;
  expect(setupBuilds(setup, PHYSICAL_POWER_V1_SCALE)).toEqual(setupBuilds(setup, PHYSICAL_COORDINATION_SCALE));
  expect(setupBuilds(setup, PHYSICAL_POWER_V2_SCALE)).toEqual(setupBuilds(setup, PHYSICAL_PROGRESSION_SCALE));
  const auto = playLiveSet(setup, PHYSICAL_POWER_V1_SCALE, 'idle');
  const record = playLiveSet(setup, PHYSICAL_POWER_V2_SCALE, 'assist');
  expect(auto.kernelVersion).toBe(PHYSICAL_POWER_V1_KERNEL);
  expect(record.kernelVersion).toBe(PHYSICAL_POWER_V2_KERNEL);
  expect(verifyLiveRecord(auto).ok).toBe(true);
  expect(verifyLiveRecord(record).ok).toBe(true);
  expect(verifyLiveRecord({ ...record, kernelVersion: PHYSICAL_COORDINATION_KERNEL })).toMatchObject({ ok: false, reason: 'kernel_mismatch' });
  expect(verifyLiveRecord({ ...auto, kernelVersion: PHYSICAL_POWER_V2_KERNEL })).toMatchObject({ ok: false, reason: 'kernel_mismatch' });

  const checkpoint = { slot: record.slot, setupDigest: record.setupDigest, attempts: record.attempts.slice(0, 2) };
  expect(await career.write(reserved, { type: 'checkpoint', checkpoint })).toBe('applied');
  expect((await career.open()).save.interrupted?.checkpoint).toEqual(checkpoint);
  expect(restoreCheckpoint(checkpoint, setup, PHYSICAL_POWER_V2_SCALE)?.newPoint().racketVersion).toBe(RACKET_POWER_V1);
  expect(restoreCheckpoint(checkpoint, setup, PHYSICAL_PROGRESSION_SCALE)).toBeNull();
  expect(restoreCheckpoint(checkpoint, setup, PHYSICAL_POWER_V1_SCALE)).toBeNull();

  const altered = { ...record, outcome: { ...record.outcome, scoredPoints: record.outcome.scoredPoints + 1 } };
  expect((await career.settle(altered, reserved.save.reservation!)).status).toBe('rejected');
  expect((await career.settle(record, reserved.save.reservation! + 1)).status).not.toBe('applied');
  const results = await Promise.all([career.settle(record, reserved.save.reservation!), career.settle(record, reserved.save.reservation!)]);
  expect(results.map(r => r.status).sort()).toEqual(['applied', 'duplicate']);
  const reloaded = await career.open();
  expect(reloaded.save.delta.matchSeq).toBe(1);
  expect(reloaded.save.result).toMatchObject({ source: 'live', receipt: { execution: RACKET_POWER_V1, kernelVersion: PHYSICAL_POWER_V2_KERNEL, seq: 1 } });
});
