import { expect, it } from 'vitest';
import { MemoryAuthority } from '../liveSettlement/authority';
import { CANDIDATE_SLOT, encodeCandidate, wrapCandidate } from '../liveSettlement/candidateSave';
import { LiveMatchRecorder } from '../liveSettlement/record';
import { playLiveSet } from '../liveSettlement/driver';
import { cupAuthority } from './legaciesCup';
import { cupEditionRunway } from './cupRoad';
import { buildGlassSample, GLASS_SAMPLE_SEEDS } from './earnedFixture';
import { createArchiveCareer } from '../v10g/sportFirst';

it('refuses missing or unqualified source without creating either IDB row', async () => {
  const db = new MemoryAuthority(), source = new MemoryAuthority();
  await expect(cupAuthority(db, source)).rejects.toMatchObject({message:'qualification', reason:'unverified'});
  expect(await source.read(CANDIDATE_SLOT)).toBeUndefined();
  await source.adopt(CANDIDATE_SLOT, encodeCandidate(wrapCandidate(createArchiveCareer(10, 'sport-stable'))));
  await expect(cupAuthority(db, source)).rejects.toMatchObject({message:'qualification', reason:'club-road'});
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
  const { season, round, titles } = v.entry;
  const en = (text: string) => text;
  expect(cupEditionRunway({ season, round, titles, terminal: outcome, fresh: false }, en)?.stage)
    .toBe(outcome === 'near' ? 'Final not opened yet' : 'Result pending');
  const both = await Promise.all([cup.settle(v), cup.settle(v)]);
  expect(both.map(r => r.status)).toEqual(['applied', 'orphaned']);
  const post = await cup.reopenSaved(v.row);
  expect(post.entry.last?.winner).toBe(outcome);
  expect(post.previous).toEqual({season,round:'glass',result:post.entry.last});
  expect(post.entry.round).toBe(outcome === 'near' ? 'overhead' : 'glass');
  expect(post.entry.season).toBe(outcome === 'near' ? season : season + 1);
  expect(post.entry.titles).toBe(titles);
  expect(cupEditionRunway({
    season: post.entry.season, round: post.entry.round, titles: post.entry.titles,
    previous: post.entry.last?.winner, fresh: !post.entry.cp.active && !post.entry.cp.completed.length,
  }, en)?.stage).toBe(outcome === 'near' ? undefined : 'New edition');
  expect(await source.read(CANDIDATE_SLOT)).toEqual(input);
}, 90000);

it('binds the versioned closure cup to frozen RPG preparation and preserves the legacy kernel', async () => {
  const { freshRpg, creditSet, allocate } = await import('../../lib/legacies/progression');
  const { CONVERGENCE_SCALE } = await import('../livePractice/sportingSetup');
  const { reopenBo3 } = await import('../liveSettlement/bo3Proof');
  const delta = buildGlassSample().state;
  let rpg = freshRpg();
  for (let n=1;n<=delta.matchSeq;n++) rpg=creditSet(rpg,{id:'qa-set:'+n,won:false});
  rpg=allocate(rpg,'endurance');
  const source = new MemoryAuthority();
  const original = await source.adopt(CANDIDATE_SLOT,encodeCandidate({...wrapCandidate(delta),rpg}));
  const cup = await cupAuthority(new MemoryAuthority(),source,true);
  const legacy = await cupAuthority(new MemoryAuthority(),source);
  const v = await cup.open(), base = await legacy.open();
  expect(v.opened).toBeInstanceOf(LiveMatchRecorder);
  if (!(v.opened instanceof LiveMatchRecorder) || !(base.opened instanceof LiveMatchRecorder)) throw Error();
  expect(v.opened.scale).toBe(CONVERGENCE_SCALE);
  expect(v.opened.setup.bo3Leg?.version).toBe('bo3-rpg-v2');
  const leg = playLiveSet(v.opened.setup,v.opened.scale,'idle');
  expect(reopenBo3({...base.entry.cp,completed:[leg]})).toBeNull();
  expect(reopenBo3({...v.entry.cp,completed:[leg]})).toBeInstanceOf(LiveMatchRecorder);
  expect(await source.read(CANDIDATE_SLOT)).toEqual(original);
}, 90000);

it('locks an experience round tactic before play without rerolling seed, and fences stale choices', async () => {
  const { freshRpg,creditSet } = await import('../../lib/legacies/progression');
  const delta=buildGlassSample().state;
  let rpg=freshRpg();
  for(let n=1;n<=delta.matchSeq;n++)rpg=creditSet(rpg,{id:'quick:'+n,won:false});
  const source=new MemoryAuthority(),db=new MemoryAuthority();
  await source.adopt(CANDIDATE_SLOT,encodeCandidate({...wrapCandidate(delta),rpg}));
  const cup=await cupAuthority(db,source,true,true),v=await cup.open();
  const seeded=v.entry.cp.fixture.seed;
  const selected=await cup.choose(v,'net_pressure');
  expect(selected.entry.cp.fixture.seed).toBe(seeded);
  expect(selected.entry.cp.fixture.styles.near).toBe('attacking');
  await expect(cup.choose(v,'balanced')).rejects.toThrow('stale');
  const fresh=await (await cupAuthority(db,source,true,true)).open();
  expect(fresh.entry.openingPlan).toBe('net_pressure');
  await expect(cup.choose(fresh,'balanced')).rejects.toThrow('plan locked');
  await expect((await cupAuthority(new MemoryAuthority(),source,true)).choose(v,'net_pressure')).rejects.toThrow('plan');
},90000);

it('admits only the currently selected Cup court, never adopts or replays a replacement', async () => {
  const { freshRpg, creditSet } = await import('../../lib/legacies/progression');
  const source = new MemoryAuthority(), storage = new MemoryAuthority();
  const state = buildGlassSample().state;
  let rpg = freshRpg();
  for (let n = 1; n <= state.matchSeq; n++) rpg = creditSet(rpg, {id:'cup-current:'+n, won:false});
  const original = await source.adopt(CANDIDATE_SLOT, encodeCandidate({...wrapCandidate(state), rpg}));
  // An unavailable authority read must not initialize a row while re-checking entry.
  let missing = false;
  let replacement: string | undefined;
  const db = {
    read: async (key: string) => {
      if (missing) return undefined;
      const row = await storage.read(key);
      return row && replacement !== undefined ? {...row, payload:replacement} : row;
    },
    adopt: storage.adopt.bind(storage),
    settle: storage.settle.bind(storage),
    commit: storage.commit.bind(storage),
    claim: storage.claim.bind(storage),
    restore: storage.restore.bind(storage),
  };
  const cup = await cupAuthority(db, source, true, true);
  const fromOpen = await cup.open();
  expect((await cup.currentCourt(fromOpen)).row).toEqual(fromOpen.row);
  const other = await cup.choose(fromOpen, 'net_pressure');
  await expect(cup.currentCourt(fromOpen)).rejects.toThrow('stale');
  expect((await cup.currentCourt(other)).entry.openingPlan).toBe('net_pressure');
  expect((await cup.reopenSaved(fromOpen.row)).row).toEqual(other.row);
  await expect(cup.reopenSaved({rev:other.row.rev + 1})).rejects.toThrow('stale');
  replacement = fromOpen.row.payload; // Valid earlier view, forged to the same latest revision by the read adapter.
  await expect(cup.reopenSaved(other.row)).rejects.toThrow('stale');
  replacement = undefined;
  missing = true;
  await expect(cup.currentCourt(other)).rejects.toThrow('stale');
  await expect(cup.reopenSaved(other.row)).rejects.toThrow('stale');
  expect(await storage.read(other.row.careerId)).toEqual(other.row);
  missing = false;
  await source.commit(CANDIDATE_SLOT,original.rev,encodeCandidate({...wrapCandidate(createArchiveCareer(10,'sport-stable')),rpg:freshRpg()}));
  await expect(cup.currentCourt(other)).rejects.toThrow('qualification');
  await expect(cup.reopenSaved(other.row)).rejects.toThrow('qualification');
  expect(await storage.read(other.row.careerId)).toEqual(other.row);
});
