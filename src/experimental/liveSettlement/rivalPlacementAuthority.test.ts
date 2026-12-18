import { describe, expect, it } from 'vitest';
import { computeChecksum } from '../../adapters/storage/saveStorage';
import { incExtension } from '../incrementalV02/extension';
import { clubhouseLiveRivalPlacementEnabled, type OpponentPolicyV1 } from '../livePractice/opponentPolicyV1';
import { CONVERGENCE_SCALE } from '../livePractice/sportingSetup';
import { RACKET_D23_RIVAL_PLACEMENT_V1 } from '../livePractice/simulation';
import { deserializeDelta } from '../w19/deltaStorage';
import { settleDeltaMatch } from '../w19/deltaEngine';
import { MemoryAuthority } from './authority';
import { CandidateCareer } from './candidateCareer';
import { CANDIDATE_SLOT, decodeCandidate, encodeCandidate } from './candidateSave';
import { preparedLiveSetup } from './deltaAdapter';
import { checkpointScale } from './finishCareer';
import { restoreCheckpoint } from './isolation';
import { D23_RIVAL_PLACEMENT_KERNEL_V1, LiveMatchRecorder, verifyLiveRecord } from './record';

const now = 1796800400000;
const policy: OpponentPolicyV1 = {version:1,far:['all_rounder','all_rounder']};
const swapped: OpponentPolicyV1 = {version:1,far:['control_player','net_attacker']};
const extension = incExtension('phase2-200', 2);
const gameOf = (store: MemoryAuthority, rivalPlacementV1 = true, heroMasteryV1 = false) =>
  new CandidateCareer(store,true,true,extension,true,false,{rivalPlacementV1,heroMasteryV1});
const unpack = (raw: string) => JSON.parse(JSON.parse(raw).payload);
const sealed = (data: unknown) => {
  const payload = JSON.stringify(data);
  return JSON.stringify({payload,checksum:computeChecksum(payload)});
};

async function prepared(game: CandidateCareer) {
  expect(await game.write(await game.open(now),{type:'prepare',args:[false,'balanced'],courtSideV1:'right'})).toBe('applied');
  return game.open(now);
}

describe('D23 positive rival-placement authority', () => {
  it('can only be independently enabled on local playtest', () => {
    const valid = new URLSearchParams('rivalPlacement1=1');
    expect(clubhouseLiveRivalPlacementEnabled('/playtest','127.0.0.1',valid)).toBe(true);
    for (const [path,host,search] of [
      ['/convergence/cup','localhost','rivalPlacement1=1'],
      ['/playtest','example.com','rivalPlacement1=1'],
      ['/playtest','localhost','rivalPlacement1=1&rivalPlacement1=1'],
      ['/playtest','localhost','rivalPlacement1=0'],
    ]) expect(clubhouseLiveRivalPlacementEnabled(path!,host!,new URLSearchParams(search))).toBe(false);
  });

  it('freezes the profile at the prepare CAS; only the exact kernel and prefix can settle/recover', async () => {
    const store = new MemoryAuthority();
    const game = gameOf(store);
    const snap = await prepared(game);
    const setup = preparedLiveSetup(snap.save.delta,snap.save.rpg)!;
    expect(setup.opponentPolicyV1).toEqual(policy);
    expect(snap.save.delta.draft?.opponentPolicyV1).toEqual(policy);
    expect(setup.heroMasteryV1).toBeUndefined();
    expect(setup.courtSideV1).toBe('right');
    expect(deserializeDelta(unpack(snap.row.payload).delta)).toBeNull();
    expect(await game.write(snap,{type:'canonical'})).toBe('rejected');
    expect(settleDeltaMatch(snap.save.delta,'balanced')).toBe(snap.save.delta);
    expect(() => new LiveMatchRecorder(setup)).toThrow('Unsupported opponent policy preparation');
    expect(() => new LiveMatchRecorder({...setup,champion:true},CONVERGENCE_SCALE)).toThrow();
    expect(() => new LiveMatchRecorder({...setup,bo3Leg:{version:'bo3-rpg-v2',ordinal:0,first:'near'}},CONVERGENCE_SCALE)).toThrow();

    const rec = new LiveMatchRecorder(setup,CONVERGENCE_SCALE);
    const next = () => {
      const point = rec.newPoint();
      expect(point.racketVersion).toBe(RACKET_D23_RIVAL_PLACEMENT_V1);
      while (!point.result && rec.withinBudget(point)) point.step(null);
      rec.complete(point);
    };
    next();
    const cp = rec.checkpoint();
    expect(cp.opponentPolicyV1).toEqual(policy);
    expect(await game.write(snap,{type:'checkpoint',checkpoint:cp})).toBe('applied');
    const flagOff = gameOf(store,false);
    const saved = await flagOff.open(now);
    expect(encodeCandidate(saved.save)).toBe(saved.row.payload);
    expect(checkpointScale(setup,cp)).toBe(CONVERGENCE_SCALE);
    expect(restoreCheckpoint(cp,setup,CONVERGENCE_SCALE)?.checkpoint()).toEqual(cp);
    const wrong = {...cp,opponentPolicyV1:swapped};
    expect(checkpointScale(setup,wrong)).toBeUndefined();
    expect(restoreCheckpoint(wrong,setup,CONVERGENCE_SCALE)).toBeNull();
    next();
    expect(await game.write(saved,{type:'checkpoint',checkpoint:{...rec.checkpoint(),opponentPolicyV1:swapped}})).toBe('rejected');
    const races = await Promise.all([
      game.write(saved,{type:'checkpoint',checkpoint:rec.checkpoint()}),
      game.write(saved,{type:'checkpoint',checkpoint:rec.checkpoint()}),
    ]);
    expect(races.sort()).toEqual(['applied','stale']);
    while (!rec.finished) next();
    const record = rec.build();
    expect(record.kernelVersion).toBe(D23_RIVAL_PLACEMENT_KERNEL_V1);
    expect(verifyLiveRecord(record)).toMatchObject({ok:true});
    expect(verifyLiveRecord({...record,kernelVersion:'live-kernel-convergence-side-v1'})).toMatchObject({ok:false,reason:'kernel_mismatch'});
    expect(await game.settle(record,snap.save.reservation!)).toMatchObject({status:'orphaned'});
    expect(await store.claim(setup.seed)).toBeUndefined();
    expect(await flagOff.write(await flagOff.open(now),{type:'checkpoint',checkpoint:rec.checkpoint(),finished:record})).toBe('applied');
    expect(await flagOff.settle(record,snap.save.reservation!)).toMatchObject({status:'applied'});
    expect(await flagOff.settle(record,snap.save.reservation!)).toMatchObject({status:'duplicate',applied:true});
    expect((await flagOff.open(now)).save.delta.matchSeq).toBe(1);
  });

  it('keeps pilot modes exclusive, leaving unmarked ordinary drafts byte compatible', async () => {
    for (const [rival,hero] of [[false,false],[true,true]]) {
      const snap = await prepared(gameOf(new MemoryAuthority(),rival,hero));
      expect(Object.hasOwn(snap.save.delta.draft!, 'opponentPolicyV1')).toBe(false);
      expect(encodeCandidate(decodeCandidate(snap.row.payload)!)).toBe(snap.row.payload);
    }
  });

  it('preserves a consumed attempt if frozen reservation and checkpoint policies disagree', async () => {
    const store = new MemoryAuthority();
    const game = gameOf(store);
    const snap = await prepared(game);
    const rec = new LiveMatchRecorder(preparedLiveSetup(snap.save.delta,snap.save.rpg)!,CONVERGENCE_SCALE);
    const first = rec.newPoint();
    while (!first.result && rec.withinBudget(first)) first.step(null);
    rec.complete(first);
    expect(await game.write(snap,{type:'checkpoint',checkpoint:rec.checkpoint()})).toBe('applied');
    const saved = await game.open(now);
    const raw = unpack(saved.row.payload);
    raw.interrupted.checkpoint.opponentPolicyV1 = swapped;
    const changed = sealed(raw);
    expect(decodeCandidate(changed)).toBeNull();
    expect(await store.commit(CANDIDATE_SLOT,saved.row.rev,changed)).toMatchObject({ok:true});
    const stored = (await store.read(CANDIDATE_SLOT))!;
    await expect(game.open(now)).rejects.toThrow('disposable career could not be verified');
    expect(await game.reset(stored.rev,now)).toBe('rejected');
    expect(await game.recoverCorrupt(now)).toBe('rejected');
    expect(await store.read(CANDIDATE_SLOT)).toEqual(stored);
  });
});
