import { describe, expect, it } from 'vitest';
import { computeChecksum } from '../../adapters/storage/saveStorage';
import { incExtension } from '../incrementalV02/extension';
import { clubhouseLiveHeroMasteryEnabled, HERO_MASTERY_FIELD } from '../livePractice/heroMasteryV1';
import { CONVERGENCE_SCALE } from '../livePractice/sportingSetup';
import { RACKET_D23_HERO_SOFT_ANGLE_V1 } from '../livePractice/simulation';
import { MemoryAuthority } from './authority';
import { CandidateCareer } from './candidateCareer';
import { CANDIDATE_SLOT, decodeCandidate, encodeCandidate } from './candidateSave';
import { preparedLiveSetup } from './deltaAdapter';
import { playLiveSet } from './driver';
import { checkpointScale } from './finishCareer';
import { restoreCheckpoint } from './isolation';
import { HERO_MASTERY_KERNEL_V1, LiveMatchRecorder, verifyLiveRecord } from './record';

const now = 1796800400000;
const extension = incExtension('phase2-200', 2);
const setupOf = (snapshot: Awaited<ReturnType<CandidateCareer['open']>>) =>
  preparedLiveSetup(snapshot.save.delta, snapshot.save.rpg)!;

async function trainAndEquip(game: CandidateCareer) {
  for (let i = 0; i < 2; i += 1) {
    expect(await game.write(await game.open(now), { type: 'prepare', args: [false, 'balanced'] })).toBe('applied');
    const prep = await game.open(now);
    expect(prep.save.delta.draft?.heroMasteryV1).toBeUndefined();
    const prior = playLiveSet(setupOf(prep), CONVERGENCE_SCALE, 'idle');
    expect(await game.settle(prior, prep.save.reservation!)).toMatchObject({status:'applied'});
  }
  for (const action of [{ type:'allocate', axis:'control' }, {type:'learn-angle'}, {type:'toggle-angle'}] as const)
    expect(await game.write(await game.open(now), action)).toBe('applied');
}

const scoped = (store: MemoryAuthority, enabled = true) =>
  new CandidateCareer(store, true, true, extension, true, false, { heroMasteryV1: enabled });
const unpack = (raw: string) => JSON.parse(JSON.parse(raw).payload);
const sealed = (data: unknown) => {
  const payload = JSON.stringify(data);
  return JSON.stringify({payload,checksum:computeChecksum(payload)});
};

describe('D23 Soft Angle phase-one ordinary Live authority', () => {
  it('opts in only on one exact local playtest flag', () => {
    const valid = new URLSearchParams('heroMastery1=1');
    expect(clubhouseLiveHeroMasteryEnabled('/playtest', '127.0.0.1', valid)).toBe(true);
    for (const [path,host,query] of [
      ['/convergence/cup', '127.0.0.1', 'heroMastery1=1'],
      ['/playtest', '1.2.3.4', 'heroMastery1=1'],
      ['/playtest', 'localhost', 'heroMastery1=1&heroMastery1=1'],
      ['/playtest', 'localhost', 'heroMastery1=0'],
      ['/playtest', '127.0.0.1', ''],
    ]) expect(clubhouseLiveHeroMasteryEnabled(path!,host!,new URLSearchParams(query))).toBe(false);
  });
  it('freezes authority from a real earned and loaded skill, preserves Quick and resumes/replays the originally admitted set', async () => {
    const store = new MemoryAuthority();
    const game = scoped(store);
    await trainAndEquip(game);
    const ready = await game.open(now);
    await expect(game.write(ready, { type:'prepare', args:[false,'balanced'], courtSideV1:'right' })).resolves.toBe('applied');
    const admitted = await game.open(now);
    const setup = setupOf(admitted);
    expect(admitted.save.delta.draft?.heroMasteryV1).toBe(1);
    expect(setup.heroMasteryV1).toBe(1);
    expect(setup.courtSideV1).toBe('right');
    expect(setup.progression?.angle).toBe(true);
    expect(await game.write(admitted,{type:'canonical'})).toBe('rejected');
    expect(()=>new LiveMatchRecorder(setup)).toThrow('Unsupported hero mastery preparation');
    expect(()=>new LiveMatchRecorder({...setup,champion:true},CONVERGENCE_SCALE)).toThrow('Unsupported hero mastery preparation');
    expect(()=>new LiveMatchRecorder({...setup,rivalName:'Unknown rival'},CONVERGENCE_SCALE)).toThrow('Unsupported hero mastery preparation');
    expect(()=>new LiveMatchRecorder({...setup,bo3Leg:{version:'bo3-rpg-v2',ordinal:0,first:'near'}},CONVERGENCE_SCALE)).toThrow('Unsupported hero mastery preparation');

    const recorder = new LiveMatchRecorder(setup,CONVERGENCE_SCALE);
    const playPoint = () => {
      const point = recorder.newPoint();
      expect(point.racketVersion).toBe(RACKET_D23_HERO_SOFT_ANGLE_V1);
      while (!point.result && recorder.withinBudget(point)) point.step(null);
      recorder.complete(point);
    };
    playPoint();
    expect(await game.write(admitted,{type:'checkpoint',checkpoint:recorder.checkpoint()})).toBe('applied');
    const resumed = await scoped(store,false).open(now);
    expect(encodeCandidate(resumed.save)).toBe(resumed.row.payload);
    const {checkpoint} = resumed.save.interrupted!;
    expect(checkpointScale(setupOf(resumed),checkpoint)).toBe(CONVERGENCE_SCALE);
    expect(restoreCheckpoint(checkpoint,setupOf(resumed),CONVERGENCE_SCALE)?.checkpoint()).toEqual(recorder.checkpoint());
    const {heroMasteryV1: _heroMasteryV1, ...legacySetup} = setup;
    const wrongLegacy = playLiveSet(legacySetup,CONVERGENCE_SCALE,'idle');
    expect(await game.settle(wrongLegacy, admitted.save.reservation!)).toMatchObject({status:'orphaned'});
    expect(await store.claim(setup.seed)).toBeUndefined();
    expect(await game.write(resumed,{type:'checkpoint',checkpoint:{slot:checkpoint.slot,setupDigest:checkpoint.setupDigest,attempts:checkpoint.attempts}})).toBe('rejected');
    while (!recorder.finished) playPoint();
    const record = recorder.build();
    expect(record.kernelVersion).toBe(HERO_MASTERY_KERNEL_V1);
    expect(verifyLiveRecord({...record,kernelVersion:'live-kernel-convergence-side-v1'})).toMatchObject({ok:false,reason:'kernel_mismatch'});
    expect(verifyLiveRecord(record)).toMatchObject({ok:true});
    expect(await game.settle(record, admitted.save.reservation!)).toMatchObject({status:'orphaned'});
    expect(await game.write(resumed,{type:'checkpoint',checkpoint:recorder.checkpoint(),finished:record})).toBe('applied');
    expect(await game.settle(record, admitted.save.reservation!)).toMatchObject({status:'applied'});
    const settled = await scoped(store,false).open(now);
    expect(settled.save.result?.source).toBe('live');
    expect(await game.settle(record, admitted.save.reservation!)).toMatchObject({status:'duplicate',applied:true});
    expect((await game.open(now)).save.delta.matchSeq).toBe(3);
  });

  it('preserves unknown or malformed reserved policy instead of rerolling consumed history', async () => {
    const store = new MemoryAuthority();
    const game = scoped(store);
    await trainAndEquip(game);
    expect(await game.write(await game.open(now),{type:'prepare',args:[false,'balanced']})).toBe('applied');
    const prep = await game.open(now);
    const rec = new LiveMatchRecorder(setupOf(prep),CONVERGENCE_SCALE);
    const first = rec.newPoint();
    while (!first.result && rec.withinBudget(first)) first.step(null);
    rec.complete(first);
    expect(await game.write(prep,{type:'checkpoint',checkpoint:rec.checkpoint()})).toBe('applied');
    const saved = await game.open(now);
    const payload = unpack(saved.row.payload);
    const delta = unpack(payload.delta);
    delta.draft[HERO_MASTERY_FIELD] = 2;
    payload.delta = sealed(delta);
    const raw = sealed(payload);
    expect(decodeCandidate(raw)).toBeNull();
    expect(await store.commit(CANDIDATE_SLOT,saved.row.rev,raw)).toMatchObject({ok:true});
    const corrupt = (await store.read(CANDIDATE_SLOT))!;
    expect(await game.recoverCorrupt(now)).toBe('rejected');
    expect(await game.reset(corrupt.rev,now)).toBe('rejected');
    expect(await store.read(CANDIDATE_SLOT)).toEqual(corrupt);
  });
});
