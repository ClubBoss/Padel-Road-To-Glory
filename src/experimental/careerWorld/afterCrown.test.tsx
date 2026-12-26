import { beforeAll, describe, expect, it } from 'vitest';
import { newGame, playCareer } from '../../../scripts/economy-pilot/playable';
import { BASE_SEED } from '../../../scripts/economy-pilot/trace';
import type { IncSave } from '../incrementalV02/extension';
import { CONVERGENCE_SCALE } from '../livePractice/sportingSetup';
import { MemoryAuthority } from '../liveSettlement/authority';
import { leagueOpen, type CandidateAction } from '../liveSettlement/candidateCareer';
import { CANDIDATE_SLOT, encodeCandidate } from '../liveSettlement/candidateSave';
import { preparedLiveSetup } from '../liveSettlement/deltaAdapter';
import { LiveMatchRecorder } from '../liveSettlement/record';
import { worldStart } from '../longTerm/actualWorldRanking';
import { GUESTS, worldPairs } from '../longTerm/callPair';
import { CUP_GATE } from '../longTerm/rankedCup';
import { DIVISION_WINS, divisionPairs, leagueRoad, type RankedWorldV1 } from '../longTerm/rankedWorld';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { canPlayChampion, LEAGUE_PURSE } from '../w19/deltaEngine';
import { crownCall, type Crown } from './crown';
import { GUEST_STORIES, EVENINGS } from './guestStories';
import { GUEST_EVERY, guestVisit, OPEN_STORIES, settleGuest, validGuests } from './guests';
import { validWorld, type SetFact, type WorldBlock } from './model';
import { seasonEvents } from './season';
import { worldPlace } from './worldPlace';
import type { LongTermView } from '../longTerm/context';

const LAST = FRONTIERS.length;
let later: IncSave, id: string;
beforeAll(async () => {
  const saves: IncSave[] = [];
  await playCareer(BASE_SEED, 'returning', 'rpg3', 60, 'mixed', s => { saves.push(s); }, Array.from({ length: 60 }, (_, i) => i + 1), .6, 'top', undefined, false, 2, true, false,
    { reputation: true, projects: true, world: true, unified: true });
  later = saves.filter(s => s.delta.cleared === LAST && !s.delta.tour?.active && !canPlayChampion(s.delta)).at(-1)!; id = String(later.delta.athlete.createdAtMs);
}, 90_000);
/** The same career after `won` won and `lost` lost sets for the Crown. The next pair is still on the way. */
const crowned = (won: number, lost = 0, more: Partial<WorldBlock> = {}): IncSave => {
  const pairs = worldPairs(id), n = won + lost, met: Crown['met'] = Object.fromEntries(Array.from({ length: n }, (_, i) => [pairs[i]!.id, [Number(i < won), Number(i >= won), i, pairs[i]!.style, i < won ? 'balanced' : ''] as const]));
  const s = later, crown: Crown = { n, from: s.delta.matchSeq + 2, run: lost ? 0 : won, best: won, met };
  return { ...s, inc: { ...s.inc!, world: { ...s.inc!.world!, crown, ...more } } } as IncSave;
};
const game = async (save: IncSave) => { const a = new MemoryAuthority(); await a.adopt(CANDIDATE_SLOT, encodeCandidate(save)); const g = newGame(a, 'rpg3', false, false, 2, true, true, true, true); return { g, open: await g.open(BASE_SEED) }; };
type Game = Awaited<ReturnType<typeof game>>;
const play = async ({ g, open }: Game, action: CandidateAction) => {
  const ready = await g.writeSnapshot(open, action); if (ready.status !== 'applied') throw new Error(ready.status);
  const { delta, rpg, reservation } = ready.snapshot.save, set = new LiveMatchRecorder(preparedLiveSetup(delta, rpg)!, CONVERGENCE_SCALE);
  while (!set.finished) { const p = set.newPoint(); while (!p.result && set.withinBudget(p)) p.step(null, null); set.complete(p); }
  const record = set.build();
  expect(await g.write(ready.snapshot, { type: 'checkpoint', checkpoint: set.checkpoint(), finished: record })).toBe('applied');
  expect((await g.settle(record, reservation!)).status).toBe('applied');
  return { draft: delta.draft!, record, won: record.outcome.winner === 'near', open: await g.open(BASE_SEED) };
};
const visit = (s: IncSave) => crownCall(s.delta, s.inc!.world!);

describe('old friends between two calls for the Crown', () => {
  it('come after every second call, tell one of three open stories and end after five evenings', () => {
    expect(visit(crowned(1))!.guest).toBeUndefined();
    const first = visit(crowned(2))!; expect(first).toMatchObject({ wait: 0, taken: false, guest: { evening: 1 } });
    let guests: WorldBlock['guests'] = undefined; const evenings: string[] = [];
    for (let n = 2; n < 80; n += GUEST_EVERY) {
      const s = crowned(n, 0, guests ? { guests } : {}), met = visit(s)!.guest; if (!met) break;
      evenings.push(met.pair.id); guests = settleGuest(s.inc!.world!, { call: { v: 1, ...met.pair }, won: n % 4 === 0 } as unknown as SetFact);
      expect(validGuests(guests, n)).toBe(true); expect(guestVisit(s.delta, { ...s.inc!.world!, guests }, s.inc!.world!.crown!)).toBeUndefined();
      expect(Object.values(guests!).filter(g => g[0] < EVENINGS).length).toBeLessThanOrEqual(OPEN_STORIES);
    }
    for (const g of new Set(evenings)) expect(evenings.filter(x => x === g).length).toBeLessThanOrEqual(EVENINGS);
    expect(new Set(evenings).size).toBeGreaterThan(OPEN_STORIES);
  });
  it('let an open Arena cup go first, but not one that can only be won again', () => {
    const s = crowned(2), at = (medals: string[], tour?: object) => crownCall({ ...s.delta, localWins: 2, arenaMedals: medals, tour } as unknown as typeof s.delta, s.inc!.world!)!.guest;
    expect(at(['glass'])).toBeUndefined(); expect(at(['glass', 'overhead', 'precision'], { active: { rounds: [] } })).toBeUndefined();
    expect(at(['glass', 'overhead', 'precision'])).toMatchObject({ evening: 1 });
  });
  it('wait while somebody else holds the Crown', () => {
    const s = crowned(2), pair = worldPairs(id)[2]!, world = s.inc!.world!, crown = { ...world.crown!, run: 0, holder: { v: 1 as const, id: pair.id, name: pair.name, style: pair.style }, lost: 0 };
    expect(crownCall(s.delta, { ...world, crown })!.guest).toBeUndefined();
  });
  it('have five evenings with their own words for each pair', () => {
    for (const g of GUESTS) { const all = GUEST_STORIES[g.id]!; expect(all, g.name).toHaveLength(EVENINGS); expect(new Set(all.flat()).size).toBe(EVENINGS * 3); }
  });
  it('are played on court and remembered, and the Crown is not at stake', async () => {
    const s = crowned(2), call = visit(s)!, { won, draft, open } = await play(await game(s), { type: 'prepare', args: [false, 'balanced', undefined, false, call.pair.name], postCrownLive: true, crownCall: true } as CandidateAction);
    expect(draft.callV1).toEqual(call.pair);
    const world = (open.save as IncSave).inc!.world!; expect(validWorld(world)).toBe(true);
    expect(world.guests).toEqual({ [call.pair.id]: [1, Number(won), 2] }); expect(world.crown).toEqual(s.inc!.world!.crown);
    for (const guests of [{ g99: [1, 0, 2] }, { [call.pair.id]: [6, 0, 2] }, { [call.pair.id]: [1, 2, 2] }, { [call.pair.id]: [1, 0, 3] }, []]) expect(validWorld({ ...world, guests } as never), JSON.stringify(guests)).toBe(false);
  });
});

describe('the road from the Crown to the World League', () => {
  const start = async (s: IncSave, action: CandidateAction) => { const { g, open } = await game(s); return (await g.writeSnapshot(open, action)).status; };
  it('opens the Open Cup by sets won for the Crown, whatever was lost, and the League only after the World Cup', async () => {
    expect(await start(crowned(CUP_GATE.open - 1, 6), { type: 'ranked-cup-start' })).not.toBe('applied');
    expect(await start(crowned(CUP_GATE.open, 6), { type: 'ranked-cup-start' })).toBe('applied');
    expect(await start(crowned(60), { type: 'ranked-world-start' })).not.toBe('applied');
    expect(leagueOpen(crowned(60) as never)).toBe(false);
  });
  /** A career that entered the League before it had divisions. */
  const league = (events: readonly { div?: 1 | 2 | 3; won: number }[]) => ({ v: 1, identity: id, nextOrdinal: events.length + 1, cancelled: [], completed: events.map((e, i) => ({ ordinal: i + 1, startedSeq: 1 + 2 * i, legs: [0, 1].map(l => ({ won: l < e.won })), ...(e.div ? { div: e.div } : {}) })) } as unknown as RankedWorldV1);
  it('leaves the League open for a career that has been in it', () => {
    expect(leagueOpen({ ...crowned(0), rankedWorldV1: league([{ won: 0 }]) } as never)).toBe(true);
    expect(leagueRoad(league([{ won: 2 }, { won: 2 }]))).toEqual({ div: 3, have: 0, need: DIVISION_WINS[3] });
  });
  it('adds up the wins of a division over events and takes none away', () => {
    expect(leagueRoad(league([{ div: 3, won: 1 }, { div: 3, won: 0 }, { div: 3, won: 2 }]))).toEqual({ div: 3, have: 3, need: DIVISION_WINS[3] });
    const through = (...divs: (1 | 2 | 3)[]) => divs.flatMap(div => Array.from({ length: Math.ceil(DIVISION_WINS[div] / 2) }, () => ({ div, won: 2 })));
    expect(leagueRoad(league([...through(3), { div: 2, won: 1 }]))).toEqual({ div: 2, have: 1, need: DIVISION_WINS[2] });
    const all = through(3, 2, 1);
    expect(leagueRoad(league(all)).div).toBe(0);
  });
  it('gives each division other pairs, the same ones every time', () => {
    const field = (div: 1 | 2 | 3) => new Set(Array.from({ length: 8 }, (_, n) => divisionPairs(id, n + 1, div)).flatMap(p => p.map(x => x.id)));
    const [one, two, three] = [field(1), field(2), field(3)]; expect(one.size).toBeGreaterThan(4); expect(three.size).toBeGreaterThan(4);
    for (let n = 1; n < 9; n++) for (const div of [1, 2, 3] as const) { const [a, b] = divisionPairs(id, n, div); expect(a.id).not.toBe(b.id); }
    expect(two.size).toBeGreaterThan(4);
  });
  it('plays a League set against the pair that was drawn, for the pay of the division', async () => {
    // An event that was left before its first set: enough for the League to stay open.
    const s0 = crowned(4), s = { ...s0, rankedWorldV1: { v: 1, identity: s0.identity, nextOrdinal: 2, completed: [], cancelled: [{ ordinal: 1, startedSeq: later.delta.matchSeq, legs: [] }] } } as unknown as IncSave;
    const [pair] = divisionPairs(s0.identity, 2, 3), { g, open: idle } = await game(s), begun = await g.writeSnapshot(idle, { type: 'ranked-world-start' }); if (begun.status !== 'applied') throw new Error(begun.status);
    const { won, draft, open } = await play({ g, open: begun.snapshot }, { type: 'prepare-ranked-world', ordinal: 2, leg: 0, plan: 'balanced' });
    expect(draft).toMatchObject({ rivalName: pair.name, callV1: pair, rankedEventV1: { ordinal: 2, leg: 0, div: 3 } });
    const save = open.save as IncSave; expect(save.rankedWorldV1!.active).toMatchObject({ ordinal: 2, div: 3, legs: [{ won, rivalId: pair.id }] });
    expect(leagueRoad(save.rankedWorldV1)).toEqual({ div: 3, have: Number(won), need: DIVISION_WINS[3] });
    expect(LEAGUE_PURSE[3][0]).toBeGreaterThan(FRONTIERS.at(-1)!.ordinaryWinCents); expect(LEAGUE_PURSE[1][0]).toBeGreaterThan(LEAGUE_PURSE[2][0]);
    // The Crown is another story: a set of the League does not count for it.
    expect(save.inc!.world!.crown).toEqual(s.inc!.world!.crown);
  });
});

describe('the place in the world right after the Crown', () => {
  it('starts at the bottom of the list and names what the first cup brings', () => {
    const startRank = worldStart(id)!, place = worldPlace({ startRank } as unknown as LongTermView, undefined, { titles: {}, open: [], begun: false, defended: 0 })!;
    expect(place.place).toBe(place.of); expect(place.points).toBe(0); expect(place.next!.name).toBe('Open Cup'); expect(place.next!.place).toBeLessThan(place.place);
    expect(worldPlace(undefined, undefined, undefined)).toBeUndefined();
  });
});

describe('what a closed event says', () => {
  const base = { titles: {}, history: [], access: { open: { ready: false, reason: 'defences-required' } }, can: [] } as unknown as Parameters<typeof seasonEvents>[0];
  it('counts the sets for the Crown, and names the open tour with a way out', () => {
    const at = { ...base, road: { defended: 2, gate: { tier: 'open', need: 3 }, division: { div: 3, have: 0, need: 4, open: false } } } as typeof base;
    expect(seasonEvents(at)[0]).toMatchObject({ id: 'open', state: 'locked', need: ['Win 1 more set for your Crown', expect.any(String)], way: { have: 2, need: 3 } });
    expect(seasonEvents(at).at(-1)).toMatchObject({ id: 'league', need: ['Win the World Cup', expect.any(String)] });
    const toured = seasonEvents({ ...base, access: { open: { ready: true, roster: [] } }, tour: { name: 'Styles Tour', won: 1, of: 3 } } as typeof base)[0]!;
    expect(toured).toMatchObject({ state: 'locked', tour: true }); expect(toured.need![0]).toBe('Finish the Styles Tour (1/3) or leave it');
  });
});
