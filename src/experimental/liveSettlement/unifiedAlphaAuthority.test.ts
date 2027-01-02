import { describe, expect, it } from 'vitest';
import { newGame, type TestMarks } from '../../../scripts/economy-pilot/playable';
import { CONVERGENCE_SCALE } from '../livePractice/sportingSetup';
import { ALPHA_TEST_BACKUP_KIND, ALPHA_TEST_DB_SUFFIX } from '../careerWorld/alphaTest';
import { ROAD_DB_SUFFIX, ROAD_TITLE_AT, roadDraw, roadNext, type RoadV1 } from '../longTerm/preCrownRoad';
import { ROAD_FIELDS } from '../longTerm/roadFields';
import type { DeltaMatchDraft, DeltaState } from '../w19/deltaEngine';
import { claimedMasteryCopies } from '../bplus/manualMerge';
import { mantelSeenKey } from '../careerWorld/arenaWinTourTest';
import { careerNoteKey } from '../careerWorld/careerChoice';
import { returnSnapshotKey } from '../waveX2/returnSummary';
import { MemoryAuthority } from './authority';
import type { CandidateAction, CandidateCareer, CandidateSnapshot } from './candidateCareer';
import { CANDIDATE_SLOT, encodeCandidate, type CandidateSave } from './candidateSave';
import { careerFiles } from './careerFile';
import { depthLawOf, preparedLiveSetup } from './deltaAdapter';
import { ATHLETE_INTEGRATION_KERNEL, LiveMatchRecorder } from './record';
import { forfeitEnds, forfeitMeter, ratingStakesOf } from './ratedSave';
import { foeStrength, type RatingEntry, type RatingV1 } from './ratingLedger';
import { ratingStep } from './ratingLaws';

const start = Date.UTC(2026, 11, 28, 8), HOUR = 3_600_000;
/** The fresh ordinary career of the player build, with the marks of one isolated TEST. */
const profile = (a: MemoryAuthority, marks: TestMarks = {}) => newGame(a, 'rpg3', false, false, 2, true, true, true, true, false, true, false, false, false, true, { sportMasteryFreshV1: 1, ...marks });
const LAW = { arenaWinTourTestV1: 1 } as const, RATED = { ...LAW, ratingTestV1: 1 } as const, ROAD = { ...RATED, preCrownTestV1: 1 } as const;
const GEAR = { rarityPoolV1: 7, equipmentBalanceV1: 1 } as const, ATHLETE = { ...GEAR, skillWeb: 2 } as const;
const ALPHA = { ...ROAD, ...ATHLETE, unifiedAlphaTestV1: 1 } as const;
const alpha = (a: MemoryAuthority, marks: TestMarks = {}) => profile(a, { ...ALPHA, ...marks });
const payloadOf = async (a: MemoryAuthority) => (await a.read(CANDIDATE_SLOT))!;
const reads = (payload: string) => alpha(new MemoryAuthority()).readForeign(payload);

async function act(c: CandidateCareer, snapshot: CandidateSnapshot, action: CandidateAction, at = start): Promise<CandidateSnapshot> {
  const result = await c.writeSnapshot(snapshot, action, at);
  if (result.status !== 'applied') throw new Error(`${action.type}: ${result.status}`);
  return result.snapshot;
}
const roadSet: CandidateAction = { type: 'prepare', road: true, args: [false, 'balanced'] };
/** Enters the event that is due, prepares its next set and marks it started, as the court does before the first point. */
async function begin(c: CandidateCareer, at = start): Promise<CandidateSnapshot> {
  let open = await c.open();
  const { delta, ratingV1 } = open.save;
  if (!delta.roadV1!.active) open = await act(c, open, { type: 'road-enter', event: ratingV1!.rating >= ROAD_TITLE_AT[delta.cleared]! ? 'title' : 'open' }, at);
  const ready = await act(c, open, roadSet, at);
  return act(c, ready, { type: 'rated-start', reservation: ready.save.reservation! }, at);
}
/** An ordinary set against a regular pair of the club instead of a bracket set. */
async function beginOrdinary(c: CandidateCareer, pair: string, at: number): Promise<CandidateSnapshot> {
  const ready = await act(c, await c.open(), { type: 'prepare', args: [false, 'balanced', undefined, false, pair] }, at);
  return act(c, ready, { type: 'rated-start', reservation: ready.save.reservation! }, at);
}
async function play(c: CandidateCareer, at = start, ordinary?: string) {
  const started = ordinary ? await beginOrdinary(c, ordinary, at) : await begin(c, at), reservation = started.save.reservation!, next = roadNext(started.save.delta)!;
  const recorder = new LiveMatchRecorder(preparedLiveSetup(started.save.delta, started.save.rpg)!, CONVERGENCE_SCALE);
  while (!recorder.finished) { const p = recorder.newPoint(); while (!p.result && recorder.withinBudget(p)) p.step(null, null); recorder.complete(p); }
  const record = recorder.build();
  expect(await c.write(started, { type: 'checkpoint', checkpoint: recorder.checkpoint(), finished: record })).toBe('applied');
  expect((await c.settle(record, reservation, at)).status).toBe('applied');
  return { started, next, record, reservation, settled: await c.open() };
}
/** Everything a set can pay or count. */
const earned = ({ delta, rpg, ratingV1, ...save }: CandidateSave) => ({ cash: delta.athlete.economy.cashCents, pp: delta.archive!.ppHalf, cases: delta.archive!.cases.length, owned: delta.archive!.owned,
  taskPP: delta.archive!.taskPPV1, daily: delta.archive!.dailyWinsV1, copies: [...claimedMasteryCopies(delta.archive!)], sets: delta.matchSeq, cleared: delta.cleared, road: delta.roadV1,
  xp: rpg!.xp, skills: rpg!.skillWebV1, rating: ratingV1, world: (save as { inc?: { world?: unknown } }).inc?.world });

describe('Long world ladder isolated TEST', () => {
  it('new law opens no old profile, cannot select world opponents before Arena, settles real first round once',async()=>{
    const a=new MemoryAuthority(),c=alpha(a,{ratingLaw:'world-long-ladder'}),fresh=await c.open(start);
    expect(fresh.save.ratingV1?.law).toBe('world-long-ladder');
    for(const law of ['hybrid','world-ladder'] as const){const other=alpha(new MemoryAuthority(),{ratingLaw:law});const row=await other.open(start);expect(c.readForeign(row.row.payload)).toBeFalsy();expect(other.readForeign(fresh.row.payload)).toBeFalsy();}
    expect(await c.write(fresh,{type:'prepare-rated-world',pairId:'n15',plan:'balanced'})).toBe('rejected');
    expect(await c.write(fresh,{type:'road-enter',event:'title'})).toBe('rejected');
    const played=await play(c),entry=played.settled.save.ratingV1!.log.at(-1)!;expect(entry.change).toBe(entry.t==='match'&&entry.won?ratingStakesOf(played.started.save)!.win:ratingStakesOf(played.started.save)!.loss);
    expect((await alpha(a,{ratingLaw:'world-long-ladder'}).open()).row).toEqual(played.settled.row);
    expect((await c.settle(played.record,played.reservation,start)).status).not.toBe('applied');
  },60_000);
});

describe('World rating ladder isolated TEST', () => {
  it('settles one actual round once; shows the same signed stakes; resumes reciprocally only in its own profile', async () => {
    const a=new MemoryAuthority(), c=alpha(a,{ratingLaw:'world-ladder'}), fresh=await c.open(start);
    expect(fresh.save.ratingV1?.law).toBe('world-ladder');
    expect(alpha(new MemoryAuthority()).readForeign(fresh.row.payload)).toBeFalsy();
    const ordinary=await alpha(new MemoryAuthority()).open(start);
    expect(c.readForeign(ordinary.row.payload)).toBeFalsy();
    const set=await play(c), stakes=ratingStakesOf(set.started.save)!, entry=set.settled.save.ratingV1!.log.at(-1)!;
    expect(stakes.reference).toBeDefined();
    expect(entry.change).toBe(entry.t==='match'&&entry.won?stakes.win:stakes.loss);
    expect(set.settled.save.delta.matchSeq).toBe(1);
    expect(set.settled.save.rpg?.earnedSets).toHaveLength(1);
    expect((await alpha(a,{ratingLaw:'world-ladder'}).open()).row).toEqual(set.settled.row);
    expect((await c.settle(set.record,set.reservation,start)).status).not.toBe('applied');
    expect((await c.open()).row).toEqual(set.settled.row);
  },60_000);
});

describe('Unified Alpha TEST: one isolated career', () => {
  it('is an eighth profile: no other career opens it, and it opens no other, in storage, backup or restore', async () => {
    const profiles: readonly (readonly [db: string, marks: TestMarks])[] = [['career', {}], ['career_arena_win_tour_test_v1', LAW], ['career_unified_rating_test_v1', RATED], ['career' + ROAD_DB_SUFFIX, ROAD],
      ['career_skill_web_test_v1', { skillWeb: 1 }], ['career_equipment_balance_test_v1', GEAR], ['career_athlete_integration_test_v1_equipment_balance_test_v1', ATHLETE], ['career' + ALPHA_TEST_DB_SUFFIX, ALPHA]];
    const stores = profiles.map(() => new MemoryAuthority()), games = profiles.map(([, marks], i) => profile(stores[i]!, marks));
    const snapshots = await Promise.all(games.map(game => game.open(start)));
    const empty = () => ({ length: 0, key: () => null, getItem: () => null, setItem: () => {}, removeItem: () => {} });
    const files = games.map((game, i) => careerFiles(game, profiles[i]![0], 'test', () => {}, empty)), copies = await Promise.all(files.map(file => file.save()));
    expect(new Set(copies.map(copy => JSON.parse(copy.text).kind)).size).toBe(8);
    expect(new Set(copies.map(copy => copy.name)).size).toBe(8);
    expect(JSON.parse(copies[7]!.text).kind).toBe(ALPHA_TEST_BACKUP_KIND);
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
      const payload = snapshots[j]!.row.payload, before = await payloadOf(stores[i]!);
      expect(Boolean(games[i]!.readForeign(payload)), `${i} <- ${j}`).toBe(i === j);
      expect('problem' in files[i]!.read(copies[j]!.text), `${i} file <- ${j}`).toBe(i !== j);
      // The label alone does not open it either.
      if (i !== j) expect(files[i]!.read(JSON.stringify({ ...JSON.parse(copies[j]!.text), kind: JSON.parse(copies[i]!.text).kind })), `${i} relabelled <- ${j}`).toHaveProperty('problem');
      expect((await games[i]!.restore(before.rev, payload)).ok, `${i} restore <- ${j}`).toBe(i === j);
      if (i !== j) expect(await payloadOf(stores[i]!)).toEqual(before);
    }
    // No part of it can be left out, and a rating law cannot be chosen outside it.
    for (const missing of ['skillWeb', 'equipmentBalanceV1', 'arenaWinTourTestV1', 'ratingTestV1', 'preCrownTestV1'] as const) expect(() => alpha(new MemoryAuthority(), { [missing]: undefined }), missing).toThrow();
    expect(() => profile(new MemoryAuthority(), { ...ROAD, ratingLaw: 'eased' })).toThrow('rating law');
    expect(() => profile(new MemoryAuthority(), { ...ROAD, roadField: 'even' })).toThrow('strength of the clubs');
  }, 60_000);

  it('keeps its own small notes on the phone', () => {
    const keys = (alphaMark: boolean, road: boolean) => [careerNoteKey('note', false, 0, false, false, true, road, alphaMark), mantelSeenKey(1, false, true, road, alphaMark), returnSnapshotKey('1', 'seen', false, true, road, alphaMark)];
    const own = keys(true, true), ordinary = [careerNoteKey('note', false, 0, false, false, false, false, false), mantelSeenKey(1, false, false, false, false), returnSnapshotKey('1', 'seen', false, false, false, false)];
    for (const [i, key] of own.entries()) for (const other of [keys(false, true), keys(false, false), ordinary]) expect(key).not.toBe(other[i]);
    expect(keys(true, false)).toEqual(own);
  });

  it('starts with every system and plays them in one signed set, with gear and a skill, across reloads', async () => {
    const a = new MemoryAuthority(), c = alpha(a), fresh = (await c.open(start)).save;
    expect(fresh.ratingV1).toMatchObject({ v: 4, profile: 'unified-alpha-test', law: 'hybrid', field: 'ladder', rating: 0, log: [] });
    expect(fresh.delta.roadV1).toEqual({ v: 1, field: 'ladder', entered: 0, opens: 0 });
    expect(fresh.delta.archive).toMatchObject({ rarityPoolV1: 7, equipmentBalanceV1: 1, sportMasteryEnrolledV1: 1, arenaWinTourTestV1: 1 });
    expect(fresh.rpg!.skillWebV1!.ranks).toEqual({});
    let last = await play(c), hour = 1;
    for (; !last.settled.save.delta.archive!.owned.length && hour < 12; hour++) last = await play(c, start + hour * HOUR);
    const item = last.settled.save.delta.archive!.owned[0]!;
    let now = await act(c, last.settled, { type: 'equip', model: item }, start + hour * HOUR);
    now = await act(c, now, { type: 'skill-web-buy', id: 'air_foundation', rank: 1 }, start + hour * HOUR);
    // A skill rank is bought once; the older talents do not exist here.
    expect(await c.write(now, { type: 'skill-web-buy', id: 'air_foundation', rank: 1 })).toBe('rejected');
    expect(await c.write(now, { type: 'allocate', axis: 'power' })).toBe('rejected');
    const set = await play(c, start + ++hour * HOUR), entry = set.settled.save.ratingV1!.log.at(-1)!;
    expect(set.record.kernelVersion).toBe(ATHLETE_INTEGRATION_KERNEL);
    expect(set.record.setup).toMatchObject({ athleteIntegrationV1: 1, equipmentBalanceV1: 1, skillWebV1: { ranks: { air_foundation: 1 } }, rivalName: set.next.name });
    expect(set.record.setup.unifiedKitV1!.some(i => i.id === item)).toBe(true);
    expect(entry).toMatchObject({ t: 'match', rival: set.next.name, foe: foeStrength(set.started.save.delta.draft!.rivalAxes) });
    // A new tab, a reload and a backup show the same career, byte for byte.
    expect((await alpha(a).open()).row).toEqual(set.settled.row);
    expect(encodeCandidate(reads(set.settled.row.payload)!)).toBe(set.settled.row.payload);
  }, 120_000);

  it('pays a finished set once: the same record, a stale tab and a reload add nothing', async () => {
    const a = new MemoryAuthority(), c = alpha(a); await c.open(start);
    for (let n = 0; n < 6; n++) {
      const other = alpha(a), stale = await other.open(), set = await play(c, start + n * HOUR), paid = earned(set.settled.save);
      expect((await c.settle(set.record, set.reservation, start + n * HOUR)).status).not.toBe('applied');
      expect((await alpha(a).settle(set.record, set.reservation, start + n * HOUR)).status).not.toBe('applied');
      expect(await other.write(stale, { type: 'road-enter', event: 'open' })).not.toBe('applied');
      expect(earned((await alpha(a).open()).save)).toEqual(paid);
      // The rating moved once, by the law, and a set is in the ledger exactly once.
      const log = set.settled.save.ratingV1!.log;
      expect(log.map(e => e.seq)).toEqual(Array.from({ length: n + 1 }, (_, i) => i + 1));
      expect(new Set(set.settled.save.rpg!.earnedSets).size).toBe(n + 1);
    }
  }, 120_000);

  it('a bracket is fixed in advance, survives a reload and a forfeit, and accepts no invented result', async () => {
    const a = new MemoryAuthority(), c = alpha(a); await c.open(start);
    const started = await begin(c), run = started.save.delta.roadV1!.active!, seats = roadDraw(started.save.delta, run), rival = roadNext(started.save.delta)!.name;
    expect(new Set(seats.map(s => s.name)).size).toBe(seats.length);
    expect((await alpha(a).open()).save.delta.draft).toEqual(started.save.delta.draft);
    const open = started.save.ratingV1!.open!, before = earned(started.save);
    expect(open.foe).toBe(foeStrength(started.save.delta.draft!.rivalAxes));
    // Inside a started set nothing about the athlete can change.
    expect(await c.write(started, { type: 'skill-web-buy', id: 'air_foundation', rank: 1 })).toBe('rejected');
    // The player is told what ends, in the words of the road: the old title meter opens nothing here.
    expect(forfeitEnds(started.save)).toBe('Open');
    expect(forfeitMeter({ ...started.save, delta: { ...started.save.delta, clubRatingV1: { ...started.save.delta.clubRatingV1!, points: 6 } } })).toBeUndefined();
    const out = await act(c, started, { type: 'rated-forfeit', reservation: open.reservation, setup: open.setup });
    expect(out.save.ratingV1).toMatchObject({ rating: 0, log: [{ t: 'forfeit', foe: open.foe, ...ratingStep('hybrid', 0, 'forfeit', open.foe!, 'ladder') }] });
    const { road: _r, rating: _a, ...kept } = before, { road: _r2, rating: _a2, ...left } = earned(out.save);
    expect(left).toEqual(kept);
    const again = await begin(c);
    expect(again.save.delta.roadV1!.active!.edition).toBe(run.edition + 1);
    expect(roadNext(again.save.delta)!.name).toBe(rival);
    expect(roadDraw(again.save.delta, again.save.delta.roadV1!.active!)).toEqual(seats);

    const edited = (edit: (d: DeltaState) => DeltaState) => reads(encodeCandidate({ ...again.save, delta: edit(again.save.delta) }));
    const draft = again.save.delta.draft!, road = again.save.delta.roadV1! as RoadV1;
    expect(edited(d => d)).not.toBeNull();
    expect(edited(d => ({ ...d, draft: { ...draft, rivalAxes: { power: 1, agility: 1, control: 1 } } }))).toBeNull();
    expect(edited(d => ({ ...d, draft: null, roadV1: { ...road, active: { ...road.active!, wins: [1] } } }))).toBeNull();
    expect(edited(d => ({ ...d, draft: null, cleared: 1, titles: 1 }))).toBeNull();
    const weaker = { ...again.save, ratingV1: { ...again.save.ratingV1!, open: { ...again.save.ratingV1!.open!, foe: 40 } } };
    expect(reads(encodeCandidate(weaker))).toBeNull();
  }, 120_000);

  it('keeps the strength and the round of every set, old ones too: no entry can be made worth more', async () => {
    const c = alpha(new MemoryAuthority()); await c.open(start);
    let { save } = (await play(c)).settled;
    // A forfeit, an ordinary set against a regular pair, and bracket sets again.
    const left = await begin(c, start + HOUR), open = left.save.ratingV1!.open!;
    await act(c, left, { type: 'rated-forfeit', reservation: open.reservation, setup: open.setup }, start + HOUR);
    await play(c, start + 2 * HOUR, 'Mia & Leo');
    for (let n = 3; n < 6; n++) save = (await play(c, start + n * HOUR)).settled.save;
    const ledger = save.ratingV1!, read = (x: RatingV1) => c.readForeign(encodeCandidate({ ...save, ratingV1: x }));
    expect(ledger.log.map(e => e.t)).toEqual(['match', 'forfeit', 'match', 'match', 'match', 'match']);
    expect(ledger.log[2]).toMatchObject({ rival: 'Mia & Leo', road: null, foe: 12 });
    /** The ledger with one entry changed and every later rating worked out again, so that only the binding can refuse it. */
    const rewritten = (at: number, edit: Partial<RatingEntry>): RatingV1 => {
      let rating = 0;
      const log = ledger.log.map((entry, i) => {
        const next = { ...entry, ...(i === at ? edit : {}) } as RatingEntry, step = ratingStep('hybrid', rating, next.t === 'forfeit' ? 'forfeit' : next.won ? 'won' : 'lost', next.foe!, 'ladder');
        rating = step.rating;
        return { ...next, ...step };
      });
      return { ...ledger, rating, log };
    };
    expect(read(rewritten(0, {}))).not.toBeNull();
    for (const [i, entry] of ledger.log.entries()) {
      for (const foe of [entry.foe! - 3, entry.foe! + 1, 62]) expect(read(rewritten(i, { foe })), `${i} strength ${foe}`).toBeNull();
      expect(read(rewritten(i, { rival: entry.rival === 'Inez & Dani' ? 'Nora & Sam' : 'Inez & Dani' })), `${i} pair`).toBeNull();
      expect(read(rewritten(i, { road: entry.road ? null : { kind: 'open', edition: 2, round: 0 } })), `${i} round`).toBeNull();
    }
    expect(read({ ...ledger, law: 'fixed' })).toBeNull();
    expect(read({ ...ledger, field: 'even' })).toBeNull();
    expect(c.readForeign(encodeCandidate({ ...save, delta: { ...save.delta, roadV1: { ...save.delta.roadV1!, field: 'card' } } }))).toBeNull();
  }, 120_000);

  it('a stronger club is in the frozen set itself, by club and pair, and never by the athlete', () => {
    const own = (chapter: number, set: object, athlete = {}) => depthLawOf({ cleared: chapter, roadV1: { v: 1, field: 'ladder', entered: 1, opens: 0 }, ...athlete } as DeltaState, undefined, set as DeltaMatchDraft).rise;
    for (let chapter = 0; chapter < 4; chapter++) {
      const pair = own(chapter, {}), champion = own(chapter, { roadGameV1: { foe: { id: 'champion' } } }), final = own(chapter, { champion: true });
      expect([pair, champion, final]).toEqual([ROAD_FIELDS.ladder.pair[chapter], ROAD_FIELDS.ladder.champion[chapter], ROAD_FIELDS.ladder.final[chapter]]);
      expect(own(chapter, {}, { matchSeq: 500, wins: 400, titles: 3 })).toBe(pair);
    }
    expect(own(3, {}, { roadV1: { v: 1, entered: 1, opens: 0 } })).toBe(0);
    expect(own(3, {}, { roadV1: undefined })).toBe(0);
  });
});
