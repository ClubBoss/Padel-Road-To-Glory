import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { careerOptions } from '../../../scripts/economy-pilot/playable';
import { mantelSeenKey } from '../careerWorld/arenaWinTourTest';
import { careerNoteKey } from '../careerWorld/careerChoice';
import { crownCall, type Crown } from '../careerWorld/crown';
import { courtPair, listDue } from '../careerWorld/ladder';
import { RATING_TEST_DB_SUFFIX, ratingTestRoute } from '../careerWorld/ratingTest';
import { incExtension, type IncSave } from '../incrementalV02/extension';
import { CONVERGENCE_SCALE } from '../livePractice/sportingSetup';
import { worldPairs } from '../longTerm/callPair';
import { CUP_GATE } from '../longTerm/rankedCup';
import { leagueRoad, startRankedEvent } from '../longTerm/rankedWorld';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { canPlayChampion, DELTA_ARENA_EVENTS, deltaTourUnlocked } from '../w19/deltaEngine';
import { returnSnapshotKey } from '../waveX2/returnSummary';
import { MemoryAuthority } from './authority';
import { CandidateCareer, type CandidateAction, type CandidateSnapshot } from './candidateCareer';
import { CANDIDATE_SLOT, encodeCandidate, type CandidateSave } from './candidateSave';
import { careerFiles } from './careerFile';
import { preparedLiveSetup } from './deltaAdapter';
import { LiveMatchRecorder, setupDigestOf } from './record';
import { forfeitCrown } from './ratedSave';
import { freshRating, ratingAfter, type RatingEntry, type RatingV1 } from './ratingLedger';

const start = Date.UTC(2026, 11, 28, 8);
const empty = () => ({ length: 0, key: () => null, getItem: () => null, setItem: () => {}, removeItem: () => {} });

/** The profile a new ordinary career of the player build gets, with the W61 law, with or without the rating TEST. */
const profile = (a: MemoryAuthority, marks: { arenaWinTourTestV1?: 1; ratingTestV1?: 1 }) => new CandidateCareer(a, true, true,
  incExtension('phase2-200', 2, 'rpg3', true, true, true, false, true, false, true, false, true, true), true, false, {
    ...careerOptions, economyPilot: true, incremental3: true, upgradeTarget: 2, a633Career: 2, clubRevisit: true, premiumJourney: 3, controlJourney: true,
    visionLongTerm: 7, rankedRosterPolicy: 2, partnerGrowthV1: 1, unifiedPremiumTestV1: 1, unifiedCareerWorldV1: 1, club4ChangeoverV1: 1, racketRolesV1: 1,
    rarityOverlapV1: 1, worldDrawV1: 1, regionalRotationV1: 1, manualServiceCareer: 6, clubSeasonV1: 1, rarityPoolFreshV1: 1, taskRewardsFreshV1: 1,
    sportMasteryFreshV1: 1, ...marks,
  });
const career = (a: MemoryAuthority) => profile(a, { arenaWinTourTestV1: 1, ratingTestV1: 1 });
/** The W61 TEST without the rating, and the ordinary career. */
const lawOnly = (a: MemoryAuthority) => profile(a, { arenaWinTourTestV1: 1 });
const ordinaryCareer = (a: MemoryAuthority) => profile(a, {});

async function act(c: CandidateCareer, snapshot: CandidateSnapshot, action: CandidateAction, at?: number): Promise<CandidateSnapshot> {
  const result = await c.writeSnapshot(snapshot, action, at);
  if (result.status !== 'applied') throw new Error(`${action.type}: ${result.status}`);
  return result.snapshot;
}
const setupOf = (save: CandidateSave) => preparedLiveSetup(save.delta, save.rpg)!;
const recorderOf = (save: CandidateSave) => new LiveMatchRecorder(setupOf(save), CONVERGENCE_SCALE);
function points(recorder: LiveMatchRecorder, n = Infinity) {
  for (let i = 0; i < n && !recorder.finished; i++) { const p = recorder.newPoint(); while (!p.result && recorder.withinBudget(p)) p.step(null, null); recorder.complete(p); }
}
const nextSet = (save: CandidateSave): CandidateAction => ({ type: 'prepare', args: [save.delta.cleared < 4 && canPlayChampion(save.delta), 'balanced', undefined, false] });
/** A league or club pair of the last club, playable after the title. */
const afterTitle: CandidateAction = { type: 'prepare', args: [false, 'balanced', undefined, false, FRONTIERS.at(-1)!.ordinaryRivals[0]!.name], postCrownLive: true };
const tourSet: CandidateAction = { type: 'prepare', args: [true, 'balanced', 'glass', false], lateLive: true };
/** Prepares a set and marks it started, as the court does before its first point. */
async function begin(c: CandidateCareer, action?: CandidateAction, at = start) {
  const open = await c.open(), ready = await act(c, open, action ?? nextSet(open.save), at);
  return act(c, ready, { type: 'rated-start', reservation: ready.save.reservation! }, at);
}
const forfeitOf = (s: CandidateSnapshot): CandidateAction & { type: 'rated-forfeit' } =>
  ({ type: 'rated-forfeit', reservation: s.save.ratingV1!.open!.reservation, setup: s.save.ratingV1!.open!.setup });
/** Finishes a started set on court and settles it. */
async function finish(c: CandidateCareer, started: CandidateSnapshot, at = start) {
  const reservation = started.save.reservation!, recorder = recorderOf(started.save); points(recorder);
  const record = recorder.build();
  expect(await c.write(started, { type: 'checkpoint', checkpoint: recorder.checkpoint(), finished: record })).toBe('applied');
  expect((await c.settle(record, reservation, at)).status).toBe('applied');
  const settled = await c.open();
  return { settled, record, reservation, won: settled.save.delta.archive!.economyPilotHistory!.wins.at(-1) === '1' };
}
const playSet = async (c: CandidateCareer, at = start, action?: CandidateAction) => finish(c, await begin(c, action, at), at);
const money = (s: CandidateSave) => ({ seq: s.delta.matchSeq, wins: s.delta.wins, xp: s.delta.xp, athlete: s.delta.athlete, earned: s.rpg?.earnedSets, archive: s.delta.archive, last: s.delta.last, result: s.result });
const reads = (c: CandidateCareer, save: CandidateSave) => c.readForeign(encodeCandidate(save)) !== null;
const payloadOf = async (a: MemoryAuthority) => (await a.read(CANDIDATE_SLOT))!;

/**
 * A rated career just after the title, with its three Arena medals and two wins: every set of it was played on court
 * through this authority, and the last one is a signed live result. Written by the PADEL_RATING_LONG test below.
 */
const FIXTURE = 'src/experimental/liveSettlement/fixtures/rating-after-title.json.gz';
async function afterTitleCareer(edit: (save: CandidateSave) => CandidateSave = s => s) {
  const a = new MemoryAuthority(), c = career(a), payload = gunzipSync(readFileSync(FIXTURE)).toString('utf8');
  const save = c.readForeign(payload);
  if (!save) throw new Error('the rated fixture career no longer reads');
  await a.adopt(CANDIDATE_SLOT, encodeCandidate(edit(save)));
  return { a, c, snapshot: await c.open() };
}

describe('unified rating TEST: one earned rating from genuine results', () => {
  it('a new rated career starts at 0 with the win-only enrollment; no other profile reads it, and it reads no other', async () => {
    const a = new MemoryAuthority(), fresh = (await career(a).open(start)).save;
    expect(fresh.ratingV1).toEqual(freshRating(fresh.identity));
    expect(fresh.delta.archive!.arenaWinTourTestV1).toBe(1);
    const saves = new Map<string, string>([['rated', (await payloadOf(a)).payload]]);
    for (const [name, make] of [['law', lawOnly], ['ordinary', ordinaryCareer]] as const) {
      const other = new MemoryAuthority(); await make(other).open(start);
      saves.set(name, (await payloadOf(other)).payload);
    }
    for (const [reader, make] of [['rated', career], ['law', lawOnly], ['ordinary', ordinaryCareer]] as const)
      for (const [writer, payload] of saves) expect(make(new MemoryAuthority()).readForeign(payload) !== null, `${reader} reads ${writer}`).toBe(reader === writer);
    expect(() => profile(new MemoryAuthority(), { ratingTestV1: 1 })).toThrow('win-only');
  });

  it('records +6 for a won and −2 for a lost court set, once each, floor 0', async () => {
    const c = career(new MemoryAuthority()); await c.open(start);
    let rating = 0; const seen = new Set<boolean>();
    for (let i = 0; i < 12 && !(i >= 4 && seen.size === 2); i++) {
      const { settled, record, reservation, won } = await playSet(c, start + i * 3_600_000);
      seen.add(won);
      const ledger = settled.save.ratingV1!, next = ratingAfter(rating, won);
      expect(ledger.open).toBeUndefined();
      expect(ledger.log).toHaveLength(i + 1);
      expect(ledger.log.at(-1)).toMatchObject({ t: 'match', seq: i + 1, won, ...next, matchId: settled.save.rpg!.earnedSets.at(-1) });
      expect(ledger.rating).toBe(rating = next.rating);
      expect((await c.settle(record, reservation, start)).status).not.toBe('applied');
      expect((await c.open()).save.ratingV1).toEqual(ledger);
    }
    expect(seen).toEqual(new Set([true, false]));
  }, 200_000);

  it('cancelling before the first playable moment is free; after it the set cannot be cancelled or settled around the mark', async () => {
    const c = career(new MemoryAuthority()); await c.open(start);
    const ready = await act(c, await c.open(), nextSet((await c.open()).save), start);
    const cancelled = await act(c, ready, { type: 'discard' }, start);
    expect(cancelled.save.delta.draft).toBeNull();
    expect(cancelled.save.ratingV1).toEqual(freshRating(cancelled.save.identity));
    const again = await act(c, cancelled, nextSet(cancelled.save), start);
    // A record of a set that was never marked started is not settled, and takes no claim on its slot.
    const unmarked = recorderOf(again.save); points(unmarked);
    expect((await c.settle(unmarked.build(), again.save.reservation!, start)).status).not.toBe('applied');
    const started = await act(c, again, { type: 'rated-start', reservation: again.save.reservation! }, start);
    expect(started.save.ratingV1!.open).toEqual({ reservation: again.save.reservation, seq: 1, kind: 'club', rival: again.save.delta.draft!.rivalName,
      setup: setupDigestOf(setupOf(started.save), CONVERGENCE_SCALE), event: null });
    expect(await c.write(started, { type: 'discard' })).toBe('rejected');
    expect(await c.write(started, { type: 'canonical' })).toBe('rejected');
    expect(await c.write(started, { type: 'rated-start', reservation: started.save.reservation! })).toBe('rejected');
    expect(await c.reset((await c.open()).row.rev, start + 1)).toBe('rejected');
    expect((await c.open()).save).toEqual(started.save);
    expect((await finish(c, started)).settled.save.ratingV1!.log).toHaveLength(1);
  }, 60_000);

  it('a checkpoint is refused for a rated set that has no start mark', async () => {
    const c = career(new MemoryAuthority()); await c.open(start);
    const ready = await act(c, await c.open(), nextSet((await c.open()).save), start), recorder = recorderOf(ready.save); points(recorder, 1);
    expect(await c.write(ready, { type: 'checkpoint', checkpoint: recorder.checkpoint() })).toBe('rejected');
  });

  it('close and reopen resume the same reservation, setup, seed and checkpoint, and cost nothing', async () => {
    const a = new MemoryAuthority(), c = career(a); await c.open(start);
    const started = await begin(c), recorder = recorderOf(started.save); points(recorder, 3);
    expect(await c.write(started, { type: 'checkpoint', checkpoint: recorder.checkpoint() })).toBe('applied');
    const again = await career(a).open(start + 86_400_000);
    expect(again.save.reservation).toBe(started.save.reservation);
    expect(again.save.ratingV1).toEqual(started.save.ratingV1);
    expect(setupOf(again.save)).toEqual(setupOf(started.save));
    expect(setupOf(again.save).seed).toBe(setupOf(started.save).seed);
    expect(again.save.interrupted!.checkpoint).toEqual(recorder.checkpoint());
    expect(await career(a).write(again, { type: 'discard' })).toBe('rejected');
  });

  it('a confirmed forfeit is one loss and no match; at rating 0 it changes nothing and says so', async () => {
    const c = career(new MemoryAuthority()), fresh = await c.open(start);
    const started = await begin(c), gone = await act(c, started, forfeitOf(started), start);
    const { reservation, setup, seq, kind, rival, event } = started.save.ratingV1!.open!;
    expect(gone.save.ratingV1).toEqual({ ...freshRating(gone.save.identity), log: [{ t: 'forfeit', reservation, setup, seq, kind, rival, event, change: 0, rating: 0 }] });
    expect(gone.save.delta.clubRatingV1).toEqual(fresh.save.delta.clubRatingV1);
    expect(money(gone.save)).toEqual(money(fresh.save));
  });

  it('a repeated, stale or wrong forfeit is refused; the forfeited record never counts later; the same set comes back with the same seed', async () => {
    const c = career(new MemoryAuthority()); await c.open(start);
    let won = false, sets = 0;
    while (!won && sets < 12) won = (await playSet(c, start + sets++ * 3_600_000)).won;
    expect(won).toBe(true);
    const at = start + sets * 3_600_000, before = (await c.open()).save;
    const started = await begin(c, undefined, at), seed = setupOf(started.save);
    const recorder = recorderOf(started.save); points(recorder, 2); expect(recorder.finished).toBe(false);
    expect(await c.write(started, { type: 'checkpoint', checkpoint: recorder.checkpoint() })).toBe('applied');
    const mid = await c.open(), right = forfeitOf(mid);
    expect(await c.write(mid, { ...right, reservation: right.reservation + 1 })).toBe('rejected');
    expect(await c.write(mid, { ...right, setup: '0'.repeat(right.setup.length) })).toBe('rejected');
    const gone = await act(c, mid, right, at);
    const rating = before.ratingV1!.rating;
    expect(gone.save.ratingV1!.rating).toBe(rating - 2);
    expect(gone.save.ratingV1!.log.at(-1)).toMatchObject({ t: 'forfeit', seq: sets + 1, reservation: right.reservation, setup: right.setup, change: -2 });
    expect([gone.save.delta.draft, gone.save.reservation, gone.save.interrupted]).toEqual([null, null, null]);
    expect(money(gone.save)).toEqual(money(before));
    // Neither the same tap again, nor an old screen, nor the finished record of the forfeited set counts a second time.
    expect(await c.write(gone, right)).toBe('rejected');
    expect(await c.write(mid, right)).not.toBe('applied');
    points(recorder);
    expect((await c.settle(recorder.build(), right.reservation, at)).status).not.toBe('applied');
    expect((await c.open()).save).toEqual(gone.save);
    // The next preparation is the same set with the same seed: forfeiting buys no new draw. The old request does not fit it.
    const replay = await begin(c, undefined, at);
    expect(setupOf(replay.save)).toEqual(seed);
    expect(await c.write(replay, right)).toBe('rejected');
    const settled = (await finish(c, replay, at)).settled;
    expect(settled.save.ratingV1!.log.slice(-2).map(e => [e.t, e.seq])).toEqual([['forfeit', sets + 1], ['match', sets + 1]]);
  }, 200_000);

  it('a finished record cannot be forfeited: it is a real result', async () => {
    const c = career(new MemoryAuthority()); await c.open(start);
    const started = await begin(c), recorder = recorderOf(started.save); points(recorder);
    expect(await c.write(started, { type: 'checkpoint', checkpoint: recorder.checkpoint(), finished: recorder.build() })).toBe('applied');
    expect(await c.write(await c.open(), forfeitOf(started))).toBe('rejected');
  }, 60_000);

  it('a ledger or start mark that does not match the career is not read', async () => {
    const a = new MemoryAuthority(), c = career(a); await c.open(start);
    await playSet(c);
    const gone = await begin(c);
    await act(c, gone, forfeitOf(gone), start);
    const started = await begin(c);
    const save = started.save, ledger = save.ratingV1!, open = ledger.open!;
    const ok = (ratingV1: unknown) => reads(c, { ...save, ratingV1 } as CandidateSave);
    expect(ok(ledger)).toBe(true);
    const [match, forfeit] = ledger.log as [RatingEntry, RatingEntry];
    for (const forged of [
      { ...ledger, rating: ledger.rating + 6 }, { ...ledger, log: [] }, freshRating(save.identity), { ...ledger, log: [...ledger.log, ...ledger.log] },
      { ...ledger, career: '1' }, { ...ledger, profile: 'another' }, { ...ledger, v: 1 },
      { ...ledger, log: [{ ...match, matchId: 'forged' }, forfeit] }, { ...ledger, log: [match, forfeit, forfeit] },
      { ...ledger, log: [match, { ...forfeit, setup: 'x' }] }, { ...ledger, log: [match, { ...forfeit, event: { ordinal: 1, leg: 0 } }] },
      { ...ledger, log: [match, { ...forfeit, kind: 'cup', event: { ordinal: 1, leg: 0 } }] },
      { ...ledger, open: { ...open, setup: '0'.repeat(open.setup.length) } }, { ...ledger, open: { ...open, reservation: open.reservation + 1 } },
      { ...ledger, open: { ...open, rival: 'x' } }, { ...ledger, open: { ...open, kind: 'title' } }, { ...ledger, open: { ...open, event: { arena: 'glass' } } },
      undefined,
    ]) expect(ok(forged), JSON.stringify(forged)).toBe(false);
  }, 60_000);

  it('a forfeit costs the title meter what losing that very set costs, and nothing else', async () => {
    const a = new MemoryAuthority(), c = career(a); await c.open(start);
    let compared = 0;
    for (let i = 0; i < 40 && compared < 2; i++) {
      const at = start + i * 3_600_000, started = await begin(c, undefined, at), points0 = started.save.delta.clubRatingV1!.points;
      // A second career that stands exactly where this one does.
      const other = new MemoryAuthority(); await other.adopt(CANDIDATE_SLOT, (await payloadOf(a)).payload);
      const fork = career(other), forked = await fork.open();
      const { settled, won } = await finish(c, started, at);
      if (won || points0 === 0) continue;
      const gone = await act(fork, forked, forfeitOf(forked), at);
      const lost = settled.save.delta, kept = gone.save.delta;
      expect(kept.clubRatingV1).toEqual(lost.clubRatingV1);
      expect(kept.clubRatingV1!.points).toBe(points0 - 2);
      expect([kept.localWins, kept.cleared, kept.titles]).toEqual([lost.localWins, lost.cleared, lost.titles]);
      // The loss is a played set; the forfeit is not.
      expect([kept.matchSeq, lost.matchSeq]).toEqual([forked.save.delta.matchSeq, forked.save.delta.matchSeq + 1]);
      expect(money(gone.save)).toEqual(money(forked.save));
      expect(gone.save.ratingV1!.rating).toBe(settled.save.ratingV1!.rating);
      expect((await fork.open()).save).toEqual(gone.save);
      compared++;
    }
    expect(compared).toBeGreaterThan(0);
  }, 400_000);

  it('a forfeited title set leaves the title open and costs the meter 2, never below 0, with no set played', async () => {
    const c = career(new MemoryAuthority()); await c.open(start);
    for (let i = 0; i < 40 && !canPlayChampion((await c.open()).save.delta); i++) await playSet(c, start + i * 3_600_000);
    const before = (await c.open()).save;
    expect(canPlayChampion(before.delta)).toBe(true);
    let s = await begin(c);
    expect(s.save.ratingV1!.open!.kind).toBe('title');
    for (let i = 1; i <= 5; i++) {
      const gone = await act(c, s, forfeitOf(s), start);
      expect(gone.save.delta.clubRatingV1).toEqual({ ...before.delta.clubRatingV1!, points: Math.max(0, before.delta.clubRatingV1!.points - 2 * i) });
      expect(gone.save.delta.clubRatingV1!.open).toBe(true);
      expect(canPlayChampion(gone.save.delta)).toBe(true);
      expect(money(gone.save)).toEqual(money(before));
      // The last signed result still reads, with exactly the meter that the recorded forfeits leave.
      expect((await c.open()).save).toEqual(gone.save);
      const meter = gone.save.delta.clubRatingV1!;
      expect(reads(c, { ...gone.save, delta: { ...gone.save.delta, clubRatingV1: { ...meter, points: meter.points ? meter.points - 2 : 2 } } })).toBe(false);
      s = await begin(c);
    }
  }, 200_000);

  it('copies and direct restores stay in their own profile, and nothing replaces a started set', async () => {
    const a = new MemoryAuthority(), c = career(a); await c.open(start);
    const plainStore = new MemoryAuthority(), plain = ordinaryCareer(plainStore); await plain.open(start);
    const lawStore = new MemoryAuthority(), law = lawOnly(lawStore); await law.open(start);
    const db = 'career' + RATING_TEST_DB_SUFFIX;
    const rated = careerFiles(c, db, 'test', () => {}, empty), ordinary = careerFiles(plain, 'career', 'test', () => {}, empty);
    const copy = await rated.save(), usual = await ordinary.save();
    expect(copy.name.startsWith('padel-rating-test-')).toBe(true);
    expect(JSON.parse(copy.text).kind).toBe('padel-rating-test-career');
    expect(rated.read(usual.text)).toEqual({ problem: 'foreign' });
    expect(ordinary.read(copy.text)).toEqual({ problem: 'foreign' });
    // A file relabelled by hand is still refused by what is inside it.
    expect(rated.read(usual.text.replace('"padel-career"', '"padel-rating-test-career"'))).toHaveProperty('problem');
    expect(ordinary.read(copy.text.replace('"padel-rating-test-career"', '"padel-career"'))).toHaveProperty('problem');

    // The authority itself, without any screen or file in between.
    const own = await payloadOf(a), stores = [[c, a], [plain, plainStore], [law, lawStore]] as const;
    for (const [reader, store] of stores) for (const [, source] of stores) {
      const row = await payloadOf(store), incoming = (await payloadOf(source)).payload;
      expect((await reader.restore(row.rev, incoming)).ok).toBe(source === store);
    }
    expect((await payloadOf(a)).payload).toBe(own.payload);
    expect((await c.restore((await payloadOf(a)).rev, 'not a save')).ok).toBe(false);
    expect((await c.restore((await payloadOf(a)).rev - 1, own.payload)).ok).toBe(false);

    const found = rated.read(copy.text); if ('problem' in found) throw new Error(found.problem);
    const beforeStart = await payloadOf(a);
    const started = await begin(c), row = await payloadOf(a);
    // A restore aimed at the row before the start loses the compare-and-swap; one aimed at the started row is refused.
    expect((await c.restore(beforeStart.rev, own.payload)).ok).toBe(false);
    expect((await c.restore(row.rev, own.payload)).ok).toBe(false);
    expect(await rated.restore(found)).toBe(false);
    expect(await payloadOf(a)).toEqual(row);
    await act(c, await c.open(), forfeitOf(started), start);
    expect(await rated.restore(found)).toBe(true);
  });

  it('opens only from its own loopback address, and keeps its small notes apart', () => {
    const at = (host: string) => ['http:', '', host].join('/');
    const route = (query: string, host = '127.0.0.1:8999') => ratingTestRoute(new URLSearchParams(query), at(host));
    expect(route('ratingTest=1')).toBe(true);
    expect(route('ratingTest=1', '[::1]')).toBe(true);
    expect(route('ratingTest=1', 'game.example')).toBe(false);
    expect(route('ratingTest=1', 'localhost.example')).toBe(false);
    for (const query of ['', 'ratingTest=2', 'ratingTest=1&ratingTest=1', 'ratingTest=1&arenaWinTourTest=1', 'ratingTest=1&career=living',
      'ratingTest=1&livingHomeV1=1', 'ratingTest=1&rarityPoolTest=7', 'ratingTest=1&returnStreakTest=1', 'ratingTest=1&rivalIdentityTest=1']) expect(route(query), query).toBe(false);
    const keys = (rated: boolean) => [returnSnapshotKey('7', 'seen', false, rated), returnSnapshotKey('7', 'session', false, rated), mantelSeenKey('7', false, rated),
      careerNoteKey('note', false, 0, false, false, rated)];
    for (const [i, key] of keys(true).entries()) expect(key).not.toBe(keys(false)[i]);
  });
});

describe('unified rating TEST: a forfeited Arena cup set ends the tour run, as a lost one does', () => {
  /** The qualifying count raised by the last signed set, then a tour run with its first cup set started. */
  async function onTour() {
    const { a, c, snapshot } = await afterTitleCareer();
    expect(snapshot.save.result?.source).toBe('live');
    expect(snapshot.save.delta.localWins).toBeGreaterThanOrEqual(2);
    const run = await act(c, snapshot, { type: 'startTour', format: 'styles' }, start);
    return { a, c, run, started: await begin(c, tourSet) };
  }

  it('drops exactly that run and the qualifying count; only the recorded forfeit lets the last result differ', async () => {
    const { a, c, started } = await onTour(), before = started.save;
    expect(before.ratingV1!.open).toMatchObject({ kind: 'tour', event: { arena: 'glass', run: { format: 'styles', elite: false, wins: before.delta.localWins, rounds: [] } } });
    const gone = (await act(c, started, forfeitOf(started), start)).save;
    expect(gone.delta.tour!.active).toBeUndefined();
    expect(gone.delta.tour!.completed).toEqual(before.delta.tour!.completed);
    expect(gone.delta.localWins).toBe(0);
    expect(money(gone)).toEqual(money(before));
    expect(gone.ratingV1!.rating).toBe(before.ratingV1!.rating - 2);
    expect((await career(a).open()).save).toEqual(gone);

    const ledger = gone.ratingV1!, entry = ledger.log.at(-1) as RatingEntry & { t: 'forfeit' };
    const event = entry.event as { arena: string; run: { wins: number; format: string; elite: boolean; rounds: unknown[] } };
    const ok = (localWins: number, last: unknown = entry) =>
      reads(c, { ...gone, ratingV1: { ...ledger, log: [...ledger.log.slice(0, -1), last] } as RatingV1, delta: { ...gone.delta, localWins } });
    expect(ok(0)).toBe(true);
    // The count is the one that the run took with it, nothing else.
    expect(ok(before.delta.localWins)).toBe(false);
    expect(ok(1)).toBe(false);
    // Not for another count, an already closed or never open run, another format, or a set that is not a tour set.
    expect(ok(0, { ...entry, event: { arena: 'glass' } })).toBe(false);
    expect(ok(0, { ...entry, event: { ...event, run: { ...event.run, wins: event.run.wins + 1 } } })).toBe(false);
    expect(ok(0, { ...entry, event: { ...event, run: { ...event.run, rounds: [{ event: 'overhead', tactic: 'balanced', seq: 1 }] } } })).toBe(false);
    expect(ok(0, { ...entry, event: { ...event, run: { ...event.run, format: 'other' } } })).toBe(false);
    expect(ok(0, { ...entry, kind: 'club' })).toBe(false);
    expect(ok(0, { ...entry, kind: 'club', event: null })).toBe(false);
    expect(ok(0, { ...entry, seq: entry.seq - 1 })).toBe(false);
    // Nor with the run still open.
    expect(reads(c, { ...gone, delta: { ...gone.delta, tour: { ...gone.delta.tour!, active: { format: 'styles', rounds: [{ event: 'overhead', tactic: 'balanced', seq: 1 }] } } } })).toBe(false);
    // Without any forfeit the count can not be 0.
    const { open: _, ...unforfeited } = before.ratingV1!;
    expect(reads(c, { ...gone, ratingV1: unforfeited })).toBe(false);
    expect((await playSet(c, start, afterTitle)).settled.save.ratingV1!.log.at(-1)!.t).toBe('match');
  }, 120_000);

  it('a set outside a run, or of a cup that the run already has, ends nothing and moves no count', async () => {
    const { a, c } = await afterTitleCareer();
    const single = await begin(c, tourSet), before = single.save;
    expect(before.ratingV1!.open!.event).toEqual({ arena: 'glass' });
    const gone = (await act(c, single, forfeitOf(single), start)).save;
    expect([gone.delta.tour, gone.delta.localWins]).toEqual([before.delta.tour, before.delta.localWins]);
    expect((await career(a).open()).save).toEqual(gone);
    // No exception for it: the signed last result still fixes the count.
    expect(reads(c, { ...gone, delta: { ...gone.delta, localWins: 0 } })).toBe(false);
  }, 60_000);

  /** About 150 real court sets and four minutes, so not part of the ordinary run: PADEL_RATING_LONG=1. PADEL_RATING_FIXTURE=1 also rewrites the fixture. */
  it.runIf(Boolean(process.env.PADEL_RATING_LONG))('reaches the title and the Arena medals with every set rated', async () => {
    const a = new MemoryAuthority(), c = career(a);
    let save = (await c.open(start)).save, clock = 0;
    const play = async (action: CandidateAction) => (await playSet(c, start + ++clock * 3_600_000, action)).settled.save;
    for (let i = 0; i < 600 && !deltaTourUnlocked(save.delta); i++) {
      const d = save.delta, missing = DELTA_ARENA_EVENTS.find(e => !d.arenaMedals?.includes(e));
      save = await play(d.cleared < FRONTIERS.length ? nextSet(save)
        : canPlayChampion(d) && missing ? { type: 'prepare', args: [true, 'balanced', missing, false], lateLive: true } : afterTitle);
    }
    expect(deltaTourUnlocked(save.delta)).toBe(true);
    while (save.delta.localWins < 2) save = await play(afterTitle);
    expect(save.ratingV1!.log).toHaveLength(save.delta.matchSeq);
    if (process.env.PADEL_RATING_FIXTURE) writeFileSync(FIXTURE, gzipSync((await payloadOf(a)).payload, { level: 9 }));
  }, 900_000);
});

describe('unified rating TEST: a forfeited event leg withdraws from the event', () => {
  /** That career with a League event entered, through the same function the League button uses. */
  const inLeague = () => afterTitleCareer(save => ({ ...save, rankedWorldV1:
    startRankedEvent(undefined, save.identity, save.delta.matchSeq, leagueRoad(undefined).div || 1)! }));
  const leg = async (c: CandidateCareer) => {
    const s = await c.open(), active = s.save.rankedWorldV1!.active!;
    const ready = await act(c, s, { type: 'prepare-ranked-world', ordinal: active.ordinal, leg: active.legs.length as 0 | 1, plan: 'balanced' }, start);
    return act(c, ready, { type: 'rated-start', reservation: ready.save.reservation! }, start);
  };

  it.each([0, 1] as const)('league: forfeiting leg %i closes the event with the legs that were really played, and no result', async played => {
    const { a, c } = await inLeague();
    if (played) await finish(c, await leg(c));
    const before = (await c.open()).save.rankedWorldV1!.active!;
    const started = await leg(c);
    expect(started.save.ratingV1!.open).toMatchObject({ kind: 'league', event: { ordinal: before.ordinal, leg: played } });
    expect(await c.write(started, { type: 'ranked-world-cancel', ordinal: before.ordinal })).toBe('rejected');
    const gone = (await act(c, started, forfeitOf(started), start)).save;
    expect(gone.rankedWorldV1!.active).toBeUndefined();
    expect(gone.rankedWorldV1!.cancelled).toEqual([before]);
    expect(before.legs).toHaveLength(played);
    expect(gone.rankedWorldV1!.completed).toEqual(started.save.rankedWorldV1!.completed);
    expect(money(gone)).toEqual(money(started.save));
    expect(gone.ratingV1!.rating).toBe(ratingAfter(started.save.ratingV1!.rating, false).rating);
    expect((await career(a).open()).save).toEqual(gone);
    // An entry that names another leg or event is not what the career closed.
    const ledger = gone.ratingV1!, entry = ledger.log.at(-1)!;
    for (const event of [{ ordinal: before.ordinal, leg: 1 - played }, { ordinal: before.ordinal + 1, leg: played }])
      expect(reads(c, { ...gone, ratingV1: { ...ledger, log: [...ledger.log.slice(0, -1), { ...entry, event }] } as RatingV1 })).toBe(false);
  }, 120_000);

  /** That career with the Open Cup unlocked by defences of the Crown. */
  const inCup = () => afterTitleCareer(save => {
    const inc = save as IncSave, won = CUP_GATE.open, id = String(save.delta.athlete.createdAtMs), pairs = worldPairs(id);
    const met: Crown['met'] = Object.fromEntries(Array.from({ length: won }, (_, i) => [pairs[i]!.id, [1, 0, i, pairs[i]!.style, 'balanced'] as const]));
    const crown: Crown = { n: won, from: save.delta.matchSeq + 2, run: won, best: won, met };
    return { ...inc, inc: { ...inc.inc!, world: { ...inc.inc!.world!, crown } } } as CandidateSave;
  });

  it('cup: loses rating once, closes the run with its played legs and makes no cup result', async () => {
    const { a, c, snapshot } = await inCup();
    const cup = await act(c, snapshot, { type: 'ranked-cup-start' }, start);
    const ordinal = cup.save.rankedCupV1!.active!.ordinal;
    const ready = await act(c, cup, { type: 'prepare-ranked-cup', ordinal, leg: 0, plan: 'balanced' }, start);
    const started = await act(c, ready, { type: 'rated-start', reservation: ready.save.reservation! }, start);
    expect(started.save.ratingV1!.open).toMatchObject({ kind: 'cup', event: { ordinal, leg: 0 } });
    // The ordinary Abandon is not a way around a started leg.
    expect(await c.write(started, { type: 'ranked-cup-cancel', ordinal })).toBe('rejected');
    const gone = await act(c, started, forfeitOf(started), start);
    expect(gone.save.rankedCupV1!.active).toBeUndefined();
    expect(gone.save.rankedCupV1!.cancelled.at(-1)).toMatchObject({ ordinal, legs: [] });
    expect(gone.save.rankedCupV1!.completed).toEqual(cup.save.rankedCupV1!.completed);
    expect(gone.save.ratingV1!.rating).toBe(snapshot.save.ratingV1!.rating - 2);
    expect(money(gone.save)).toEqual(money(cup.save));
    expect((await career(a).open()).save).toEqual(gone.save);
  }, 60_000);
});

describe('unified rating TEST: a forfeited Crown defence hands the Crown over, as a lost one does', () => {
  const worldOf = (save: CandidateSave) => (save as IncSave).inc!.world!;
  const due = (save: CandidateSave) => crownCall(save.delta, worldOf(save))!;
  const against = (name: string): CandidateAction => ({ type: 'prepare', args: [false, 'balanced', undefined, false, name], postCrownLive: true, crownCall: true });
  /** That career with the Crown edited before it is read back. */
  const withCrown = (crown: (save: CandidateSave) => Crown) => afterTitleCareer(save => {
    const inc = save as IncSave;
    return { ...inc, inc: { ...inc.inc!, world: { ...inc.inc!.world!, crown: crown(save) } } } as CandidateSave;
  });

  it('costs the Crown exactly what losing that very set costs, with no set played', async () => {
    const { a, c } = await afterTitleCareer();
    let compared = 0;
    for (let i = 0; i < 40 && !compared; i++) {
      const at = start + i * 3_600_000, open = await c.open(), call = due(open.save);
      if (call.wait > 0 || call.guest) { await playSet(c, at, afterTitle); continue; }
      const started = await begin(c, against(call.pair.name), at);
      expect(started.save.ratingV1!.open).toMatchObject({ kind: 'club', event: { call: call.pair.id } });
      const other = new MemoryAuthority(); await other.adopt(CANDIDATE_SLOT, (await payloadOf(a)).payload);
      const fork = career(other), forked = await fork.open();
      const { settled, won } = await finish(c, started, at);
      if (won) continue;
      const gone = await act(fork, forked, forfeitOf(forked), at);
      const lost = worldOf(settled.save).crown!, kept = worldOf(gone.save).crown!;
      // The wait is counted from the sets played, and the forfeit plays none: it ends exactly one set number earlier.
      expect(kept).toEqual({ ...lost, from: lost.from - 1 });
      expect(due(gone.save)).toEqual({ ...due(settled.save), crown: kept });
      expect(money(gone.save)).toEqual(money(forked.save));
      expect({ ...worldOf(gone.save), crown: undefined }).toEqual({ ...worldOf(forked.save), crown: undefined });
      expect((await fork.open()).save).toEqual(gone.save);
      compared++;
    }
    expect(compared).toBe(1);
  }, 400_000);

  it('the defence hands the Crown to that pair; forfeiting the rematch too moves it to another one; the ledger must match the Crown', async () => {
    const { a, c, snapshot } = await afterTitleCareer();
    const first = due(snapshot.save);
    expect([first.wait, first.taken]).toEqual([0, false]);
    let s = await begin(c, against(first.pair.name));
    expect(forfeitCrown(s.save)).toEqual({ to: 'taken', pair: first.pair.name });
    const before = s.save, taken = (await act(c, s, forfeitOf(s), start)).save, crown = worldOf(taken).crown!;
    expect(crown).toMatchObject({ holder: { id: first.pair.id }, lost: 1, run: 0, from: before.delta.matchSeq });
    expect(due(taken)).toMatchObject({ wait: 0, taken: true, pair: { id: first.pair.id } });
    expect(taken.ratingV1!.log.at(-1)).toMatchObject({ t: 'forfeit', kind: 'club', event: { call: first.pair.id } });
    expect(money(taken)).toEqual(money(before));
    expect((await career(a).open()).save).toEqual(taken);
    // The entry names the pair whose record in the Crown carries that loss; the Crown as it was before does not.
    const ledger = taken.ratingV1!, entry = ledger.log.at(-1)!;
    const withEvent = (event: unknown) => ({ ...taken, ratingV1: { ...ledger, log: [...ledger.log.slice(0, -1), { ...entry, event }] } as RatingV1 });
    expect(reads(c, withEvent({ call: 'n99' }))).toBe(false);
    expect(reads(c, withEvent({ call: 'x' }))).toBe(false);
    expect(reads(c, { ...taken, inc: (before as IncSave).inc } as CandidateSave)).toBe(false);

    // A start mark that hides the Crown from the set is not read.
    s = await begin(c, against(first.pair.name));
    expect(reads(c, { ...s.save, ratingV1: { ...s.save.ratingV1!, open: { ...s.save.ratingV1!.open!, event: null } } })).toBe(false);
    expect(forfeitCrown(s.save)).toMatchObject({ to: 'moved' });
    const named = forfeitCrown(s.save)!.pair, moved = (await act(c, s, forfeitOf(s), start)).save, after = worldOf(moved).crown!;
    expect(after.holder!.name).toBe(named);
    expect(after.holder!.id).not.toBe(first.pair.id);
    expect(after).toMatchObject({ lost: 0, past: first.pair.name, n: crown.n + 1, from: moved.delta.matchSeq + 2 });
    expect(due(moved)).toMatchObject({ wait: 2, taken: true });
    expect(money(moved)).toEqual(money(before));
    expect(moved.ratingV1!.log.filter(e => e.t === 'forfeit')).toHaveLength(2);
    expect((await career(a).open()).save).toEqual(moved);

    // While the new holder is on the way, a set of the list is not for the Crown.
    const row = listDue(moved.delta, worldOf(moved))!, listed = await begin(c, against(row.pair.name));
    expect(listed.save.ratingV1!.open!.event).toBeNull();
    expect(forfeitCrown(listed.save)).toBeUndefined();
    const left = (await act(c, listed, forfeitOf(listed), start)).save;
    expect(worldOf(left).crown).toEqual(after);
    expect((await career(a).open()).save).toEqual(left);
  }, 60_000);

  it('a set of the list while the Crown is still yours is not a defence and leaves it alone', async () => {
    const { a, c, snapshot } = await withCrown(save => ({ n: 0, from: save.delta.matchSeq + 2, run: 0, best: 0, met: {} }));
    const row = listDue(snapshot.save.delta, worldOf(snapshot.save))!;
    expect(courtPair(snapshot.save.delta, worldOf(snapshot.save), row.pair.name)).toEqual(row.pair);
    const started = await begin(c, against(row.pair.name));
    expect(started.save.ratingV1!.open!.event).toBeNull();
    expect(forfeitCrown(started.save)).toBeUndefined();
    const gone = (await act(c, started, forfeitOf(started), start)).save;
    expect(worldOf(gone).crown).toEqual(worldOf(snapshot.save).crown);
    expect((await career(a).open()).save).toEqual(gone);
  }, 60_000);
});
