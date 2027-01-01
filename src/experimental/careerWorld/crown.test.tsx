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
import { LiveMatchRecorder, verifyLiveRecord } from '../liveSettlement/record';
import { callAxes, worldPairs, type CallPairV1 } from '../longTerm/callPair';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { winPrize } from '../w19/deltaEngine';
import { callIntent, cupNeedsCourt, matchIntent } from '../waveX2/waveX2Model';
import { FACE_ART } from './careerArt';
import { CrownBand, CrownResult, CrownShelf } from './CrownCard';
import { CALL_REST, callerOf, crownCall, crownOf, freshCrown, settleCrown, validCrown, wasCall, type Crown } from './crown';
import { listDue } from './ladder';
import { groundOf } from './grounds';
import { worldFace } from './paintedArt';
import { validWorld, type SetFact, type WorldBlock } from './model';

const renderToStaticMarkup = (node: ReactElement) => markup(node).replaceAll('&amp;', '&');
const LAST = FRONTIERS.length, regular = FRONTIERS.at(-1)!.ordinaryRivals[0]!.name;
let first: IncSave, later: IncSave;
beforeAll(async () => {
  const saves: IncSave[] = [];
  await playCareer(BASE_SEED, 'returning', 'rpg3', 60, 'mixed', s => { saves.push(s); }, Array.from({ length: 60 }, (_, i) => i + 1), .6, 'top', undefined, false, 2, true, false,
    { reputation: true, projects: true, world: true, unified: true });
  first = saves.find(s => s.delta.cleared === LAST)!;
  later = saves.find(s => s.delta.cleared === LAST && !s.delta.tour?.active && crownCall(s.delta, s.inc!.world!)?.wait === 0)!;
}, 90_000);
const game = async (save: IncSave) => { const a = new MemoryAuthority(); await a.adopt(CANDIDATE_SLOT, encodeCandidate(save)); return newGame(a, 'rpg3', false, false, 2, true, true, true, true); };
const prepare = (name: string, more = {}): CandidateAction => ({ type: 'prepare', args: [false, 'balanced', undefined, false, name], postCrownLive: true, crownCall: true, ...more }) as CandidateAction;

const ID = '7000123', fact = (seq: number, call: CallPairV1, won: boolean, plan = 'balanced') => ({ seq, rival: call.name, won, gamesFor: won ? 4 : 2, gamesAgainst: won ? 2 : 4, champion: false, live: true, plan, call }) as unknown as SetFact;
/** Plays calls by the given results from a fresh Crown. */
const story = (results: string) => {
  let crown: Crown = freshCrown(40), seq = 40; const met: { pair: CallPairV1; wait: number }[] = [];
  for (const r of results) { const pair = callerOf(ID, crown); met.push({ pair, wait: crown.from - seq }); seq = crown.from + 1; crown = settleCrown({ crown } as WorldBlock, fact(seq, pair, r === 'w'), ID)!; expect(validCrown(crown, seq), JSON.stringify(crown)).toBe(true); }
  return { crown, met, seq };
};

describe('who comes for the Crown', () => {
  it('starts after the last club title and is the same for a career opened again', () => {
    expect(crownCall({ ...first.delta, cleared: LAST - 1 }, first.inc!.world)).toBeUndefined();
    const call = crownCall(first.delta, first.inc!.world)!;
    expect(call.wait).toBeGreaterThan(0); expect(call.wait).toBeLessThanOrEqual(CALL_REST); expect(crownCall(first.delta, first.inc!.world)!.pair).toEqual(call.pair);
    expect(worldPairs(String(first.delta.athlete.createdAtMs)).some(p => p.id === call.pair.id && p.name === call.pair.name)).toBe(true);
  });
  it('brings new pairs, and every third call may be a beaten one with another game', () => {
    const { crown, met } = story('wwwwwwwww'), ids = met.map(m => m.pair.id);
    expect(crown.run).toBe(9); expect(crown.best).toBe(9); expect(crown.holder).toBeUndefined();
    expect(new Set(ids.slice(0, 5)).size).toBe(5);
    const back = met.findIndex((m, i) => ids.indexOf(m.pair.id) < i);
    expect(back).toBeGreaterThan(2); expect(met[back]!.pair.style).not.toBe(met[ids.indexOf(met[back]!.pair.id)]!.pair.style);
  });
  it('gives the Crown away on a defeat, at once offers the rematch and lets nobody get stuck', () => {
    const lost = story('l'); expect(lost.crown.holder).toEqual(lost.met[0]!.pair); expect(lost.crown.from).toBe(lost.seq); expect(lost.crown.run).toBe(0);
    const won = story('lw'); expect(won.met[1]!.pair).toEqual(won.met[0]!.pair); expect([won.crown.holder, won.crown.run]).toEqual([undefined, 1]);
    const twice = story('ll'); expect(twice.crown.holder!.id).not.toBe(twice.met[0]!.pair.id); expect(twice.crown.past).toBe(twice.met[0]!.pair.name); expect(twice.crown.from - twice.seq).toBe(CALL_REST);
    const many = story('llllllllllll').met.map(m => m.pair.id);
    for (let i = 0; i + 2 < many.length; i++) expect(new Set(many.slice(i, i + 3)).size, String(i)).toBeGreaterThan(1);
  });
  it('refuses a broken Crown', () => {
    const { crown, seq } = story('wl'); expect(validCrown(crown, seq)).toBe(true);
    for (const bad of [{ n: 1 }, { run: 1 }, { from: seq + 9 }, { lost: undefined }, { lost: 5 }, { holder: undefined }, { extra: 1 }, { met: {} }, { best: -1 }, { past: 5 }]) expect(validCrown({ ...crown, ...bad }, seq), JSON.stringify(bad)).toBe(false);
  });
});

describe('a call on the court', () => {
  it('is offered first, pays like a repeated Arena set and leaves every other pair to choose', () => {
    const d = later.delta, call = crownCall(d, later.inc!.world)!, next = callIntent(d, call, true)!;
    expect(next).toMatchObject({ champion: false, rivalName: call.pair.name, ordinaryName: call.pair.name, call: call.pair }); expect(cupNeedsCourt(next)).toBe(true);
    expect(callIntent(d, { ...call, wait: 1 }, true)).toBeUndefined(); expect(callIntent(d, undefined, true)).toBeUndefined();
    expect(matchIntent(d, { kind: 'ordinary', name: regular }, true)?.rivalName).toBe(regular);
    const prize = (rivalName: string, callV1?: CallPairV1) => winPrize(callV1 ? d : { ...d, world: { ...d.world!, rivals: { ...d.world!.rivals, [rivalName]: { played: 3, won: 2 } } } } as typeof d, { champion: false, rivalName, ...(callV1 ? { callV1 } : {}) } as never, 'balanced', 'set');
    expect(prize(call.pair.name, call.pair)!.cents).toBeLessThanOrEqual(prize(regular)!.cents);
  });
  it('is prepared, played, verified and remembered, at the club the pair chose', async () => {
    const g = await game(later), call = crownCall(later.delta, later.inc!.world)!, open = await g.open(BASE_SEED);
    for (const bad of [prepare(regular), prepare(call.pair.name, { postCrownLive: undefined }), prepare(call.pair.name, { crownCall: undefined }), prepare(call.pair.name, { revisitClub: 1 }), prepare('Ana & Nobody')])
      expect((await g.writeSnapshot(open, bad)).status, JSON.stringify(bad)).not.toBe('applied');
    const ready = await g.writeSnapshot(open, prepare(call.pair.name)); if (ready.status !== 'applied') throw new Error(ready.status);
    const { delta, rpg, reservation } = ready.snapshot.save, setup = preparedLiveSetup(delta, rpg)!, ground = groundOf(later.delta, { call: call.pair.id })!;
    expect([setup.rivalName, setup.callV1, setup.groundV1, delta.draft!.rivalAxes]).toEqual([call.pair.name, call.pair, ground, callAxes(call.pair.style)]);
    const set = new LiveMatchRecorder(setup, CONVERGENCE_SCALE);
    while (!set.finished) { const p = set.newPoint(); while (!p.result && set.withinBudget(p)) p.step(null, null); set.complete(p); }
    const record = set.build(); expect(verifyLiveRecord(record).ok).toBe(true);
    for (const callV1 of [undefined, null, { ...call.pair, style: 'magic' }, { ...call.pair, name: 'Ana & Nobody' }, { ...call.pair, v: 2 }]) expect(verifyLiveRecord({ ...record, setup: { ...record.setup, callV1 } } as typeof record).ok, String(callV1)).toBe(false);
    expect(await g.write(ready.snapshot, { type: 'checkpoint', checkpoint: set.checkpoint(), finished: record })).toBe('applied');
    expect((await g.settle(record, reservation!)).status).toBe('applied');
    const save = (await g.open(BASE_SEED)).save as IncSave, world = save.inc!.world!, won = record.outcome.winner === 'near';
    expect(validWorld(world)).toBe(true); expect(world.crown!.n).toBe(1); expect(world.crown!.met[call.pair.id]!.slice(0, 2)).toEqual([Number(won), Number(!won)]); expect(world.crown!.holder?.id).toBe(won ? undefined : call.pair.id);
    expect(renderToStaticMarkup(<CrownShelf state={save.delta} world={world} />)).toContain(call.pair.name);
    // The Crown is a story of its own: the club title stays won.
    expect(save.delta.cleared).toBe(LAST); expect(save.delta.titles).toBe(later.delta.titles);
  });
  it('reads a career from before the Crown was defended', () => { expect(later.inc!.world!.crown).toBeUndefined(); expect(crownOf(later.inc!.world)!.n).toBe(0); expect(validWorld(later.inc!.world!)).toBe(true); });
});

describe('a set of the list while the pair that holds the Crown is still on the way', () => {
  const other = (crown: Crown): CallPairV1 => { const p = worldPairs(ID).find(p => p.id !== crown.holder!.id && !Object.hasOwn(crown.met, p.id))!; return { v: 1, id: p.id, name: p.name, style: p.style }; };
  it('leaves the Crown where it is, won or lost, until the holder has arrived', () => {
    const { crown, seq } = story('ll'), list = other(crown);
    expect(crown.from).toBe(seq + CALL_REST);
    for (let at = seq + 1; at <= crown.from; at++) for (const won of [true, false]) expect(settleCrown({ crown } as WorldBlock, fact(at, list, won), ID), `${at} ${won}`).toBe(crown);
    const back = settleCrown({ crown } as WorldBlock, fact(crown.from + 1, crown.holder!, true), ID)!;
    expect([back.n, back.holder, back.run]).toEqual([crown.n + 1, undefined, 1]);
  });
  it('is not told as a set for the Crown, even against the pair that has just lost it', () => {
    const { crown, seq, met } = story('ll'), past = met.at(-1)!.pair;
    expect(wasCall(crown, fact(seq, past, false))).toBe(true);
    expect(wasCall(crown, fact(crown.from, past, false))).toBe(false);
  });
  it('is settled as an ordinary set of the list in a saved career', async () => {
    const d = later.delta, id = String(d.athlete.createdAtMs), lose = (c: Crown, at: number) => settleCrown({ crown: c } as WorldBlock, fact(at, callerOf(id, c), false), id)!;
    const crown = lose(lose(freshCrown(d.matchSeq - 2), d.matchSeq - 1), d.matchSeq), world = { ...later.inc!.world!, crown };
    const save: IncSave = { ...later, inc: { ...later.inc!, world } }, call = crownCall(d, world)!, list = listDue(d, world)!;
    expect([call.wait, call.taken]).toEqual([CALL_REST, true]);
    const g = await game(save), ready = await g.writeSnapshot(await g.open(BASE_SEED), prepare(list.pair.name));
    if (ready.status !== 'applied') throw new Error(ready.status);
    const { delta, rpg, reservation } = ready.snapshot.save, setup = preparedLiveSetup(delta, rpg)!;
    expect(setup.callV1).toEqual(list.pair);
    const set = new LiveMatchRecorder(setup, CONVERGENCE_SCALE);
    while (!set.finished) { const p = set.newPoint(); while (!p.result && set.withinBudget(p)) p.step(null, null); set.complete(p); }
    const record = set.build();
    expect(await g.write(ready.snapshot, { type: 'checkpoint', checkpoint: set.checkpoint(), finished: record })).toBe('applied');
    expect((await g.settle(record, reservation!)).status).toBe('applied');
    const after = ((await g.open(BASE_SEED)).save as IncSave).inc!.world!;
    expect(validWorld(after)).toBe(true); expect(after.crown).toEqual(crown);
  });
});

describe('what the player is told', () => {
  const at = (results: string) => { const { crown, seq, met } = story(results), state = { cleared: LAST, matchSeq: seq, athlete: { createdAtMs: Number(ID) } } as Parameters<typeof crownCall>[0]; return { crown, state, world: { crown, titles: [], seq, rivals: {} } as unknown as WorldBlock, last: met.at(-1)!.pair }; };
  const band = (results: string) => { const s = at(results); return renderToStaticMarkup(<CrownBand call={crownCall(s.state, s.world)!} />); };
  const result = (results: string) => { const s = at(results); return renderToStaticMarkup(<>{CrownResult({ state: s.state as never, world: s.world, fact: fact(s.state.matchSeq, s.last, results.endsWith('w')) })}</>); };
  it('says who holds the Crown and never which plan to take', () => {
    expect(band('w')).toContain('They came for your Crown'); expect(band('l')).toContain('Win to take it back'); expect(band('ll')).toContain(`Taken from ${at('ll').crown.past}`);
    expect(result('w')).toContain('Crown defended'); expect(result('l')).toContain('They have your Crown'); expect(result('lw')).toContain('The Crown is yours again'); expect(result('ll')).toContain('The Crown has moved on');
    for (const r of ['w', 'ww', 'l', 'll', 'lw', 'www', 'wwww']) expect(band(r) + result(r)).not.toMatch(/aggression|defen[cs]e plan|standard|net_pressure|power|control|agility/i);
  });
  it('shows both faces of any pair of the world', () => {
    for (const name of worldPairs(ID).flatMap(p => p.name.split(' & '))) expect(worldFace(name, undefined, true) ?? FACE_ART[name], name).toBeTruthy();
  });
});
