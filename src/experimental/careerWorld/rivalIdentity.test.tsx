import type { ReactElement } from 'react';
import { renderToStaticMarkup as markup } from 'react-dom/server';
import { beforeAll, describe, expect, it } from 'vitest';
import { newGame, playCareer } from '../../../scripts/economy-pilot/playable';
import { BASE_SEED } from '../../../scripts/economy-pilot/trace';
import type { IncSave } from '../incrementalV02/extension';
import { CONVERGENCE_SCALE } from '../livePractice/sportingSetup';
import { MemoryAuthority } from '../liveSettlement/authority';
import type { CandidateAction } from '../liveSettlement/candidateCareer';
import { CANDIDATE_SLOT, encodeCandidate } from '../liveSettlement/candidateSave';
import { careerFiles } from '../liveSettlement/careerFile';
import { preparedLiveSetup } from '../liveSettlement/deltaAdapter';
import { LiveMatchRecorder } from '../liveSettlement/record';
import { npcPopulation } from '../longTerm/npcWorld';
import { THREE_PAIR_CARDS } from '../liveSettlement/threePairRoster';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { crownCall } from './crown';
import { listDue, listOrder, pairList } from './ladder';
import { ListShelf } from './ListShelf';
import { settledFact, validWorld, type WorldBlock } from './model';
import { rivalIdentityTest, rivalKey, rivalShown, seenWorld } from './rivalIdentity';

const renderToStaticMarkup = (node: ReactElement) => markup(node).replaceAll('&amp;', '&');
/** The club's third pair, and the pair of the world with the same name. */
const NAME = 'Lara & Teo', KEY = 'Lara & Teo#n40';
/** The record of the report, synthetic: set 9 against the club pair, won 3-1, under the plain name. */
const WON = { first: [9, 1, 3, 1], last: [9, 1, 3, 1], run: 1, best: [9, 1, 3, 1], plans: { balanced: [1, 0] } } as const;

/** A career after the Crown that met the club's third pair on the way: the real record is three sets lost. */
let met: IncSave;
/** The same road walked by a TEST career from its first set. */
let fresh: IncSave;
async function walk(rivalIdentity: boolean): Promise<IncSave> {
  const saves: IncSave[] = [];
  await playCareer(BASE_SEED, 'returning', 'rpg3', 60, 'mixed', s => { saves.push(s); }, Array.from({ length: 60 }, (_, i) => i + 1), .6, 'top', undefined, false, 2, true, false,
    { reputation: true, projects: true, world: true, unified: true, season: 3, rivalIdentity });
  // The last one where no pair has come for the Crown, so that the next set is one of the list.
  return saves.filter(s => s.delta.cleared === FRONTIERS.length && !s.delta.tour?.active && crownCall(s.delta, s.inc!.world!)!.wait > 0).at(-1)!;
}
beforeAll(async () => { met = await walk(false); fresh = await walk(true); }, 90_000);

const marked = (save: IncSave): IncSave => ({ ...save, delta: { ...save.delta, rivalIdentityV1: 1 } });
/** The same career with one of its club wins moved to the namesake, as in the report: the totals of the career stay. */
function wonAtClub(save: IncSave): IncSave {
  const rivals = save.delta.world!.rivals, [donor, row] = Object.entries(rivals).find(([name, r]) => name !== NAME && r.won > 0)!;
  return { ...save,
    delta: { ...save.delta, world: { ...save.delta.world!, rivals: { ...rivals, [donor]: { played: row.played, won: row.won - 1 }, [NAME]: { played: rivals[NAME]!.played, won: rivals[NAME]!.won + 1 } } } },
    inc: { ...save.inc!, world: { ...save.inc!.world!, rivals: { ...save.inc!.world!.rivals, [NAME]: WON } } as unknown as WorldBlock } };
}
const game = async (save: IncSave | undefined, test: boolean, adopt = false) => {
  const authority = new MemoryAuthority();
  if (save) await authority.adopt(CANDIDATE_SLOT, encodeCandidate(save));
  return { authority, career: newGame(authority, 'rpg3', false, false, 2, true, true, true, true, false, true, test, adopt) };
};
const prepare: CandidateAction = { type: 'prepare', args: [false, 'balanced', undefined, false, NAME], postCrownLive: true, crownCall: true } as CandidateAction;
/** One set against the pair of the list, saved in the middle, opened again and settled. */
async function playListPair(save: IncSave, test: boolean, adopt = false) {
  const { authority, career } = await game(save, test, adopt);
  const opened = await career.open(BASE_SEED);
  const ready = await career.writeSnapshot(opened, prepare);
  expect(ready.status).toBe('applied');
  if (ready.status !== 'applied') throw new Error(ready.status);
  const set = new LiveMatchRecorder(preparedLiveSetup(ready.snapshot.save.delta, ready.snapshot.save.rpg)!, CONVERGENCE_SCALE);
  while (!set.finished) { const p = set.newPoint(); while (!p.result && set.withinBudget(p)) p.step(null, null); set.complete(p); }
  const record = set.build(), reservation = ready.snapshot.save.reservation!;
  expect(await career.write(ready.snapshot, { type: 'checkpoint', checkpoint: set.checkpoint(), finished: record })).toBe('applied');
  // A reload between the last point and the claim.
  const again = newGame(authority, 'rpg3', false, false, 2, true, true, true, true, false, true, test, adopt);
  await again.open(BASE_SEED);
  const first = await again.settle(record, reservation);
  expect(first.status).toBe('applied');
  const done = (await again.open(BASE_SEED)).save as IncSave, stored = (await again.readStored())!.payload;
  // The same claim sent twice pays and counts once.
  expect((await again.settle(record, reservation)).status).not.toBe('applied');
  expect((await again.readStored())!.payload).toBe(stored);
  return { done, stored, record, authority };
}

describe('rival identity', () => {
  it('has one shared name to separate in this world, and only the club can cause it', () => {
    const id = String(met.delta.athlete.createdAtMs), generated = npcPopulation(id).filter(p => /^n\d/.test(p.id));
    // The generator never repeats a name of its own.
    expect(new Set(generated.map(p => p.name)).size).toBe(generated.length);
    const thirds: readonly string[] = THREE_PAIR_CARDS.map(card => card.name);
    expect(generated.filter(p => thirds.includes(p.name)).map(p => [p.id, p.name])).toContainEqual(['n40', NAME]);
    for (let seed = 0; seed < 40; seed++) {
      const names = npcPopulation(String(seed)).map(p => p.name);
      expect(new Set(names).size).toBe(names.length);
    }
    expect(listOrder(id)[0]).toMatchObject({ id: 'n40', name: NAME });
  });
  it('keys only a generated namesake of a marked career, and shows the plain name', () => {
    const test = { rivalIdentityV1: 1 as const };
    expect(rivalKey(test, NAME, 'n40')).toBe(KEY);
    expect(rivalKey(test, NAME)).toBe(NAME);
    expect(rivalKey(test, NAME, 'club:lara')).toBe(NAME);
    expect(rivalKey(test, 'Mia & Leo', 'n3')).toBe('Mia & Leo');
    expect(rivalKey({}, NAME, 'n40')).toBe(NAME);
    expect([rivalShown(KEY), rivalShown(NAME)]).toEqual([NAME, NAME]);
    const memory = { rivals: { [NAME]: 'club', [KEY]: 'world' } };
    expect(seenWorld(memory, NAME, KEY).rivals).toEqual({ [NAME]: 'world' });
    expect(seenWorld({ rivals: { [NAME]: 'club' } }, NAME, KEY).rivals).toEqual({});
    expect(seenWorld(memory, NAME, NAME)).toBe(memory);
    expect(rivalIdentityTest(new URLSearchParams('rivalIdentityTest=1'))).toBe(true);
    for (const q of ['', 'rivalIdentityTest=0', 'rivalIdentityTest=1&rivalIdentityTest=1']) expect(rivalIdentityTest(new URLSearchParams(q))).toBe(false);
  });
  it('changes nothing but the mark on the road through the clubs: same sets, pay, rating and records', () => {
    const { rivalIdentityV1, ...delta } = fresh.delta;
    expect(rivalIdentityV1).toBe(1);
    expect(delta).toEqual(met.delta);
    expect(fresh.inc).toEqual(met.inc);
    // The club pair was met for real, and is kept under its plain name in both.
    expect(fresh.delta.world!.rivals[NAME]).toEqual({ played: 3, won: 0 });
    expect(Object.keys(fresh.inc!.world!.rivals).filter(k => k.includes('#'))).toEqual([]);
    expect(pairList(fresh.delta, fresh.inc!.world!)!.next).toMatchObject({ no: 1, pair: { id: 'n40' }, games: 0 });
  });
  it('keys a national or world cup set against the world pair by its id', () => {
    const d = fresh.delta, record = { setup: { seq: d.matchSeq, seed: `${d.athlete.createdAtMs}:delta:${d.matchSeq}`, rivalName: NAME, champion: false, partnerId: 'nina', styles: { near: 'balanced' }, worldCourtV1: { pairId: 'n40' } },
      outcome: { winner: 'near', finalScore: { gamesPlayer: 3, gamesOpponent: 1 } } };
    const host = { delta: d, result: { source: 'live', record } } as unknown as Parameters<typeof settledFact>[0];
    expect(settledFact(host)).toMatchObject({ rival: NAME, key: KEY, won: true });
    expect(settledFact({ ...host, delta: met.delta })).not.toHaveProperty('key');
  });
  it('marks a new TEST career at its creation and never an ordinary one', async () => {
    const test = (await (await game(undefined, true)).career.open(BASE_SEED)).save, ordinary = (await (await game(undefined, false)).career.open(BASE_SEED)).save;
    expect(test.delta.rivalIdentityV1).toBe(1);
    expect('rivalIdentityV1' in ordinary.delta).toBe(false);
    expect(encodeCandidate(ordinary)).not.toContain('rivalIdentityV1');
  });
  it('lets neither profile open the other one, by reload or by a career file', async () => {
    const ordinary = await game(met, false), test = await game(marked(met), true);
    expect(ordinary.career.readForeign(encodeCandidate(marked(met)))).toBeNull();
    expect(test.career.readForeign(encodeCandidate(met))).toBeNull();
    expect(ordinary.career.readForeign(encodeCandidate(met))).not.toBeNull();
    const stored = encodeCandidate(marked(met));
    const wrong = await game(marked(met), false);
    await expect(wrong.career.open(BASE_SEED)).rejects.toThrow();
    expect((await wrong.career.readStored())!.payload).toBe(stored);
  });
  it('enrolls only new ordinary careers, accepts existing ordinary bytes unchanged, and rejects the separate TEST', async () => {
    const current = await game(undefined, false, true), initial = (await current.career.open(BASE_SEED)).save;
    expect(initial.delta).toMatchObject({rivalIdentityV1:1,rivalIdentityEnrolledV1:1});
    const stored = (await current.career.readStored())!.payload;
    expect((await (await game(initial as IncSave, false, true)).career.open(BASE_SEED)).save.delta).toEqual(initial.delta);
    const legacy = await game(met, false, true), previous = (await legacy.career.readStored())!.payload;
    expect((await legacy.career.open(BASE_SEED)).save.delta).toEqual(met.delta);
    expect((await legacy.career.readStored())!.payload).toBe(previous);
    expect(current.career.readForeign(encodeCandidate(marked(met)))).toBeNull();
    expect(current.career.readForeign(stored)).not.toBeNull();
    expect((await game(undefined,true)).career.readForeign(stored)).toBeNull();
  });
  it('before: an ordinary career still gives the world pair what the club pair did', () => {
    // Three lost club sets already count as games taken off a pair never played.
    const real = pairList(met.delta, met.inc!.world!)!;
    expect(real.open.map(r => r.pair.id)).toContain('n40');
    expect(met.inc!.world!.rivals[NAME]).toBeDefined();
    // Pair 1 has stepped back behind the others, so the career is offered pair 2.
    expect([real.next!.no, real.games]).toEqual([2, 2]);
    const old = wonAtClub(met), list = pairList(old.delta, old.inc!.world!)!;
    expect([list.beaten, list.next!.no]).toEqual([1, 2]);
    expect(list.next!.pair.name).not.toBe(NAME);
  });
  it('after: the TEST career starts at pair 1 with nothing carried over, and keeps every record it had', () => {
    const save = marked(wonAtClub(met)), world = save.inc!.world!, before = JSON.stringify(save);
    const list = pairList(save.delta, world)!;
    expect([list.beaten, list.next!.no, list.next!.pair.id, list.next!.pair.name]).toEqual([0, 1, 'n40', NAME]);
    const { [NAME]: _club, ...others } = world.rivals;
    expect(list.games).toBe(pairList(save.delta, { ...world, rivals: others })!.games);
    expect(listDue(save.delta, world)?.pair.id).toBe('n40');
    const shelf = renderToStaticMarkup(<ListShelf state={save.delta} world={world} />);
    expect(shelf).toContain(NAME);
    expect(shelf).not.toContain('#n40');
    expect(JSON.stringify(save)).toBe(before);
  });
  it('a set against the world pair is kept apart from the club pair, once, through reload and a career file', async () => {
    const save = marked(wonAtClub(met));
    const { done, stored, record, authority } = await playListPair(save, true);
    const world = done.inc!.world!, won = record.outcome.winner === 'near';
    expect(done.delta.matchSeq).toBe(save.delta.matchSeq + 1);
    // The club pair's memory and head-to-head are untouched.
    expect(world.rivals[NAME]).toEqual(WON);
    expect(done.delta.world!.rivals[NAME]).toEqual(save.delta.world!.rivals[NAME]);
    expect(done.delta.world!.rivals[KEY]).toEqual({ played: 1, won: Number(won) });
    expect(world.rivals[KEY]).toBeDefined();
    expect(validWorld(world, done.delta.matchSeq)).toBe(true);
    expect((await game(undefined, true)).career.readForeign(stored)).not.toBeNull();
    const after = pairList(done.delta, world)!;
    expect(after.beaten).toBe(Number(won));
    const shelf = renderToStaticMarkup(<ListShelf state={done.delta} world={world} />);
    expect(shelf).not.toContain('#n40');
    // Copy the career out and restore it on an empty device.
    const notes = () => ({ getItem: () => null, setItem: () => {}, removeItem: () => {}, key: () => null, length: 0 }) as unknown as Storage;
    const source = careerFiles(newGame(authority, 'rpg3', false, false, 2, true, true, true, true, false, true, true), 'test_rival_identity_test_v1', 'qa', () => {}, notes);
    const file = await source.save();
    const target = await game(undefined, true), files = careerFiles(target.career, 'test_rival_identity_test_v1', 'qa', () => {}, notes);
    const found = files.read(file.text);
    expect('problem' in found).toBe(false);
    if ('problem' in found) return;
    expect(await files.restore(found)).toBe(true);
    expect((await target.career.readStored())!.payload).toBe(stored);
    const restored = (await target.career.open(BASE_SEED)).save as IncSave;
    expect(pairList(restored.delta, restored.inc!.world!)).toEqual(after);
    // An ordinary career refuses the file.
    const ordinary = careerFiles((await game(undefined, false)).career, 'test_ordinary', 'qa', () => {}, notes);
    expect(ordinary.read(file.text)).toEqual({ problem: 'version' });
  });
  it('settles the world encounter once under the fresh ordinary identity law and restores the enrolled career', async () => {
    // Controlled synthetic namesake record; a real recorder/authority settle, not an earned career fixture.
    const base = marked(wonAtClub(met)), save: IncSave = {...base, delta:{...base.delta,rivalIdentityEnrolledV1:1}};
    const list = pairList(save.delta,save.inc!.world!)!;
    expect([list.beaten,list.next!.no,list.next!.pair.id,list.of]).toEqual([0,1,'n40',81]);
    const {done,stored,record,authority} = await playListPair(save,false,true);
    expect(done.delta.rivalIdentityV1).toBe(1);
    expect(done.delta.rivalIdentityEnrolledV1).toBe(1);
    expect(done.inc!.world!.rivals[NAME]).toEqual(WON);
    expect(done.delta.world!.rivals[NAME]).toEqual(save.delta.world!.rivals[NAME]);
    expect(record.outcome.winner).toBe('near');
    expect(done.delta.world!.rivals[KEY]).toEqual({played:1,won:1});
    const after=pairList(done.delta,done.inc!.world!)!;
    expect(after.beaten).toBe(1);
    // Both a controlled first victory and an actual recorded encounter have separate identity.
    const worldWon={...save.inc!.world!,rivals:{...save.inc!.world!.rivals,[KEY]:WON}} as unknown as WorldBlock;
    expect(pairList(save.delta,worldWon)!.beaten).toBe(1);
    const notes=()=>({ getItem:()=>null,setItem:()=>{},removeItem:()=>{},key:()=>null,length:0 }) as unknown as Storage;
    const source=careerFiles(newGame(authority,'rpg3',false,false,2,true,true,true,true,false,true,false,true),'ordinary','qa',()=>{},notes);
    const file=await source.save(), target=await game(undefined,false,true);
    const files=careerFiles(target.career,'ordinary','qa',()=>{},notes), found=files.read(file.text);
    expect('problem' in found).toBe(false);
    if('problem' in found) return;
    expect(await files.restore(found)).toBe(true);
    expect((await target.career.readStored())!.payload).toBe(stored);
    expect((await target.career.open(BASE_SEED)).save.delta.rivalIdentityEnrolledV1).toBe(1);
    expect((await game(undefined,true)).career.readForeign(stored)).toBeNull();
    console.info('fresh ordinary controlled encounter',record.outcome.finalScore,record.outcome.winner,'ladder',after.beaten,'/',after.of);
  });
  it('the same set in an ordinary career still writes under the plain name', async () => {
    // Without the club memory the world pair is the one due, so that the old law can be seen writing.
    const { [NAME]: _club, ...others } = met.inc!.world!.rivals;
    const save: IncSave = { ...met, inc: { ...met.inc!, world: { ...met.inc!.world!, rivals: others } } };
    expect(listDue(save.delta, save.inc!.world!)?.pair.id).toBe('n40');
    const { done } = await playListPair(save, false, true);
    expect(done.delta.rivalIdentityV1).toBeUndefined();
    expect(done.delta.rivalIdentityEnrolledV1).toBeUndefined();
    expect(Object.keys(done.inc!.world!.rivals).filter(k => k.includes('#'))).toEqual([]);
    expect(Object.keys(done.delta.world!.rivals).filter(k => k.includes('#'))).toEqual([]);
    expect(done.delta.world!.rivals[NAME]!.played).toBe(save.delta.world!.rivals[NAME]!.played + 1);
  });
  it('stays on the law of the list once the world pair itself is beaten', () => {
    const save = marked(wonAtClub(met)), world = save.inc!.world!;
    const both = { ...world, rivals: { ...world.rivals, [KEY]: WON } } as unknown as WorldBlock;
    const list = pairList(save.delta, both)!;
    expect([list.beaten, list.next!.no]).toEqual([1, 2]);
    expect(save.delta.cleared).toBe(FRONTIERS.length);
  });
});
