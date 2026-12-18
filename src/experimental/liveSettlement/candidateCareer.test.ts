import { describe, expect, it, vi } from 'vitest';
import { computeChecksum } from '../../adapters/storage/saveStorage';
import { archivePrice, archivePurchaseAllowed, archiveTier, buyArchiveCase, equipArchiveModel, validArchive } from '../bplus/archive';
import { HOME_MS, startHomeProgram } from '../v10c/development';
import { readStoryChapter } from '../v10f/story';
import { createArchiveCareer } from '../v10g/sportFirst';
import { deserializeDelta, serializeDelta } from '../w19/deltaStorage';
import { canPlayChampion, lockDeltaTactic, prepareDeltaMatch, settleDeltaMatch, settleDeltaSportingScore } from '../w19/deltaEngine';
import { MemoryAuthority } from './authority';
import { CandidateCareer } from './candidateCareer';
import { CANDIDATE_SLOT, decodeCandidate, encodeCandidate, verifiedRearGlassSetback } from './candidateSave';
import { preparedLiveSetup } from './deltaAdapter';
import { restoreCheckpoint } from './isolation';
import { playLiveSet } from './driver';
import { LiveMatchRecorder } from './record';

const NOW = 1796800400000;
const auto = (s: ReturnType<typeof createArchiveCareer>) => {
  const d = prepareDeltaMatch(s, canPlayChampion(s), 'balanced');
  return settleDeltaMatch(lockDeltaTactic(d, 'balanced'), 'balanced');
};
async function importEarnedPPFixture(career: CandidateCareer) {
  let state = createArchiveCareer(NOW, 'sport-stable');
  const eligible = () => archivePurchaseAllowed(state, archiveTier(state.cleared), { kind: 'sport' }, state.archive!.revision);
  for (let i = 0; i < 40 && !eligible(); i++) state = auto(state);
  expect(eligible()).toBe(true);
  expect(await career.importCanonical(serializeDelta(state), (await career.open(NOW)).row.rev)).toBe('applied');
  return state;
}
async function prepare(career: CandidateCareer, champion = false) {
  expect(await career.write(await career.open(NOW), { type: 'prepare', args: [champion, 'balanced'] })).toBe('applied');
  const snapshot = await career.open();
  const setup = preparedLiveSetup(snapshot.save.delta);
  expect(setup?.champion).toBe(champion);
  return { snapshot, setup: setup!, reservation: snapshot.save.reservation! };
}

describe('disposable career authority', () => {
  it('persists verified ordinary results and rewards with exactly one committed revision', async () => {
    const authority = new MemoryAuthority();
    const career = new CandidateCareer(authority);
    const { snapshot, setup, reservation } = await prepare(career);
    const record = playLiveSet(setup, undefined, 'idle');
    const results = await Promise.all(Array.from({ length: 4 }, () => career.settle(record, reservation)));
    expect(results.map(r => r.status).sort()).toEqual(['applied', 'duplicate', 'duplicate', 'duplicate']);
    const next = await new CandidateCareer(authority).open();
    expect(next.row.rev).toBe(snapshot.row.rev + 1);
    expect(next.save.delta).toMatchObject({ matchSeq: 1, wins: 1, localWins: 1, last: null, draft: null });
    expect(next.save.result).toMatchObject({ source: 'live', receipt: {
      identity: snapshot.save.identity, seq: 1, matchId: record.matchId, kernelVersion: record.kernelVersion,
      setupDigest: record.setupDigest, outcomeDigest: record.outcomeDigest, reservation, xp: 24,
    } });
    expect(next.save.delta.archive?.cases).toHaveLength(1);
    expect((await authority.claim(record.slot))?.state).toBe('applied');
    expect(decodeCandidate(encodeCandidate(next.save))).toEqual(next.save);
    expect(await career.write(next, { type: 'train', axis: 'control' })).toBe('applied');
    expect(await career.write(next, { type: 'advance', now: NOW + 120_000 })).toBe('stale');
    const prepared = await prepare(career);
    expect(await career.write(prepared.snapshot, { type: 'canonical' })).toBe('applied');
    const canonical = (await career.open()).save;
    expect(canonical).toMatchObject({ result: { source: 'canonical' }, delta: { matchSeq: 2 } });
    expect(canonical.delta.last?.match.events.length).toBeGreaterThan(0);
  });

  it('projects a verified rear-glass setback from the existing ordinary receipt, without storing a new field', async () => {
    const career = new CandidateCareer(new MemoryAuthority());
    const {setup,reservation} = await prepare(career);
    // Predefined test-only policy in a fresh memory career; no real player/save.
    const record = playLiveSet(setup, undefined, 'wander', 0);
    expect(record.outcome.winner).toBe('far');
    expect((await career.settle(record,reservation)).status).toBe('applied');
    const saved=await career.open();
    expect(verifiedRearGlassSetback(saved.save)).toMatchObject({rival:setup.rivalName,matchId:record.matchId,seq:1});
    expect(encodeCandidate(saved.save)).not.toContain('rearGlassSetback');
    const restored=decodeCandidate(encodeCandidate(saved.save))!;
    expect(verifiedRearGlassSetback(restored)).toEqual(verifiedRearGlassSetback(saved.save));
    expect(verifiedRearGlassSetback({...restored,delta:{...restored.delta,matchSeq:2}})).toBeUndefined();
    expect(verifiedRearGlassSetback({...restored,identity:'other-career'})).toBeUndefined();
  });

  it('keeps the verified live result while the RPG journal, training and equipment advance', async () => {
    const career = new CandidateCareer(new MemoryAuthority());
    const { setup, reservation } = await prepare(career);
    const record = playLiveSet(setup, undefined, 'idle');
    expect((await career.settle(record, reservation)).status).toBe('applied');
    const settled = await career.open();
    const model = settled.save.delta.archive!.owned[0]!;
    const equipped = await career.writeSnapshot(settled, { type: 'develop', change: s =>
      equipArchiveModel(s, model, s.archive!.revision),
    });
    expect(equipped.status).toBe('applied');
    const read = await career.open();
    expect(await career.write(read, { type: 'develop', change: s => readStoryChapter(s, 1) })).toBe('applied');
    expect(await career.write(await career.open(), { type: 'develop', change: s => startHomeProgram(s, 'control') })).toBe('applied');
    const training = await career.open();
    expect(await career.write(training, { type: 'advance', now: NOW + HOME_MS })).toBe('applied');
    const after = await career.open();
    expect(after.save.delta.world?.functional?.storyRead).toBe(2);
    expect(after.save.delta.development?.effort.control).toBe(12);
    expect(Object.values(after.save.delta.archive!.equipped)).toEqual([model]);
    expect(after.save.result).toEqual(settled.save.result);
    expect(await career.write(after, { type: 'develop', change: s => prepareDeltaMatch(s, false, 'balanced') })).toBe('rejected');
    const next = await prepare(career);
    expect(Object.values(next.snapshot.save.delta.draft!.archiveLoadout!)).toEqual([model]);
    expect(await career.write(next.snapshot, { type: 'develop', change: s => settleDeltaMatch(s, 'balanced') })).toBe('rejected');
    expect(await career.write(next.snapshot, { type: 'canonical' })).toBe('applied');
    expect((await career.open()).save.delta.matchSeq).toBe(2);
  });

  it('loads canonical fixtures, settles a champion, and rejects tampered result records even after rechecksumming', async () => {
    const career = new CandidateCareer(new MemoryAuthority());
    let s = createArchiveCareer(NOW, 'sport-stable');
    for (let i = 0; i < 8 && !canPlayChampion(s); i++) s = auto(s);
    const fixture = serializeDelta(s);
    expect(deserializeDelta(fixture)).toEqual(s);
    expect(await career.importCanonical(fixture, (await career.open(NOW)).row.rev)).toBe('applied');
    const { setup, reservation } = await prepare(career, true);
    const record = playLiveSet(setup, undefined, 'idle');
    expect((await career.settle(record, reservation)).status).toBe('applied');
    const saved = await career.open();
    expect(saved.save.delta.matchSeq).toBe(s.matchSeq + 1);
    expect(saved.save.delta.titles).toBe(s.titles + Number(record.outcome.winner === 'near'));
    const rebuild = (edit: (p: Record<string, any>) => void) => {
      const p = JSON.parse(JSON.parse(saved.row.payload).payload);
      edit(p);
      const payload = JSON.stringify(p);
      return JSON.stringify({ payload, checksum: computeChecksum(payload) });
    };
    expect(decodeCandidate(rebuild(p => { p.result.record.outcome.winner = record.outcome.winner === 'near' ? 'far' : 'near'; }))).toBeNull();
    expect(decodeCandidate(rebuild(p => { p.result.record.kernelVersion = 'unregistered'; }))).toBeNull();
    expect(decodeCandidate(rebuild(p => { p.result.receipt.seq++; }))).toBeNull();
    expect(decodeCandidate(rebuild(p => { p.result.receipt.cashCents++; }))).toBeNull();
    expect(decodeCandidate(rebuild(p => { p.result.preparation = fixture; }))).toBeNull();
  });

  it('resumes an interrupted point boundary, recovers a finished record and fences reset', async () => {
    const authority = new MemoryAuthority();
    const career = new CandidateCareer(authority);
    const { snapshot, setup, reservation } = await prepare(career);
    const recorder = new LiveMatchRecorder(setup);
    const point = recorder.newPoint();
    while (!point.result) point.step(null);
    recorder.complete(point);
    const checkpoint = recorder.checkpoint();
    expect(await career.write(snapshot, { type: 'checkpoint', checkpoint })).toBe('applied');
    const reloaded = await career.open();
    const resumed = restoreCheckpoint(reloaded.save.interrupted!.checkpoint, setup)!;
    expect(resumed.attempts).toEqual(recorder.attempts);
    while (!resumed.finished) {
      const next = resumed.newPoint();
      while (!next.result) next.step(null);
      resumed.complete(next);
    }
    const record = resumed.build();
    expect(record).toEqual(playLiveSet(setup, undefined, 'idle'));
    expect(await career.write(reloaded, { type: 'checkpoint', checkpoint: resumed.checkpoint(), finished: record })).toBe('applied');
    const recovered = await new CandidateCareer(authority).open();
    expect((await career.settle(recovered.save.interrupted!.finished!, reservation)).status).toBe('applied');
    const settled = await career.open();
    expect(await career.reset(settled.row.rev, NOW)).toBe('applied');
    expect(await career.write(settled, { type: 'train', axis: 'power' })).toBe('stale');
    expect((await career.settle(record, reservation)).status).toBe('orphaned');
    expect((await career.open()).save.delta.matchSeq).toBe(0);
  });

  it('rejects stale preparations and preserves the canonical winner of a shared slot', async () => {
    const career = new CandidateCareer(new MemoryAuthority());
    const first = await prepare(career);
    const record = playLiveSet(first.setup, undefined, 'idle');
    expect(await career.write(first.snapshot, { type: 'discard' })).toBe('applied');
    const second = await prepare(career);
    expect(second.setup).toEqual(first.setup);
    expect((await career.settle(record, first.reservation)).status).toBe('orphaned');
    const canonical = await career.write(second.snapshot, { type: 'canonical' });
    expect(canonical).toBe('applied');
    expect((await career.settle(record, second.reservation)).status).toBe('orphaned');
    expect((await career.open()).save.result?.source).toBe('canonical');
  });

  it('settles a matched score with the same B+ state for both sources', () => {
    const fresh = createArchiveCareer(NOW, 'sport-stable');
    const draft = lockDeltaTactic(prepareDeltaMatch(fresh, false, 'balanced'), 'balanced');
    const canonical = settleDeltaMatch(draft, 'balanced');
    const score = canonical.last!.match;
    expect(settleDeltaSportingScore(draft, { winner: score.winner, finalScore: score.finalScore }))
      .toEqual({ ...canonical, last: null });
  });

  it('fences a stale purchase after training and preserves both accepted mutations', async () => {
    const career = new CandidateCareer(new MemoryAuthority());
    const state = await importEarnedPPFixture(career);
    const snapshot = await career.open();
    expect(await career.write(snapshot, { type: 'train', axis: 'power' })).toBe('applied');
    expect(await career.write(snapshot, { type: 'buy' })).toBe('stale');
    const fresh = await career.open();
    expect(await career.write(fresh, { type: 'buy' })).toBe('applied');
    const next = (await career.open()).save.delta;
    expect(next.development).toEqual(fresh.save.delta.development);
    expect(next.archive?.cases.length).toBe(state.archive!.cases.length + 1);
    expect(next.archive?.ppHalf).toBeLessThan(state.archive!.ppHalf);
  });

  it('retries a failed earned-PP case commit atomically', async () => {
    const authority = new MemoryAuthority();
    const career = new CandidateCareer(authority);
    const state = await importEarnedPPFixture(career);
    const fresh = await career.open();
    const req = { kind: 'sport' } as const;
    const purchase = { type: 'develop' as const,
      change: (s: typeof state) => buyArchiveCase(s, archiveTier(s.cleared), req, s.archive!.revision) };
    const commit = vi.spyOn(authority, 'commit').mockRejectedValueOnce(new Error('quota'));
    expect(await career.write(fresh, purchase)).toBe('unavailable');
    expect(commit).toHaveBeenCalledTimes(1);
    const reopened = new CandidateCareer(authority);
    expect((await reopened.open()).row).toEqual(fresh.row);
    expect(await reopened.write(await reopened.open(), purchase)).toBe('applied');
    const committed = await reopened.open();
    const prior = fresh.save.delta.archive!, next = committed.save.delta.archive!;
    const price = archivePrice(archiveTier(fresh.save.delta.cleared), req);
    const receipt = next.cases.at(-1)!;
    expect(committed.row.rev).toBe(fresh.row.rev + 1);
    expect(committed.save.delta.development).toEqual(fresh.save.delta.development);
    expect(next.cases).toHaveLength(prior.cases.length + 1);
    expect(next.ppHalf).toBe(prior.ppHalf - 2 * price);
    expect(receipt).toMatchObject({ kind: 'sport', ppHalf: -2 * price });
    expect(next.owned).toEqual([...new Set([...prior.owned, ...receipt.draws.filter(d => !d.duplicate).map(d => d.id)])]);
    expect(next.owned.length).toBeGreaterThan(prior.owned.length);
    expect(validArchive(committed.save.delta)).toBe(true);
    expect(await career.write(fresh, purchase)).toBe('stale');
    expect((await new CandidateCareer(authority).open()).row).toEqual(committed.row);
  });

  it('preserves progress on failed writes and fails closed on corrupt storage', async () => {
    class FailingAuthority extends MemoryAuthority {
      fail = false;
      override async commit(...args: Parameters<MemoryAuthority['commit']>) {
        if (this.fail) throw new Error('quota');
        return super.commit(...args);
      }
      override async settle(...args: Parameters<MemoryAuthority['settle']>) {
        if (this.fail) throw new Error('quota');
        return super.settle(...args);
      }
    }
    const authority = new FailingAuthority();
    const career = new CandidateCareer(authority);
    const { snapshot, setup, reservation } = await prepare(career);
    const record = playLiveSet(setup, undefined, 'idle');
    authority.fail = true;
    expect(await career.write(snapshot, { type: 'canonical' })).toBe('unavailable');
    expect((await career.settle(record, reservation)).status).toBe('pending');
    expect((await career.open()).row.payload).toBe(snapshot.row.payload);
    expect(await authority.claim(record.slot)).toBeUndefined();
    authority.fail = false;
    expect((await career.settle(record, reservation)).status).toBe('applied');
    const good = await career.open();
    await authority.commit(CANDIDATE_SLOT, good.row.rev, '{broken');
    await expect(career.open()).rejects.toThrow('could not be verified');
    expect(await career.recoverCorrupt(NOW + 10_000)).toBe('applied');
    expect((await career.open()).save.delta.matchSeq).toBe(0);
  });
});

describe('disposable save schema support', () => {
  it('opens v1 with no optional RPG fields and retains unsupported envelope bytes without an implicit migration', async () => {
    const authority = new MemoryAuthority();
    const career = new CandidateCareer(authority);
    const opened = await career.open(NOW);
    expect(opened.save.version).toBe(1);
    expect(opened.save.rpg).toBeUndefined();
    expect((await career.open()).save.identity).toBe(opened.save.identity);

    for (const version of [0, 2]) {
      const old = await authority.read(CANDIDATE_SLOT);
      const data = JSON.parse(JSON.parse(opened.row.payload).payload);
      data.version = version;
      const payload = JSON.stringify(data);
      const encoded = JSON.stringify({payload, checksum: computeChecksum(payload)});
      expect(decodeCandidate(encoded)).toBeNull();
      expect(await authority.commit(CANDIDATE_SLOT, old!.rev, encoded)).toMatchObject({ok:true});
      await expect(career.open()).rejects.toThrow('could not be verified');
      expect((await authority.read(CANDIDATE_SLOT))?.payload).toBe(encoded);
    }
  });
});
