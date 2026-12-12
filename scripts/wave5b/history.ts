// Generate from exact PR92 source, then verify the same payloads at the candidate.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PHYSICAL_COORDINATION_SCALE, PHYSICAL_PROGRESSION_SCALE } from '../../src/experimental/livePractice/sportingSetup';
import { MemoryAuthority } from '../../src/experimental/liveSettlement/authority';
import { CandidateCareer } from '../../src/experimental/liveSettlement/candidateCareer';
import { decodeCandidate } from '../../src/experimental/liveSettlement/candidateSave';
import { preparedLiveSetup } from '../../src/experimental/liveSettlement/deltaAdapter';
import { playLiveSet } from '../../src/experimental/liveSettlement/driver';
import { restoreCheckpoint } from '../../src/experimental/liveSettlement/isolation';
import { DEFAULT_SCALE, verifyLiveRecord, type LiveMatchRecord, type RecorderCheckpoint } from '../../src/experimental/liveSettlement/record';

type Fixture = { record: LiveMatchRecord; checkpoint: RecorderCheckpoint; saved: string; reserved: string };
if (process.argv[2]) {
  const fixtures = JSON.parse(readFileSync(process.argv[2], 'utf8')) as Fixture[];
  for (const { record, checkpoint, saved, reserved } of fixtures) {
    assert.equal(verifyLiveRecord(record).ok, true);
    assert.equal(restoreCheckpoint(checkpoint, record.setup, record.scale)?.attempts.length, 2);
    assert.deepEqual(decodeCandidate(reserved)?.interrupted?.checkpoint, checkpoint);
    assert.equal(decodeCandidate(saved)?.result?.source, 'live');
    console.log(JSON.stringify({ scale: record.scale, kernel: record.kernelVersion, record: true, receipt: true, checkpoint: true, match: record.matchId }));
  }
} else {
  const fixtures: Fixture[] = [];
  for (const scale of [DEFAULT_SCALE, PHYSICAL_COORDINATION_SCALE, PHYSICAL_PROGRESSION_SCALE]) {
    const career = new CandidateCareer(new MemoryAuthority());
    assert.equal(await career.write(await career.open(1796800400000), { type: 'prepare', args: [false, 'balanced'] }), 'applied');
    const initial = await career.open();
    const record = playLiveSet(preparedLiveSetup(initial.save.delta)!, scale, scale === DEFAULT_SCALE ? 'idle' : 'assist');
    const checkpoint = { slot: record.slot, setupDigest: record.setupDigest, attempts: record.attempts.slice(0, 2) };
    assert.equal(await career.write(initial, { type: 'checkpoint', checkpoint }), 'applied');
    const reserved = (await career.open()).row.payload;
    assert.equal((await career.settle(record, initial.save.reservation!)).status, 'applied');
    fixtures.push({ record, checkpoint, saved: (await career.open()).row.payload, reserved });
  }
  console.log(JSON.stringify(fixtures));
}
