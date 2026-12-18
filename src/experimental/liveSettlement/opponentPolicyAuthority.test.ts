import { describe, expect, it } from 'vitest';
import { computeChecksum } from '../../adapters/storage/saveStorage';
import { CONVERGENCE_SCALE } from '../livePractice/sportingSetup';
import { stageSetup } from '../livePractice/careerSetup';
import { readOpponentPolicyV1 } from '../livePractice/opponentPolicyV1';
import { MemoryAuthority } from './authority';
import { CandidateCareer } from './candidateCareer';
import { CANDIDATE_SLOT, decodeCandidate, type CandidateSave, encodeCandidate } from './candidateSave';
import { preparedLiveSetup } from './deltaAdapter';
import { deserializeDelta } from '../w19/deltaStorage';
import { playLiveSet } from './driver';
import { checkpointScale } from './finishCareer';
import { KEYS, resumeRecorder, restoreCheckpoint, saveCheckpoint } from './isolation';
import { canonicalJson, digestOf } from './digest';
import { checkRecordShape, LiveMatchRecorder, setupDigestOf, verifyLiveRecord, type LiveMatchRecord, type RecorderCheckpoint } from './record';

const now = 1796800400000;
const pilot = { version: 1, far: ['net_attacker', 'control_player'] } as const;
const marker = 'opponentPolicyV1';
const sealed = (data: unknown) => {
  const payload = JSON.stringify(data);
  return JSON.stringify({ payload, checksum: computeChecksum(payload) });
};
const unpack = (raw: string) => JSON.parse(JSON.parse(raw).payload);
const ownRecord = playLiveSet(stageSetup('early').setup);
const reseal = (record: LiveMatchRecord): LiveMatchRecord => {
  const setupDigest = setupDigestOf(record.setup, record.scale);
  return { ...record, setupDigest, matchId: digestOf({ setupDigest, attempts: record.attempts, outcome: record.outcome }) };
};

async function ordinary() {
  const authority = new MemoryAuthority();
  const game = new CandidateCareer(authority, true, true);
  const first = await game.open(now);
  expect(await game.write(first, { type: 'prepare', args: [false, 'balanced'] })).toBe('applied');
  const prep = await game.open(now);
  const setup = preparedLiveSetup(prep.save.delta, prep.save.rpg)!;
  const recorder = new LiveMatchRecorder(setup, CONVERGENCE_SCALE);
  const next = () => {
    const point = recorder.newPoint();
    while (!point.result && point.tick < 12000) point.step(null);
    recorder.complete(point);
    return recorder.checkpoint();
  };
  return { authority, game, prep, setup, recorder, next };
}

describe('D23 dormant ordinary Live authority', () => {
  it('accepts only the exact versioned two-seat wire shape, with no runtime behavior', () => {
    const read = readOpponentPolicyV1(pilot);
    expect(read).toEqual(pilot);
    expect(read).not.toBe(pilot);
    expect(Object.isFrozen(read)).toBe(true);
    expect(Object.isFrozen(read?.far)).toBe(true);
    for (const bad of [undefined, null, { ...pilot, version: 2 }, { ...pilot, extra: true },
      { ...pilot, far: ['net_attacker'] }, { ...pilot, far: ['Net Attacker', 'control_player'] },
      { ...pilot, far: ['net_attacker', 'control_player', 'all_rounder'] }, { ...pilot, far: 'net_attacker' }])
      expect(readOpponentPolicyV1(bad)).toBeUndefined();
  });

  it('keeps the legacy save and replay byte identity and verifies the historical result', async () => {
    const { prep, setup } = await ordinary();
    expect(Object.hasOwn(setup, marker)).toBe(false);
    expect(verifyLiveRecord(ownRecord).ok).toBe(true);
    expect(digestOf(ownRecord)).toMatchInlineSnapshot(`"0ab0bdaa2e66c7"`);
    expect(setupDigestOf(setup, CONVERGENCE_SCALE)).toMatchInlineSnapshot(`"1e315e17c79f7c"`);
    expect(digestOf(prep.row.payload)).toMatchInlineSnapshot(`"041d78bcff7a59"`);
    const decoded = decodeCandidate(prep.row.payload)!;
    expect(encodeCandidate(decoded)).toBe(prep.row.payload);
  });

  it('does not mint or replay a marked record under the old kernel, even with internally consistent digests', () => {
    const setup = { ...ownRecord.setup, [marker]: pilot };
    expect(() => new LiveMatchRecorder(setup)).toThrow('Unsupported opponent policy preparation');
    expect(checkRecordShape(reseal({ ...ownRecord, setup }))).toMatchObject({
      ok: false, reason: 'unsupported_version', recoverable: true,
    });
  });

  it('cannot inject either known or unknown policy while extending a real prefix or overwrite it with a stale writer', async () => {
    const { authority, game, prep, next } = await ordinary();
    const first = next();
    expect(await game.write(prep, { type: 'checkpoint', checkpoint: first })).toBe('applied');
    const saved = await game.open(now);
    const expanded = next();
    for (const marked of [pilot, { ...pilot, version: 99 }, null]) {
      const injected = { ...expanded, [marker]: marked };
      expect(await game.write(saved, { type: 'checkpoint', checkpoint: injected as RecorderCheckpoint })).toBe('rejected');
    }
    const race = await Promise.all([
      game.write(saved, { type: 'checkpoint', checkpoint: expanded }),
      game.write(saved, { type: 'checkpoint', checkpoint: expanded }),
    ]);
    expect(race.sort()).toEqual(['applied', 'stale']);
    expect(unpack((await authority.read(CANDIDATE_SLOT))!.payload).interrupted.checkpoint.attempts).toHaveLength(2);
  });

  it('does not resume or erase unsupported policy in the detached recovery helper either', async () => {
    const { setup, next } = await ordinary();
    const clean = next();
    const checkpoint = { ...clean, [marker]: pilot };
    expect(checkpointScale(setup, clean)).toBe(CONVERGENCE_SCALE);
    expect(checkpointScale(setup, checkpoint)).toBeUndefined();
    expect(restoreCheckpoint(checkpoint, setup, CONVERGENCE_SCALE)).toBeNull();
    const values = new Map<string,string>();
    const kv = { getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => { values.set(key, value); },
      removeItem: (key: string) => { values.delete(key); } };
    values.set(KEYS.inProgress, JSON.stringify({ ...checkpoint, v: 1 }));
    const saved = values.get(KEYS.inProgress);
    expect(resumeRecorder(kv, setup, CONVERGENCE_SCALE)).toBeNull();
    expect(saveCheckpoint(kv, clean)).toBe(false);
    expect(values.get(KEYS.inProgress)).toBe(saved);
  });

  it.each(['draft', 'checkpoint', 'finished', 'result-preparation', 'result-record'])(
    'quarantines marked %s bytes rather than discarding previous attempts', async where => {
      const { authority, game, prep, recorder, next } = await ordinary();
      const checkpoint = next();
      const raw = unpack(encodeCandidate({ ...prep.save, interrupted: { checkpoint } } as CandidateSave));
      const unsupported = { version: 99 };
      if (where === 'draft') {
        const delta = unpack(raw.delta);
        delta.draft[marker] = unsupported;
        raw.delta = sealed(delta);
        expect(deserializeDelta(raw.delta)).toBeNull();
      } else if (where === 'checkpoint') {
        raw.interrupted.checkpoint[marker] = unsupported;
      } else {
        while (!recorder.finished) next();
        const record = recorder.build();
        if (where === 'finished') {
          raw.interrupted = { checkpoint: recorder.checkpoint(), finished: { ...record, setup: { ...record.setup, [marker]: unsupported } } };
        } else if (where === 'result-record') {
          raw.result = { source: 'live', record: { ...record, setup: { ...record.setup, [marker]: unsupported } } };
        } else {
          const delta = unpack(raw.delta);
          delta.draft[marker] = unsupported;
          raw.result = { source: 'live', record, preparation: sealed(delta) };
        }
      }
      const persisted = sealed(raw);
      expect(decodeCandidate(persisted)).toBeNull();
      expect(await authority.commit(CANDIDATE_SLOT, prep.row.rev, persisted)).toMatchObject({ ok: true });
      const row = await authority.read(CANDIDATE_SLOT);
      await expect(game.open(now)).rejects.toThrow('disposable career could not be verified');
      expect(await game.recoverCorrupt(now)).toBe('rejected');
      expect(await game.reset(row!.rev, now)).toBe('rejected');
      expect(canonicalJson(await authority.read(CANDIDATE_SLOT))).toBe(canonicalJson(row));
    });
});
