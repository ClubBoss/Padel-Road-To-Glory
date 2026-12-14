import { expect, it } from 'vitest';
import { MemoryAuthority } from '../liveSettlement/authority';
import { CANDIDATE_SLOT, encodeCandidate, wrapCandidate } from '../liveSettlement/candidateSave';
import { LiveMatchRecorder } from '../liveSettlement/record';
import { playLiveSet } from '../liveSettlement/driver';
import { cupAuthority } from './legaciesCup';
import { buildGlassSample, GLASS_SAMPLE_SEEDS } from './earnedFixture';
import { createArchiveCareer } from '../v10g/sportFirst';

it('refuses missing or unqualified source without creating either IDB row', async () => {
  const db = new MemoryAuthority(), source = new MemoryAuthority();
  await expect(cupAuthority(db, source)).rejects.toThrow('qualification');
  expect(await source.read(CANDIDATE_SLOT)).toBeUndefined();
  await source.adopt(CANDIDATE_SLOT, encodeCandidate(wrapCandidate(createArchiveCareer(10, 'sport-stable'))));
  await expect(cupAuthority(db, source)).rejects.toThrow('qualification');
  expect(await db.read('convergence:10')).toBeUndefined();
});

it('qualifies the verified snapshot, freezes preparation and commits exactly one actual series', async () => {
  const db = new MemoryAuthority(), source = new MemoryAuthority();
  const init = buildGlassSample(GLASS_SAMPLE_SEEDS.secondary).state;
  const input = await source.adopt(CANDIDATE_SLOT, encodeCandidate(wrapCandidate(init)));
  const cup = await cupAuthority(db, source);
  let v = await cup.open();
  await expect(cup.settle(v)).rejects.toThrow('unfinished');
  while (v.opened instanceof LiveMatchRecorder) {
    const record = playLiveSet(v.opened.setup, v.opened.scale, 'idle');
    const prefix = { slot: record.slot, setupDigest: record.setupDigest, attempts: record.attempts.slice(0, 1) };
    const malformed = { ...prefix, attempts: [{ ...prefix.attempts[0]!, ticks: 1 }] };
    await expect(cup.append(v, malformed)).rejects.toThrow('active replay');
    const advanced = await cup.append(v, prefix);
    await expect(cup.append(v, prefix)).rejects.toThrow('stale');
    const recovered = await (await cupAuthority(db, source)).open();
    expect(recovered.row).toEqual(advanced.row);
    v = await cup.append(recovered, { ...prefix, attempts: record.attempts }, record);
  }
  const outcome = v.opened.winner;
  const both = await Promise.all([cup.settle(v), cup.settle(v)]);
  expect(both.map(r => r.status)).toEqual(['applied', 'orphaned']);
  const post = await cup.open();
  expect(post.entry.last?.winner).toBe(outcome);
  expect(post.entry.round).toBe(outcome === 'near' ? 'overhead' : 'glass');
  expect(await source.read(CANDIDATE_SLOT)).toEqual(input);
}, 90000);
