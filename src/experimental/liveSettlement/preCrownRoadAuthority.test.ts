import { describe, expect, it } from 'vitest';
import { careerOptions } from '../../../scripts/economy-pilot/playable';
import { incExtension } from '../incrementalV02/extension';
import { CONVERGENCE_SCALE } from '../livePractice/sportingSetup';
import { ROAD_TITLE_AT, ROAD_DB_SUFFIX, roadNext, roadRounds } from '../longTerm/preCrownRoad';
import { canPlayChampion, type DeltaState } from '../w19/deltaEngine';
import { MemoryAuthority } from './authority';
import { CandidateCareer, type CandidateAction, type CandidateSnapshot } from './candidateCareer';
import { CANDIDATE_SLOT, encodeCandidate, type CandidateSave } from './candidateSave';
import { preparedLiveSetup } from './deltaAdapter';
import { LiveMatchRecorder } from './record';
import { careerFiles } from './careerFile';
import { careerNoteKey } from '../careerWorld/careerChoice';
import { mantelSeenKey } from '../careerWorld/arenaWinTourTest';
import { returnSnapshotKey } from '../waveX2/returnSummary';

const start = Date.UTC(2026, 11, 28, 8);

/** The profile a new ordinary career of the player build gets, with the W61 law, with or without the rating TEST. */
const profile = (a: MemoryAuthority, marks: { arenaWinTourTestV1?: 1; ratingTestV1?: 1; preCrownTestV1?: 1; skillWeb?: 1|2; equipmentBalanceV1?: 1 }) => new CandidateCareer(a, true, true,
  incExtension('phase2-200', 2, 'rpg3', true, true, true, false, true, false, true, false, true, true), true, false, {
    ...careerOptions, economyPilot: true, incremental3: true, upgradeTarget: 2, a633Career: 2, clubRevisit: true, premiumJourney: 3, controlJourney: true,
    visionLongTerm: 7, rankedRosterPolicy: 2, partnerGrowthV1: 1, unifiedPremiumTestV1: 1, unifiedCareerWorldV1: 1, club4ChangeoverV1: 1, racketRolesV1: 1,
    rarityOverlapV1: 1, worldDrawV1: 1, regionalRotationV1: 1, manualServiceCareer: 6, clubSeasonV1: 1, ...(marks.equipmentBalanceV1 ? {rarityPoolV1:7 as const,equipmentBalanceV1:1 as const}:{rarityPoolFreshV1:1 as const}), taskRewardsFreshV1: 1,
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
const payloadOf = async (a: MemoryAuthority) => (await a.read(CANDIDATE_SLOT))!;
const road = (a: MemoryAuthority) => profile(a, { arenaWinTourTestV1: 1, ratingTestV1: 1, preCrownTestV1: 1 });
const roadSet: CandidateAction = { type: 'prepare', road: true, args: [false, 'balanced'] };
const HOUR = 3_600_000;
const ROAD_ROUNDS = [0, 1, 2, 3].map(roadRounds);
/** The same save with its career state changed, encoded as the game would encode it. */
const edited = (save: CandidateSave, edit: (delta: DeltaState) => DeltaState) => encodeCandidate({ ...save, delta: edit(save.delta) });
/** Enters whatever is open to the career and plays its next bracket set on court. */
async function step(c: CandidateCareer, at: number) {
  let open = await c.open();
  if (!open.save.delta.roadV1!.active) {
    const title = open.save.ratingV1!.rating >= ROAD_TITLE_AT[open.save.delta.cleared]!;
    open = await act(c, open, { type: 'road-enter', event: title ? 'title' : 'open' }, at);
  }
  const next = roadNext(open.save.delta)!;
  const started = await begin(c, roadSet, at);
  return { next, started, ...await finish(c, started, at) };
}

describe('converged TEST profile fences', () => {
  it('seven independent fresh profiles retain unique backup labels and reciprocal authority and restore fences', async () => {
    const factories = [ordinaryCareer,lawOnly,career,road,(a:MemoryAuthority)=>profile(a,{skillWeb:1}),(a:MemoryAuthority)=>profile(a,{equipmentBalanceV1:1}),(a:MemoryAuthority)=>profile(a,{skillWeb:2,equipmentBalanceV1:1})];
    const dbs=['career','career_arena_win_tour_test_v1','career_unified_rating_test_v1','career'+ROAD_DB_SUFFIX,'career_skill_web_test_v1','career_equipment_balance_test_v1','career_athlete_integration_test_v1_equipment_balance_test_v1'];
    const stores=factories.map(()=>new MemoryAuthority()), games=factories.map((factory,i)=>factory(stores[i]!));
    const snapshots=await Promise.all(games.map(game=>game.open(start)));
    const empty=()=>({length:0,key:()=>null,getItem:()=>null,setItem:()=>{},removeItem:()=>{}});
    const files=games.map((game,i)=>careerFiles(game,dbs[i]!,'test',()=>{},empty));
    const copies=await Promise.all(files.map(file=>file.save()));
    expect(new Set(copies.map(copy=>JSON.parse(copy.text).kind)).size).toBe(7);
    expect(JSON.parse(copies[3]!.text).kind).toBe('padel-pre-crown-road-test-career-v2');
    for(let i=0;i<games.length;i++)for(let j=0;j<games.length;j++){
      const payload=snapshots[j]!.row.payload;
      expect(Boolean(games[i]!.readForeign(payload)),`${i} <- ${j}`).toBe(i===j);
      expect('problem' in files[i]!.read(copies[j]!.text),`${i} file <- ${j}`).toBe(i!==j);
      const current=await payloadOf(stores[i]!);
      expect((await games[i]!.restore(current.rev,payload)).ok,`${i} restore <- ${j}`).toBe(i===j);
      if(i!==j)expect(await payloadOf(stores[i]!)).toEqual(current);
    }
    const roadCopy=copies[3]!.text.replace('padel-pre-crown-road-test-career-v2','padel-rating-test-career');
    expect(files[2]!.read(roadCopy)).toHaveProperty('problem');
    expect(()=>profile(new MemoryAuthority(),{arenaWinTourTestV1:1,ratingTestV1:1,skillWeb:1})).toThrow();
    const keys=(road:boolean)=>[careerNoteKey('note',false,0,false,false,true,road),mantelSeenKey(1,false,true,road),returnSnapshotKey('1','seen',false,true,road)];
    for(const [i,key] of keys(true).entries())expect(key).not.toBe(keys(false)[i]);
  });
});

describe('road to the Crown TEST: bracket events settled on court', () => {
  it('a new road career reads only as itself', async () => {
    const a = new MemoryAuthority(), fresh = (await road(a).open(start)).save;
    expect(fresh.delta.roadV1).toEqual({ v: 1, entered: 0, opens: 0 });
    expect(fresh.ratingV1!.rating).toBe(0);
    const rated = new MemoryAuthority(); await career(rated).open(start);
    const ratedRaw = (await payloadOf(rated)).payload, roadRaw = (await payloadOf(a)).payload;
    expect(road(new MemoryAuthority()).readForeign(roadRaw)).not.toBeNull();
    expect(road(new MemoryAuthority()).readForeign(ratedRaw)).toBeNull();
    for (const make of [career, lawOnly, ordinaryCareer]) expect(make(new MemoryAuthority()).readForeign(roadRaw)).toBeNull();
    expect(() => profile(new MemoryAuthority(), { arenaWinTourTestV1: 1, preCrownTestV1: 1 })).toThrow('rating TEST');
  });

  it('first Open: entry, draw, verified sets, no second reward, and nothing invented is accepted', async () => {
    const c = road(new MemoryAuthority()); let snapshot = await c.open(start);
    // The Championship needs the rating; a bracket set needs an open event; no title set exists outside a final.
    expect((await c.writeSnapshot(snapshot, { type: 'road-enter', event: 'title' }, start)).status).toBe('rejected');
    expect((await c.writeSnapshot(snapshot, roadSet, start)).status).toBe('rejected');
    expect((await c.writeSnapshot(snapshot, { type: 'prepare', args: [true, 'balanced', undefined, false] }, start)).status).toBe('rejected');
    expect(canPlayChampion(snapshot.save.delta)).toBe(false);

    snapshot = await act(c, snapshot, { type: 'road-enter', event: 'open' }, start);
    expect(snapshot.save.delta.roadV1!.active).toEqual({ kind: 'open', chapter: 0, edition: 1, wins: [] });
    expect((await c.writeSnapshot(snapshot, { type: 'road-enter', event: 'open' }, start)).status).toBe('rejected');
    const expected = roadNext(snapshot.save.delta)!;
    expect((await c.writeSnapshot(snapshot, { ...roadSet, args: [false, 'balanced', undefined, false, 'Mia & Leo'] }, start)).status).toBe('rejected');
    const ready = await act(c, snapshot, roadSet, start);
    expect(ready.save.delta.draft!.roadGameV1).toEqual(expected.mark);
    expect(ready.save.delta.draft!.rivalName).toBe(expected.name);
    expect(preparedLiveSetup(ready.save.delta, ready.save.rpg)!.rivalName).toBe(expected.name);

    // A reload resumes the same prepared set.
    expect((await c.open()).save.delta.draft).toEqual(ready.save.delta.draft);
    // A changed pair, strength or round is refused; so are an invented win and an invented club title.
    const draft = ready.save.delta.draft!;
    for (const [what, edit] of Object.entries({
      'weaker pair': (d: DeltaState) => ({ ...d, draft: { ...draft, rivalAxes: { power: 1, agility: 1, control: 1 } } }),
      'later round': (d: DeltaState) => ({ ...d, draft: { ...draft, roadGameV1: { ...draft.roadGameV1!, round: 1 } } }),
      'invented win': (d: DeltaState) => ({ ...d, roadV1: { ...d.roadV1!, active: { ...d.roadV1!.active!, wins: [1] } }, draft: null }),
      'invented title': (d: DeltaState) => ({ ...d, cleared: 1, titles: 1, draft: null, roadV1: { v: 1 as const, entered: 1, opens: 0 } }),
      'no road': ({ roadV1: _road, ...d }: DeltaState) => ({ ...d, draft: null }),
    })) expect(road(new MemoryAuthority()).readForeign(edited(ready.save, edit)), what).toBeNull();
    // The Quick result does not exist for a bracket set.
    expect((await c.writeSnapshot(ready, { type: 'canonical' }, start)).status).toBe('rejected');

    const started = await act(c, ready, { type: 'rated-start', reservation: ready.save.reservation! }, start);
    const first = await finish(c, started, start);
    const after = first.settled.save, run = after.delta.roadV1!;
    expect(after.ratingV1!.log).toHaveLength(1);
    expect(after.ratingV1!.log[0]).toMatchObject({ t: 'match', seq: 1, kind: 'club', rival: expected.name, won: first.won });
    if (first.won) expect(run.active).toEqual({ kind: 'open', chapter: 0, edition: 1, wins: [1] });
    else expect(run.last).toEqual({ kind: 'open', chapter: 0, edition: 1, wins: [], end: 'lost', at: 1 });
    // The same finished record pays nothing twice and moves nothing.
    const paid = after.delta.athlete.economy.cashCents;
    expect((await c.settle(first.record, first.reservation, start)).status).not.toBe('applied');
    expect((await c.open()).save.delta.athlete.economy.cashCents).toBe(paid);
    expect((await c.open()).save.delta.roadV1).toEqual(run);
    // A win of the ledger cannot be moved to another pair.
    const log = after.ratingV1!.log;
    expect(road(new MemoryAuthority()).readForeign(encodeCandidate({ ...after, ratingV1: { ...after.ratingV1!, log: [{ ...log[0]!, rival: 'Someone & Else' }] } }))).toBeNull();
  }, 120_000);

  it('the ordinary title button plays only the Championship final, as a bracket set', async () => {
    const c = road(new MemoryAuthority()); await c.open(start);
    let clock = 0;
    for (; clock < 120; clock++) {
      const { delta, ratingV1 } = (await c.open()).save, next = roadNext(delta);
      if (next?.champion) break;
      expect(canPlayChampion(delta)).toBe(false);
      if (!delta.roadV1!.active) await act(c, await c.open(), { type: 'road-enter', event: ratingV1!.rating >= ROAD_TITLE_AT[0] ? 'title' : 'open' }, start + clock * HOUR);
      await finish(c, await begin(c, roadSet, start + clock * HOUR), start + clock * HOUR);
    }
    const due = await c.open();
    expect(canPlayChampion(due.save.delta)).toBe(true);
    const ready = await act(c, due, { type: 'prepare', args: [true, 'balanced', undefined, false] }, start + clock * HOUR);
    expect(ready.save.delta.draft).toMatchObject({ champion: true, rivalName: 'Inez & Dani', roadGameV1: { kind: 'title', chapter: 0, round: 1 } });
  }, 240_000);

  it('a confirmed forfeit ends the event: no set, no pay, and the same bracket comes back', async () => {
    const a = new MemoryAuthority(), c = road(a); await c.open(start);
    await act(c, await c.open(), { type: 'road-enter', event: 'open' }, start);
    const first = roadNext((await c.open()).save.delta)!, started = await begin(c, roadSet, start), before = started.save;
    const out = await act(c, started, forfeitOf(started), start);
    // One surrender is counted once: the same one again changes nothing.
    expect((await c.writeSnapshot(out, forfeitOf(started), start)).status).not.toBe('applied');
    expect((await c.open()).save.ratingV1!.log).toHaveLength(1);
    expect(out.save.delta.matchSeq).toBe(before.delta.matchSeq);
    expect(out.save.delta.athlete.economy.cashCents).toBe(before.delta.athlete.economy.cashCents);
    expect(out.save.delta.roadV1).toEqual({ v: 1, entered: 1, opens: 0, held: { open: { chapter: 0, draw: 1 } }, last: { kind: 'open', chapter: 0, edition: 1, wins: [], end: 'forfeit', at: 1 } });
    // At rating zero too: a surrender buys no new draw.
    expect(out.save.ratingV1!.log).toMatchObject([{ t: 'forfeit', rating: 0 }]);
    const again = await act(c, out, { type: 'road-enter', event: 'open' }, start);
    expect(again.save.delta.roadV1!.active).toMatchObject({ edition: 2, draw: 1 });
    expect(roadNext(again.save.delta)!.name).toBe(first.name);
    expect(road(new MemoryAuthority()).readForeign((await payloadOf(a)).payload)).not.toBeNull();
    // The set is played out on court as any other, and that result lets the bracket go.
    const end = await finish(c, await begin(c, roadSet, start), start);
    if (end.settled.save.delta.roadV1!.last?.edition === 2) expect(end.settled.save.delta.roadV1).not.toHaveProperty('held');
    else expect(end.settled.save.delta.roadV1!.active).toMatchObject({ edition: 2, draw: 1, wins: [1] });
  }, 120_000);
});

/**
 * One consolidated calibration batch: whole roads played on court, with no training or upgrades, so a lower bound of the
 * player. PADEL_ROAD_LONG=<number of careers>. Writes nothing; prints the rows that docs/pre-crown-road-test.md quotes.
 */
describe.skipIf(!process.env.PADEL_ROAD_LONG)('road to the Crown TEST: whole roads, played', () => {
  it('goes from a new career to the Crown through bracket wins alone', async () => {
    const careers = Number(process.env.PADEL_ROAD_LONG) || 1;
    for (let n = 0; n < careers; n++) {
      const c = road(new MemoryAuthority()), born = start + n * 7_919_000; await c.open(born);
      const chapters = Array.from({ length: 4 }, () => ({ sets: 0, wins: 0, champion: [0, 0], final: [0, 0], opens: [0, 0], titles: 0, upsets: 0, foes: new Set<string>() }));
      let sets = 0;
      while (sets < 500 && (await c.open()).save.delta.cleared < 4) {
        const chapter = (await c.open()).save.delta.cleared, row = chapters[chapter]!;
        const played = await step(c, born + ++sets * HOUR), save = played.settled.save, { mark, name } = played.next, won = Number(played.won);
        row.sets++; row.wins += won; row.foes.add(name);
        if (mark.foe?.id === 'champion') { row.champion[0]!++; row.champion[1]! += won; }
        if (played.next.champion) { row.final[0]!++; row.final[1]! += won; }
        const last = save.delta.roadV1!.last;
        if (last?.edition === mark.edition) {
          if (last.kind === 'open') { row.opens[0]!++; row.opens[1]! += Number(last.end === 'won'); if (mark.round === ROAD_ROUNDS[chapter]! - 1 && !mark.foe) row.upsets++; if (mark.round === ROAD_ROUNDS[chapter]! - 1 && mark.foe && mark.foe.id !== 'champion') row.upsets++; }
          else row.titles++;
        }
        expect(road(new MemoryAuthority()).readForeign(encodeCandidate(save))).not.toBeNull();
      }
      const save = (await c.open()).save;
      process.stdout.write(JSON.stringify({ career: n + 1, sets, cleared: save.delta.cleared, rating: save.ratingV1!.rating, axes: save.delta.athlete.axes,
        chapters: chapters.map(r => ({ ...r, foes: r.foes.size })) }) + '\n');
    }
  }, 3_600_000);
});
