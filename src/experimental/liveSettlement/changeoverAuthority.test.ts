import { expect, it } from 'vitest';
import { incExtension } from '../incrementalV02/extension';
import { CONVERGENCE_SCALE } from '../livePractice/sportingSetup';
import { CandidateCareer } from './candidateCareer';
import { MemoryAuthority } from './authority';
import { preparedLiveSetup } from './deltaAdapter';
import { LiveMatchRecorder, setupDigestOf, verifyLiveRecord } from './record';
import { decodeCandidate, encodeCandidate, settledChangeoverRematch } from './candidateSave';
import { restoreCheckpoint } from './isolation';

it('fences one checkpoint-only choice at a genuine finished game, resumes it, and settles exactly once', async () => {
  const authority = new MemoryAuthority();
  const extension = incExtension('phase2-200',2);
  const make = (allow=true) => new CandidateCareer(authority,true,true,extension,false,false,{liveChangeover:allow});
  const game = make();
  const now = 1796800400000;
  const first = await game.open(now);
  expect(await game.write(first,{type:'prepare',args:[false,'balanced']})).toBe('applied');
  const prep = await game.open(now);
  const setup = preparedLiveSetup(prep.save.delta,prep.save.rpg)!;
  const recorder = new LiveMatchRecorder(setup,CONVERGENCE_SCALE);
  const next = (rec:LiveMatchRecorder) => {
    const point=rec.newPoint();
    while (!point.result && point.tick < 12000) point.step(null);
    rec.complete(point);
    return rec.checkpoint();
  };
  const early = next(recorder);
  expect(await game.write(prep,{type:'checkpoint',checkpoint:early})).toBe('applied');
  const firstPoint = await game.open(now);
  expect(await game.write(firstPoint,{type:'checkpoint',checkpoint:{...early,changeover:{version:1,afterAttempt:early.attempts.length,plan:'net_pressure'}}})).toBe('rejected');
  while (!recorder.changeoverAvailable && !recorder.finished) next(recorder);
  const prefix = recorder.checkpoint();
  expect(recorder.chooseChangeover('net_pressure')).toBe(true);
  const choice = recorder.checkpoint();
  // A valid-looking choice cannot arrive in the same transaction that adds its boundary attempts.
  expect(await game.write(firstPoint,{type:'checkpoint',checkpoint:choice})).toBe('rejected');
  expect(await game.write(firstPoint,{type:'checkpoint',checkpoint:prefix})).toBe('applied');
  const durable = await game.open(now);
  expect(await make(false).write(durable,{type:'checkpoint',checkpoint:choice})).toBe('rejected');
  const raced = await Promise.all([make(),make()].map(g=>g.write(durable,{type:'checkpoint',checkpoint:choice})));
  expect(raced.sort()).toEqual(['applied','stale']);
  const signed = await game.open(now);
  expect(signed.save.delta).toEqual(durable.save.delta);
  expect(signed.save.reservation).toBe(prep.save.reservation);
  expect(signed.save.interrupted?.checkpoint).toEqual(choice);
  await expect(make(false).open(now)).rejects.toThrow('disposable career could not be verified');
  expect(await make(false).reset(signed.row.rev,now)).toBe('rejected');
  expect(decodeCandidate(encodeCandidate({...signed.save, interrupted: {checkpoint:{
    ...choice, changeover:{...choice.changeover!,version:99 as 1},
  }}}))).toBeNull();
  expect(decodeCandidate(encodeCandidate({...signed.save, interrupted: {checkpoint:{
    ...choice, setupDigest:setupDigestOf(setup,'pair-relative'),
  }}}))).toBeNull();
  expect(await game.write(signed,{type:'checkpoint',checkpoint:choice})).toBe('rejected');
  const resumed=restoreCheckpoint(signed.save.interrupted!.checkpoint,setup,CONVERGENCE_SCALE)!;
  expect(resumed.next()).toEqual(recorder.next());
  const added = next(resumed);
  const {changeover,...without} = added;
  expect(await game.write(signed,{type:'checkpoint',checkpoint:without})).toBe('rejected');
  expect(await game.write(signed,{type:'checkpoint',checkpoint:{...added,changeover:{...changeover!,plan:'patient_defense'}}})).toBe('rejected');
  while (!resumed.finished) next(resumed);
  const finished = resumed.build(), complete = resumed.checkpoint();
  expect(verifyLiveRecord(finished).ok).toBe(true);
  expect((await game.settle(finished,prep.save.reservation!)).status).not.toBe('applied');
  expect(await authority.claim(finished.slot)).toBeUndefined();
  expect(decodeCandidate(encodeCandidate({...signed.save,interrupted:{
    checkpoint:prefix,finished:{...finished,changeover:undefined},
  }}))).toBeNull();
  expect(await game.write(signed,{type:'checkpoint',checkpoint:complete,finished})).toBe('applied');
  expect((await game.settle(finished,prep.save.reservation!)).status).toBe('applied');
  expect((await game.settle(finished,prep.save.reservation!)).status).toBe('duplicate');
  const final = await make().open(now);
  expect(final.save.delta.matchSeq).toBe(1);
  await expect(make(false).open(now)).rejects.toThrow('disposable career could not be verified');
  expect(final.save.rpg?.earnedSets).toEqual([finished.matchId]);
  expect(final.save.result?.source === 'live' && final.save.result.record.changeover).toEqual(changeover);
  expect((await authority.claim(finished.slot))?.state).toBe('applied');
  expect(settledChangeoverRematch(final.save)).toEqual({from:'balanced', to:'net_pressure'});
  expect(settledChangeoverRematch({...final.save, rpg: {...final.save.rpg!,earnedSets:[]}})).toBeUndefined();
  expect(settledChangeoverRematch({...final.save, identity:'unrelated'})).toBeUndefined();
  expect(settledChangeoverRematch({...final.save, result: {...final.save.result!}})).toBeUndefined();
});
