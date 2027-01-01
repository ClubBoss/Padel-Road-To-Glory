import { beforeAll, describe, expect, it } from 'vitest';
import { careerOptions, newGame, playCareer } from '../../../scripts/economy-pilot/playable';
import { BASE_SEED } from '../../../scripts/economy-pilot/trace';
import { computeChecksum } from '../../adapters/storage/saveStorage';
import { RATING_TEST_DB_SUFFIX } from '../careerWorld/ratingTest';
import { incExtension, type IncSave } from '../incrementalV02/extension';
import { CONVERGENCE_SCALE } from '../livePractice/sportingSetup';
import { CUP_GATE } from '../longTerm/rankedCup';
import { worldPairs } from '../longTerm/callPair';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { canPlayChampion, DELTA_ARENA_EVENTS, deltaTourUnlocked } from '../w19/deltaEngine';
import type { Crown } from '../careerWorld/crown';
import { MemoryAuthority } from './authority';
import { CandidateCareer, type CandidateAction, type CandidateSnapshot } from './candidateCareer';
import { CANDIDATE_SLOT, encodeCandidate, type CandidateSave } from './candidateSave';
import { careerFiles } from './careerFile';
import { preparedLiveSetup } from './deltaAdapter';
import { LiveMatchRecorder } from './record';
import { freshRating, ratingAfter, recordRatedMatch, type RatingV1 } from './ratingLedger';
import { forfeitEnds, forfeitRatedSet } from './ratedSave';

const start = Date.UTC(2026, 11, 28, 8);
const empty = () => ({ length: 0, key: () => null, getItem: () => null, setItem: () => {}, removeItem: () => {} });

/** The profile a new ordinary career of the player build gets, with or without the rating TEST. */
const career = (a: MemoryAuthority, rated = true) => new CandidateCareer(a, true, true,
  incExtension('phase2-200', 2, 'rpg3', true, true, true, false, true, false, true, false, true, true), true, false, {
    ...careerOptions, economyPilot: true, incremental3: true, upgradeTarget: 2, a633Career: 2, clubRevisit: true, premiumJourney: 3, controlJourney: true,
    visionLongTerm: 7, rankedRosterPolicy: 2, partnerGrowthV1: 1, unifiedPremiumTestV1: 1, unifiedCareerWorldV1: 1, club4ChangeoverV1: 1, racketRolesV1: 1,
    rarityOverlapV1: 1, worldDrawV1: 1, regionalRotationV1: 1, manualServiceCareer: 6, clubSeasonV1: 1, rarityPoolFreshV1: 1, taskRewardsFreshV1: 1,
    sportMasteryFreshV1: 1,
    // The rating TEST carries the W61 win-only tournament law.
    ...(rated ? { arenaWinTourTestV1: 1 as const, ratingTestV1: 1 as const } : {}),
  });

type Ready = { snapshot: CandidateSnapshot; reservation: number };
async function act(c: CandidateCareer, snapshot: CandidateSnapshot, action: CandidateAction, at?: number): Promise<CandidateSnapshot> {
  const result = await c.writeSnapshot(snapshot, action, at);
  if (result.status !== 'applied') throw new Error(`${action.type}: ${result.status}`);
  return result.snapshot;
}
async function prepare(c: CandidateCareer, at: number): Promise<Ready> {
  const open = await c.open();
  const snapshot = await act(c, open, { type: 'prepare', args: [open.save.delta.cleared < 4 && canPlayChampion(open.save.delta), 'balanced', undefined, false] }, at);
  return { snapshot, reservation: snapshot.save.reservation! };
}
const setupOf = (save: CandidateSave) => preparedLiveSetup(save.delta, save.rpg)!;
const recorderOf = (save: CandidateSave) => new LiveMatchRecorder(setupOf(save), CONVERGENCE_SCALE);
function points(recorder: LiveMatchRecorder, n = Infinity) {
  for (let i = 0; i < n && !recorder.finished; i++) { const p = recorder.newPoint(); while (!p.result && recorder.withinBudget(p)) p.step(null, null); recorder.complete(p); }
}
/** A whole set on court, started and settled the way the screen does it. */
async function playSet(c: CandidateCareer, at: number) {
  const ready = await prepare(c, at);
  const started = await act(c, ready.snapshot, { type: 'rated-start', reservation: ready.reservation }, at);
  const recorder = recorderOf(started.save); points(recorder);
  const record = recorder.build();
  expect(await c.write(started, { type: 'checkpoint', checkpoint: recorder.checkpoint(), finished: record })).toBe('applied');
  expect((await c.settle(record, ready.reservation, at)).status).toBe('applied');
  const settled = await c.open();
  expect((await c.settle(record, ready.reservation, at)).status).not.toBe('applied');
  expect((await c.open()).save.ratingV1).toEqual(settled.save.ratingV1);
  return { settled, won: record.setup && settled.save.delta.archive!.economyPilotHistory!.wins.at(-1) === '1' };
}
const money = (s: CandidateSave) => ({ seq: s.delta.matchSeq, wins: s.delta.wins, athlete: s.delta.athlete, earned: s.rpg?.earnedSets, archive: s.delta.archive, last: s.delta.last });

describe('unified rating TEST: one earned rating from genuine results', () => {
  it('a new rated career starts at 0; other careers have no ledger and the two never open each other', async () => {
    const a = new MemoryAuthority(), fresh = (await career(a).open(start)).save;
    expect(fresh.ratingV1).toEqual(freshRating());
    const plain = new MemoryAuthority(), other = (await career(plain, false).open(start)).save;
    expect(other.ratingV1).toBeUndefined();
    const rated = (await a.read(CANDIDATE_SLOT))!.payload, ordinary = (await plain.read(CANDIDATE_SLOT))!.payload;
    expect(career(a, false).readForeign(rated)).toBeNull();
    expect(career(a).readForeign(ordinary)).toBeNull();
    expect(career(a).readForeign(rated)).not.toBeNull();
    await expect(career(plain).open(start)).rejects.toThrow();
  });

  it('records +6 for a won and −2 for a lost court set, once each, floor 0', async () => {
    const c = career(new MemoryAuthority()); await c.open(start);
    let rating = 0; const seen = new Set<boolean>();
    for (let i = 0; i < 12 && !(i >= 4 && seen.size === 2); i++) {
      const { settled, won } = await playSet(c, start + i * 3_600_000);
      seen.add(won);
      const ledger = settled.save.ratingV1!, next = ratingAfter(rating, won);
      expect(ledger.open).toBeUndefined();
      expect(ledger.log).toHaveLength(i + 1);
      expect(ledger.log.at(-1)).toMatchObject({ t: 'match', seq: i + 1, won, ...next, matchId: settled.save.rpg!.earnedSets.at(-1) });
      expect(ledger.rating).toBe(rating = next.rating);
    }
    expect(seen).toEqual(new Set([true, false]));
  }, 200_000);

  it('cancelling before the first playable moment is free; after it the set cannot be cancelled', async () => {
    const c = career(new MemoryAuthority()); await c.open(start);
    const first = await prepare(c, start);
    const cancelled = await act(c, first.snapshot, { type: 'discard' }, start);
    expect(cancelled.save.delta.draft).toBeNull();
    expect(cancelled.save.ratingV1).toEqual(freshRating());
    const second = await prepare(c, start);
    const started = await act(c, second.snapshot, { type: 'rated-start', reservation: second.reservation }, start);
    expect(started.save.ratingV1!.open).toMatchObject({ reservation: second.reservation, seq: 1 });
    expect(await c.write(started, { type: 'discard' })).toBe('rejected');
    expect(await c.write(started, { type: 'canonical' })).toBe('rejected');
    expect(await c.write(started, { type: 'rated-start', reservation: second.reservation })).toBe('rejected');
    expect((await c.open()).save).toEqual(started.save);
  });

  it('a checkpoint is refused for a rated set that has no start mark', async () => {
    const c = career(new MemoryAuthority()); await c.open(start);
    const ready = await prepare(c, start), recorder = recorderOf(ready.snapshot.save); points(recorder, 1);
    expect(await c.write(ready.snapshot, { type: 'checkpoint', checkpoint: recorder.checkpoint() })).toBe('rejected');
  });

  it('close and reopen resume the same reservation, setup and checkpoint, and cost nothing', async () => {
    const a = new MemoryAuthority(), c = career(a); await c.open(start);
    const ready = await prepare(c, start);
    const started = await act(c, ready.snapshot, { type: 'rated-start', reservation: ready.reservation }, start);
    const recorder = recorderOf(started.save); points(recorder, 3);
    expect(await c.write(started, { type: 'checkpoint', checkpoint: recorder.checkpoint() })).toBe('applied');
    const again = await career(a).open(start + 86_400_000);
    expect(again.save.reservation).toBe(ready.reservation);
    expect(again.save.ratingV1).toEqual(started.save.ratingV1);
    expect(setupOf(again.save)).toEqual(setupOf(started.save));
    expect(again.save.interrupted!.checkpoint).toEqual(recorder.checkpoint());
    expect(await career(a).write(again, { type: 'discard' })).toBe('rejected');
  });

  it('a confirmed forfeit is one loss and no match; a second confirmation changes nothing', async () => {
    const a = new MemoryAuthority(), c = career(a); await c.open(start);
    // Earn some rating first, so that the loss is visible above the floor.
    let won = false, sets = 0;
    while (!won && sets < 12) won = (await playSet(c, start + sets++ * 3_600_000)).won;
    expect(won).toBe(true);
    const at = start + sets * 3_600_000, before = (await c.open()).save;
    const ready = await prepare(c, at), seed = setupOf(ready.snapshot.save);
    const started = await act(c, ready.snapshot, { type: 'rated-start', reservation: ready.reservation }, at);
    const recorder = recorderOf(started.save); points(recorder, 2); expect(recorder.finished).toBe(false);
    expect(await c.write(started, { type: 'checkpoint', checkpoint: recorder.checkpoint() })).toBe('applied');
    const mid = await c.open();
    expect(await c.write(mid, { type: 'rated-forfeit', reservation: ready.reservation + 1 })).toBe('rejected');
    const gone = await act(c, mid, { type: 'rated-forfeit', reservation: ready.reservation }, at);
    const rating = before.ratingV1!.rating;
    expect(gone.save.ratingV1!.rating).toBe(rating - 2);
    expect(gone.save.ratingV1!.log.at(-1)).toEqual({ t: 'forfeit', seq: sets + 1, kind: started.save.ratingV1!.open!.kind, rival: started.save.ratingV1!.open!.rival, change: -2, rating: rating - 2 });
    expect(gone.save.delta.draft).toBeNull();
    expect(gone.save.reservation).toBeNull();
    expect(gone.save.interrupted).toBeNull();
    expect(money(gone.save)).toEqual(money(before));
    // Neither the same tap again, nor an old screen, nor the finished record of the forfeited set counts a second time.
    expect(await c.write(gone, { type: 'rated-forfeit', reservation: ready.reservation })).toBe('rejected');
    expect(await c.write(mid, { type: 'rated-forfeit', reservation: ready.reservation })).not.toBe('applied');
    points(recorder);
    expect((await c.settle(recorder.build(), ready.reservation, at)).status).not.toBe('applied');
    expect((await c.open()).save.ratingV1).toEqual(gone.save.ratingV1);
    // The next preparation of the same set is the same set: forfeiting buys no new draw.
    const replay = await prepare(c, at);
    expect(setupOf(replay.snapshot.save)).toEqual(seed);
    // And playing it then adds its real result after the forfeit.
    const next = await act(c, replay.snapshot, { type: 'discard' }, at);
    const { settled } = await playSet(c, at);
    expect(next.save.ratingV1).toEqual(gone.save.ratingV1);
    expect(settled.save.ratingV1!.log.slice(-2).map(e => [e.t, e.seq])).toEqual([['forfeit', sets + 1], ['match', sets + 1]]);
  }, 200_000);

  it('a finished record cannot be forfeited: it is a real result', async () => {
    const c = career(new MemoryAuthority()); await c.open(start);
    const ready = await prepare(c, start);
    const started = await act(c, ready.snapshot, { type: 'rated-start', reservation: ready.reservation }, start);
    const recorder = recorderOf(started.save); points(recorder);
    expect(await c.write(started, { type: 'checkpoint', checkpoint: recorder.checkpoint(), finished: recorder.build() })).toBe('applied');
    expect(await c.write(await c.open(), { type: 'rated-forfeit', reservation: ready.reservation })).toBe('rejected');
  }, 60_000);

  it('a ledger that does not match the career is not read', async () => {
    const a = new MemoryAuthority(), c = career(a); await c.open(start);
    await playSet(c, start);
    const save = (await c.open()).save, ledger = save.ratingV1!;
    const reads = (ratingV1: unknown) => c.readForeign(encodeCandidate({ ...save, ratingV1 } as CandidateSave)) !== null;
    expect(reads(ledger)).toBe(true);
    expect(reads({ ...ledger, rating: ledger.rating + 6 })).toBe(false);
    expect(reads({ ...ledger, log: [] })).toBe(false);
    expect(reads(freshRating())).toBe(false);
    expect(reads({ ...ledger, log: [...ledger.log, ...ledger.log] })).toBe(false);
    expect(reads({ ...ledger, log: [{ ...ledger.log[0]!, matchId: 'forged' }] })).toBe(false);
    expect(reads({ ...ledger, open: { reservation: 1, seq: 2, kind: 'club', rival: 'x' } })).toBe(false);
    expect(reads(undefined)).toBe(false);
  }, 60_000);

  it('copies stay in their own profile, and no older copy undoes a started set', async () => {
    const a = new MemoryAuthority(), c = career(a); await c.open(start);
    const plain = new MemoryAuthority(), p = career(plain, false); await p.open(start);
    const db = 'career' + RATING_TEST_DB_SUFFIX;
    const rated = careerFiles(c, db, 'test', () => {}, empty), ordinary = careerFiles(p, 'career', 'test', () => {}, empty);
    const copy = await rated.save(), usual = await ordinary.save();
    expect(copy.name.startsWith('padel-rating-test-')).toBe(true);
    expect(JSON.parse(copy.text).kind).toBe('padel-rating-test-career');
    expect(rated.read(usual.text)).toEqual({ problem: 'foreign' });
    expect(ordinary.read(copy.text)).toEqual({ problem: 'foreign' });
    // A file relabelled by hand is still refused by what is inside it.
    expect(rated.read(usual.text.replace('"padel-career"', '"padel-rating-test-career"'))).toHaveProperty('problem');
    expect(ordinary.read(copy.text.replace('"padel-rating-test-career"', '"padel-career"'))).toHaveProperty('problem');
    const found = rated.read(copy.text); if ('problem' in found) throw new Error(found.problem);
    const ready = await prepare(c, start);
    await act(c, ready.snapshot, { type: 'rated-start', reservation: ready.reservation }, start);
    const row = await a.read(CANDIDATE_SLOT);
    expect(await rated.restore(found)).toBe(false);
    expect(await a.read(CANDIDATE_SLOT)).toEqual(row);
    await act(c, await c.open(), { type: 'rated-forfeit', reservation: ready.reservation }, start);
    expect(await rated.restore(found)).toBe(true);
  });
});

describe('unified rating TEST: a forfeited Arena cup set ends the tour run, as a lost one does', () => {
  /** A prepared cup set of an open run. The state is set by hand: a career needs about 150 court sets to reach a tour. */
  const onTour = async (rounds: readonly { event: 'glass' | 'overhead'; tactic: 'balanced'; seq: number }[]) => {
    const c = career(new MemoryAuthority()), fresh = (await c.open(start)).save;
    return { ...fresh, reservation: 3,
      ratingV1: { v: 1, rating: 6, log: [], open: { reservation: 3, seq: 1, kind: 'tour', rival: 'pair' } },
      delta: { ...fresh.delta, localWins: 2, tour: { completed: { styles: 1, mastery: 0 }, active: { format: 'styles', rounds } },
        draft: { arenaEvent: 'glass', champion: true, rivalName: 'pair' } } } as unknown as CandidateSave;
  };
  it('drops the run and the qualifying count, keeps completed tours', async () => {
    const save = await onTour([]);
    expect(forfeitEnds(save)).toBe('Tour run');
    const gone = forfeitRatedSet(save, 3)!;
    expect(gone.delta.tour).toEqual({ completed: { styles: 1, mastery: 0 } });
    expect(gone.delta.localWins).toBe(0);
    expect(gone.ratingV1).toMatchObject({ rating: 4, log: [{ t: 'forfeit', kind: 'tour', change: -2 }] });
  });
  it('leaves the run alone when the open run does not need that cup', async () => {
    const save = await onTour([{ event: 'glass', tactic: 'balanced', seq: 1 }]);
    expect(forfeitEnds(save)).toBeUndefined();
    const gone = forfeitRatedSet(save, 3)!;
    expect(gone.delta.tour).toEqual(save.delta.tour);
    expect(gone.delta.localWins).toBe(2);
  });
  /** About 150 real court sets and four minutes, so not part of the ordinary run: PADEL_RATING_LONG=1. */
  it.runIf(Boolean(process.env.PADEL_RATING_LONG))('forfeits a real tour set; the last signed result may differ only by that reset', async () => {
    const a = new MemoryAuthority(), c = career(a);
    let save = (await c.open(start)).save, clock = 0;
    const play = async (action: CandidateAction) => {
      const at = start + ++clock * 3_600_000, ready = await act(c, await c.open(), action, at), reservation = ready.save.reservation!;
      const started = await act(c, ready, { type: 'rated-start', reservation }, at), recorder = recorderOf(started.save);
      points(recorder);
      const record = recorder.build();
      expect(await c.write(started, { type: 'checkpoint', checkpoint: recorder.checkpoint(), finished: record })).toBe('applied');
      expect((await c.settle(record, reservation, at)).status).toBe('applied');
      return (await c.open()).save;
    };
    const ordinary: CandidateAction = { type: 'prepare', args: [false, 'balanced', undefined, false, FRONTIERS.at(-1)!.ordinaryRivals[0]!.name], postCrownLive: true };
    for (let i = 0; i < 600 && !deltaTourUnlocked(save.delta); i++) {
      const d = save.delta, missing = DELTA_ARENA_EVENTS.find(e => !d.arenaMedals?.includes(e));
      save = await play(d.cleared < FRONTIERS.length ? { type: 'prepare', args: [canPlayChampion(d), 'balanced', undefined, false] }
        : canPlayChampion(d) && missing ? { type: 'prepare', args: [true, 'balanced', missing, false], lateLive: true } : ordinary);
    }
    expect(deltaTourUnlocked(save.delta)).toBe(true);
    while (save.delta.localWins < 2) save = await play(ordinary);
    let s = await act(c, await c.open(), { type: 'startTour', format: 'styles' });
    s = await act(c, s, { type: 'prepare', args: [true, 'balanced', 'glass', false], lateLive: true });
    s = await act(c, s, { type: 'rated-start', reservation: s.save.reservation! });
    expect(forfeitEnds(s.save)).toBe('Tour run');
    const before = s.save;
    const gone = (await act(c, s, { type: 'rated-forfeit', reservation: before.reservation! })).save;
    expect(gone.delta.tour!.active).toBeUndefined();
    expect(gone.delta.localWins).toBe(0);
    expect(gone.ratingV1!.log.at(-1)).toMatchObject({ t: 'forfeit', kind: 'tour' });
    expect((await career(a).open()).save).toEqual(gone);
    expect(gone.result?.source).toBe('live');
    const reads = (localWins: number, ratingV1 = gone.ratingV1!) => c.readForeign(encodeCandidate({ ...gone, ratingV1, delta: { ...gone.delta, localWins } })) !== null;
    expect(reads(0)).toBe(true);
    const { open: _, ...withoutForfeit } = before.ratingV1!;
    expect(reads(0, withoutForfeit)).toBe(false);
    expect(reads(before.delta.localWins + 1)).toBe(false);
    expect((await play(ordinary)).ratingV1!.log.at(-1)!.t).toBe('match');
  }, 900_000);
});

describe('unified rating TEST: a forfeited cup leg ends the cup run', () => {
  let later: IncSave, id: string;
  beforeAll(async () => {
    const saves: IncSave[] = [];
    await playCareer(BASE_SEED, 'returning', 'rpg3', 60, 'mixed', s => { saves.push(s); }, Array.from({ length: 60 }, (_, i) => i + 1), .6, 'top', undefined, false, 2, true, false,
      { reputation: true, projects: true, world: true, unified: true });
    later = saves.filter(s => s.delta.cleared === FRONTIERS.length && !s.delta.tour?.active && !canPlayChampion(s.delta)).at(-1)!; id = String(later.delta.athlete.createdAtMs);
  }, 120_000);

  /** That career with the Open Cup unlocked and the ledger its own sets would have written. */
  const cupCareer = (): CandidateSave => {
    const won = CUP_GATE.open, pairs = worldPairs(id);
    const met: Crown['met'] = Object.fromEntries(Array.from({ length: won }, (_, i) => [pairs[i]!.id, [1, 0, i, pairs[i]!.style, 'balanced'] as const]));
    const crown: Crown = { n: won, from: later.delta.matchSeq + 2, run: won, best: won, met };
    let ledger: RatingV1 = freshRating();
    later.rpg!.earnedSets.forEach((matchId, i) => {
      if (!matchId.startsWith('quick:')) ledger = recordRatedMatch(ledger, { seq: i + 1, matchId, kind: 'club', rival: 'earlier pair', won: later.delta.archive!.economyPilotHistory!.wins[i] === '1' });
    });
    return { ...later, ratingV1: ledger, inc: { ...later.inc!, world: { ...later.inc!.world!, crown } } } as CandidateSave;
  };

  it('loses rating once, closes the run with its played legs and makes no cup result', async () => {
    const a = new MemoryAuthority(), save = cupCareer();
    await a.adopt(CANDIDATE_SLOT, encodeCandidate(save));
    const base = newGame(a, 'rpg3', false, false, 2, true, true, true, true);
    const c = new CandidateCareer(a, true, true, base['extension'], true, false, { ...base['outcomes'], ratingTestV1: 1 });
    const open = await c.open(BASE_SEED);
    expect(computeChecksum(JSON.stringify(open.save.ratingV1))).toBe(computeChecksum(JSON.stringify(save.ratingV1)));
    const cup = await act(c, open, { type: 'ranked-cup-start' });
    const ordinal = cup.save.rankedCupV1!.active!.ordinal;
    const ready = await act(c, cup, { type: 'prepare-ranked-cup', ordinal, leg: 0, plan: 'balanced' });
    const started = await act(c, ready, { type: 'rated-start', reservation: ready.save.reservation! });
    expect(started.save.ratingV1!.open!.kind).toBe('cup');
    // The ordinary Abandon is not a way around a started leg.
    expect(await c.write(started, { type: 'ranked-cup-cancel', ordinal })).toBe('rejected');
    const gone = await act(c, started, { type: 'rated-forfeit', reservation: ready.save.reservation! });
    expect(gone.save.rankedCupV1!.active).toBeUndefined();
    expect(gone.save.rankedCupV1!.cancelled.at(-1)).toMatchObject({ ordinal, legs: [] });
    expect(gone.save.rankedCupV1!.completed).toEqual(cup.save.rankedCupV1!.completed);
    expect(gone.save.ratingV1!.rating).toBe(Math.max(0, save.ratingV1!.rating - 2));
    expect(money(gone.save)).toEqual(money(cup.save));
    expect((await c.open()).save).toEqual(gone.save);
  }, 60_000);
});
