import { expect, it } from 'vitest';
import { a633CareerEnabled } from '../livePractice/a633Career';
import { incExtension } from '../incrementalV02/extension';
import { CONVERGENCE_SCALE } from '../livePractice/sportingSetup';
import { fullStamina } from '../livePractice/unifiedStamina';
import { MemoryAuthority } from './authority';
import { CandidateCareer } from './candidateCareer';
import { decodeCandidate } from './candidateSave';
import { restoreCheckpoint } from './isolation';
import { preparedLiveSetup } from './deltaAdapter';
import { D23_A633_CAREER_KERNEL, D23_STAMINA_CAREER_KERNEL, LiveMatchRecorder, verifyLiveRecord } from './record';

it('requires the full distinct loopback profile with exactly one opt-in', () => {
  const q = new URLSearchParams('rpgLive1=1&rpgDepth1=1&staminaCareer1=1&careerMastery1=1&a633Career1=1');
  expect(a633CareerEnabled('/playtest','127.0.0.1',q)).toBe(true);
  expect(a633CareerEnabled('/convergence/cup','127.0.0.1',q)).toBe(false);
  expect(a633CareerEnabled('/playtest','localhost.example.invalid',q)).toBe(false);
  for (const value of ['a633Career1=1','careerMastery1=1','staminaCareer1=1','offline=1','proof=1','entry=career']) {
    expect(a633CareerEnabled('/playtest','localhost',new URLSearchParams(q + '&' + value))).toBe(false);
  }
});

it('binds valid ordinary reservations to isolated replay, resumes and settles exactly once', async () => {
  const storage = new MemoryAuthority(), profile = {
    integratedRpgV1:true, integratedDepthPilot:true, staminaCareer:true, crownMastery:true,
  };
  const make = (a633Career: boolean) => new CandidateCareer(storage,true,true,incExtension('phase2-200',2),true,false,{...profile,a633Career});
  const career = make(true);
  const start = await career.open(1797000023000);
  expect(await career.write(start,{type:'prepare',args:[false,'balanced']})).toBe('applied');
  const reserved = await career.open(1797000023000);
  expect(decodeCandidate(reserved.row.payload,true,true)).toBeNull();
  expect(await career.write(reserved,{type:'canonical'})).toBe('rejected');
  const setup = preparedLiveSetup(reserved.save.delta,reserved.save.rpg)!;
  expect(setup).toMatchObject({staminaCareerV1:1,a633CareerV1:1,champion:false});
  expect(() => new LiveMatchRecorder({...setup,champion:true},CONVERGENCE_SCALE)).toThrow();
  const firstRecorder = new LiveMatchRecorder(setup,CONVERGENCE_SCALE);
  const first = firstRecorder.newPoint();
  expect(first.unifiedStaminaV1).toEqual(fullStamina());
  while (!first.result && firstRecorder.withinBudget(first)) {
    const aimed = first.tick >= 145 && first.tick < 450;
    first.step(null, aimed ? { x: -.3, y: -.66 } : null, { held: aimed });
  }
  firstRecorder.complete(first);
  const persisted = firstRecorder.checkpoint();
  expect(await career.write(reserved, { type: 'checkpoint', checkpoint: persisted })).toBe('applied');
  const reopenedCareer = make(true);
  const reloaded = await reopenedCareer.open(1797000023000);
  expect(reloaded.save.reservation).toBe(reserved.save.reservation);
  const recorder = restoreCheckpoint(reloaded.save.interrupted!.checkpoint, setup, CONVERGENCE_SCALE)!;
  expect(recorder.checkpoint()).toEqual(persisted);
  expect(recorder.newPoint().unifiedStaminaV1).toEqual(firstRecorder.newPoint().unifiedStaminaV1);
  expect(recorder.newPoint().unifiedStaminaV1).not.toEqual(fullStamina());
  while (!recorder.finished) {
    const point = recorder.newPoint();
    while (!point.result && recorder.withinBudget(point)) point.step(null);
    recorder.complete(point);
  }
  const record = recorder.build();
  expect(record.kernelVersion).toBe(D23_A633_CAREER_KERNEL);
  expect(verifyLiveRecord(record)).toMatchObject({ok:true});
  expect(verifyLiveRecord({...record,kernelVersion:D23_STAMINA_CAREER_KERNEL})).toMatchObject({ok:false,reason:'kernel_mismatch'});
  const reservation = reserved.save.reservation!;
  expect(await reopenedCareer.settle(record, reservation)).toMatchObject({ status: 'orphaned' });
  expect(await reopenedCareer.write(reloaded, {
    type: 'checkpoint', checkpoint: recorder.checkpoint(), finished: record,
  })).toBe('applied');
  const claims = await Promise.all([reopenedCareer.settle(record, reservation), reopenedCareer.settle(record, reservation)]);
  expect(claims.map(x => x.status).sort()).toEqual(['applied', 'duplicate']);
  const paid = await reopenedCareer.open(1797000023000);
  expect(paid.save.delta.matchSeq).toBe(start.save.delta.matchSeq + 1);
  expect(paid.save.rpg?.earnedSets.filter(id => id === record.matchId)).toHaveLength(1);
  expect(decodeCandidate(paid.row.payload,true,true,true)).toEqual(paid.save);
  await expect(make(false).readExisting()).rejects.toThrow();
});
