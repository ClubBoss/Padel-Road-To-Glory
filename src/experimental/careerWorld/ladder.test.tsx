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
import { preparedLiveSetup } from '../liveSettlement/deltaAdapter';
import { LiveMatchRecorder } from '../liveSettlement/record';
import { worldPairs } from '../longTerm/callPair';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { listIntent } from '../waveX2/waveX2Model';
import { CrownResult } from './CrownCard';
import { crownCall, defended } from './crown';
import { playFeats } from './feats';
import { courtPair, listDue, listOrder, pairList } from './ladder';
import { ListShelf } from './ListShelf';
import { settledFact, validWorld, type SetFact, type WorldBlock } from './model';

const renderToStaticMarkup = (node: ReactElement) => markup(node).replaceAll('&amp;', '&');
const LAST = FRONTIERS.length;
/** A career after the Crown with no pair here yet, so that the next set is one of the list. */
let waiting: IncSave;
beforeAll(async () => {
  const saves: IncSave[] = [];
  await playCareer(BASE_SEED, 'returning', 'rpg3', 60, 'mixed', s => { saves.push(s); }, Array.from({ length: 60 }, (_, i) => i + 1), .6, 'top', undefined, false, 2, true, false,
    { reputation: true, projects: true, world: true, unified: true });
  waiting = saves.find(s => s.delta.cleared === LAST && !s.delta.tour?.active && crownCall(s.delta, s.inc!.world!)!.wait > 0)!;
}, 90_000);
const game = async (save: IncSave) => { const a = new MemoryAuthority(); await a.adopt(CANDIDATE_SLOT, encodeCandidate(save)); return newGame(a, 'rpg3', false, false, 2, true, true, true, true); };
const prepare = (name: string): CandidateAction => ({ type: 'prepare', args: [false, 'balanced', undefined, false, name], postCrownLive: true, crownCall: true }) as CandidateAction;
const beat = (world: WorldBlock, names: readonly string[]): WorldBlock => ({ ...world, rivals: { ...world.rivals, ...Object.fromEntries(names.map(name => [name, { first: [1, 1, 4, 0], last: [1, 1, 4, 0], run: 1, best: [1, 1, 4, 0], plans: {} }])) } });

describe('the list of pairs', () => {
  it('is every pair of the world, weakest first, and the same for a career opened again', () => {
    const id = String(waiting.delta.athlete.createdAtMs), order = listOrder(id);
    expect(order.length).toBe(worldPairs(id).length);
    expect(order.length).toBeGreaterThan(70);
    for (let i = 1; i < order.length; i++) expect(order[i]!.start).toBeGreaterThanOrEqual(order[i - 1]!.start);
    expect(pairList({ ...waiting.delta, cleared: LAST - 1 }, waiting.inc!.world)).toBeUndefined();
  });
  it('counts a pair beaten by any road, and offers the next one that is not', () => {
    const world = waiting.inc!.world!, start = pairList(waiting.delta, world)!;
    const after = pairList(waiting.delta, beat(world, [start.next!.pair.name]))!;
    expect(after.beaten).toBe(start.beaten + 1);
    expect(after.next!.no).toBeGreaterThan(start.next!.no);
    expect(courtPair(waiting.delta, world, start.next!.pair.name)).toEqual(start.next!.pair);
    expect(courtPair(waiting.delta, world, after.next!.pair.name)).toBeUndefined();
  });
  it('goes round again with another game, where only a new plan counts', () => {
    const world = waiting.inc!.world!, order = listOrder(String(waiting.delta.athlete.createdAtMs));
    const won = (name: string, plans: readonly string[]) => [name, { first: [1, 1, 4, 0], last: [1, 1, 4, 0], run: 1, best: [1, 1, 4, 0], plans: Object.fromEntries(plans.map(p => [p, [1, 0]])) }] as const;
    const all = { ...world, rivals: Object.fromEntries(order.map(p => won(p.name, ['balanced']))) } as WorldBlock;
    const second = pairList(waiting.delta, all)!;
    expect([second.round, second.beaten, second.total, second.next!.no]).toEqual([2, 0, order.length, 1]);
    expect(second.next!.pair.style).not.toBe(order[0]!.style);
    expect(second.next!.won).toEqual(['balanced']);
    const moved = { ...all, rivals: { ...all.rivals, ...Object.fromEntries([won(order[0]!.name, ['balanced', 'net_pressure'])]) } } as WorldBlock;
    expect(pairList(waiting.delta, moved)!.next!.no).toBe(2);
    const done = { ...all, rivals: Object.fromEntries(order.map(p => won(p.name, ['balanced', 'net_pressure', 'patient_defense']))) } as WorldBlock;
    expect(pairList(waiting.delta, done)!).toMatchObject({ round: 3, beaten: order.length, total: order.length * 3 });
    expect(pairList(waiting.delta, done)!.next).toBeUndefined();
  });
  it('sends a pair that was not beaten back behind the other two open pairs', () => {
    const world = waiting.inc!.world!, start = pairList(waiting.delta, world)!;
    const lost = (w: WorldBlock, name: string, seq: number, taken: number): WorldBlock => ({ ...w, rivals: { ...w.rivals, [name]: { first: [seq, 0, taken, 4], last: [seq, 0, taken, 4], run: -1, near: [seq, 0, taken, 4], plans: {} } } });
    const [a, b, c] = start.open.map(r => r.pair.name) as [string, string, string];
    expect(start.next!.pair.name).toBe(a);
    const one = lost(world, a, 1, 2), two = lost(one, b, 2, 0), three = lost(two, c, 3, 3);
    expect([one, two, three].map(w => pairList(waiting.delta, w)!.next!.pair.name)).toEqual([b, c, a]);
    expect(courtPair(waiting.delta, one, b)).toEqual(start.open[1]!.pair);
    expect(courtPair(waiting.delta, one, a)).toBeUndefined();
    // The games stay, lost set or not; a win takes all four.
    expect(pairList(waiting.delta, three)!.games).toBe(start.games + 5);
    expect(pairList(waiting.delta, beat(three, [a]))!.games).toBe(start.games + 7);
    const shelf = renderToStaticMarkup(<ListShelf state={waiting.delta} world={three} />);
    expect(shelf).toContain('2 of 4 games taken');
    expect(shelf).toContain('games taken off them. A lost set counts too.');
    expect(shelf).toContain('Next milestone');
    expect(shelf).toContain('Next on list');
    expect(shelf).toContain('Round 1 of 3');
  });
  it('gives an award at every tenth pair and none before the Crown', () => {
    const world = beat(waiting.inc!.world!, listOrder(String(waiting.delta.athlete.createdAtMs)).slice(0, 20).map(p => p.name));
    const marks = playFeats(waiting.delta, world).filter(f => /^list-\d+$/.test(f.id));
    expect(marks.filter(f => f.have >= f.need).map(f => f.id)).toEqual(['list-10', 'list-20']);
    expect(marks.at(-1)!.need).toBe(pairList(waiting.delta, world)!.of);
    expect(playFeats({ ...waiting.delta, cleared: LAST - 1 }, world).some(f => f.id.startsWith('list-'))).toBe(false);
    expect(renderToStaticMarkup(<ListShelf state={waiting.delta} world={world} />)).toContain('beaten');
  });
  it('is played on court as a set of its own and leaves the Crown as it was', async () => {
    const world = waiting.inc!.world!, row = listDue(waiting.delta, world)!;
    const intent = listIntent(waiting.delta, row, true)!;
    expect([intent.rivalName, intent.list]).toEqual([row.pair.name, row.no]);
    expect(intent.call).toEqual(row.pair);
    const career = await game(waiting), opened = await career.open(BASE_SEED);
    const ready = await career.writeSnapshot(opened, prepare(row.pair.name));
    expect(ready.status).toBe('applied');
    if (ready.status !== 'applied') return;
    expect(ready.snapshot.save.delta.draft!.callV1).toEqual(row.pair);
    const set = new LiveMatchRecorder(preparedLiveSetup(ready.snapshot.save.delta, ready.snapshot.save.rpg)!, CONVERGENCE_SCALE);
    while (!set.finished) { const p = set.newPoint(); while (!p.result && set.withinBudget(p)) p.step(null, null); set.complete(p); }
    const record = set.build();
    expect(await career.write(ready.snapshot, { type: 'checkpoint', checkpoint: set.checkpoint(), finished: record })).toBe('applied');
    expect((await career.settle(record, ready.snapshot.save.reservation!)).status).toBe('applied');
    const done = (await career.open(BASE_SEED)).save as IncSave, after = done.inc!.world!;
    expect(validWorld(after, done.delta.matchSeq)).toBe(true);
    expect(after.crown).toEqual(world.crown);
    expect(defended(after)).toBe(defended(world));
    const won = record.outcome.winner === 'near';
    expect(pairList(done.delta, after)!.beaten).toBe(pairList(waiting.delta, world)!.beaten + Number(won));
    const fact = settledFact(done) ?? { call: row.pair, rival: row.pair.name, won, seq: done.delta.matchSeq } as SetFact;
    const result = renderToStaticMarkup(<>{CrownResult({ state: done.delta, world: after, fact })}</>);
    expect(result).toContain('data-testid="cw-result-list"');
    // A lost set says what was taken, or that they will wait, and names somebody else to play.
    if (!won) { expect(result).toContain(`Next: ${pairList(done.delta, after)!.next!.pair.name}`); expect(pairList(done.delta, after)!.next!.pair.name).not.toBe(row.pair.name); }
    expect(crownCall(done.delta, after)!.pair.id).toBe(crownCall(waiting.delta, world)!.pair.id);
  });
  it('steps aside once a pair has come for the Crown', () => {
    const world = waiting.inc!.world!, call = crownCall(waiting.delta, world)!, here = { ...waiting.delta, matchSeq: waiting.delta.matchSeq + call.wait };
    expect(listDue(here, world)).toBeUndefined();
    expect(courtPair(here, world, call.pair.name)).toMatchObject({ id: call.pair.id });
  });
});

it('opens a history from the list only for a pair with a set on record', () => {
  const d = waiting.delta, world = waiting.inc!.world!, row = listDue(d, world)!;
  const before = renderToStaticMarkup(<ListShelf state={d} world={{ ...world, rivals: {} }} />);
  expect(before).not.toContain('Your history with');
  const met = renderToStaticMarkup(<ListShelf state={d} world={{ ...world, rivals: { [row.pair.name]: { first: [1, 0, 1, 3], last: [1, 0, 1, 3], run: -1, plans: {} } } }} />);
  expect(met).toContain(`Your history with ${row.pair.name}`);
});
