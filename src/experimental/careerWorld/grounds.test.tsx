import { renderToStaticMarkup } from 'react-dom/server';
import { beforeAll, describe, expect, it } from 'vitest';
import { newGame, playCareer } from '../../../scripts/economy-pilot/playable';
import { BASE_SEED } from '../../../scripts/economy-pilot/trace';
import type { IncSave } from '../incrementalV02/extension';
import { advanceBall, type Ball } from '../livePractice/ball';
import { hasGroundMark, isGround, type Ground } from '../livePractice/ground';
import { hallClub } from '../livePractice/hallArt';
import { CONVERGENCE_SCALE } from '../livePractice/sportingSetup';
import { MemoryAuthority } from '../liveSettlement/authority';
import type { CandidateAction } from '../liveSettlement/candidateCareer';
import { CANDIDATE_SLOT, encodeCandidate } from '../liveSettlement/candidateSave';
import { preparedLiveSetup } from '../liveSettlement/deltaAdapter';
import { LiveMatchRecorder, verifyLiveRecord } from '../liveSettlement/record';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { DELTA_ARENA_EVENTS } from '../w19/deltaEngine';
import { ClubsWon, GROUND_NAME, GROUNDS, GroundStrip } from './GroundStrip';
import { CUP_HOME, groundOf } from './grounds';
import { rememberRival, validWorld, type SetFact } from './model';

const saves = new Map<number, IncSave>();
beforeAll(async () => {
  await playCareer(BASE_SEED, 'returning', 'rpg3', 60, 'mixed', (s, n) => { saves.set(n, s); }, Array.from({ length: 60 }, (_, i) => i + 1), .6, 'top', undefined, false, 2, true, false,
    { reputation: true, projects: true, world: true, unified: true });
}, 90_000);
const LAST = FRONTIERS.length, [bruno, santi] = FRONTIERS.at(-1)!.ordinaryRivals.map(r => r.name) as [string, string];
const crowned = (matchSeq: number, more = {}) => ({ cleared: LAST, matchSeq, arenaMedals: [...DELTA_ARENA_EVENTS], tour: undefined, ...more }) as Parameters<typeof groundOf>[0];
const game = async (save: IncSave) => { const a = new MemoryAuthority(); await a.adopt(CANDIDATE_SLOT, encodeCandidate(save)); return { a, g: newGame(a, 'rpg3', false, false, 2, true, true, true, true) }; };

describe('the ball', () => {
  const fall = (ground?: Ground): Ball => ({ x: 0, y: 2, z: 3, vx: 0, vy: 0, vz: 6, hitter: 'far', bounced: false, offGlass: false, ...(ground === undefined ? {} : { ground }) });
  /** Height after the bounce and speed off the back glass. */
  const flight = (ground?: Ground) => { const b = fall(ground); let top = 0, back = 0; for (let i = 0; i < 400 && !b.offGlass; i++) { if (advanceBall(b, 1 / 120)) break; if (b.bounced) top = Math.max(top, b.y); } if (b.offGlass) back = -b.vz; return { top, back }; };
  it('stays low in the hall, sits up on clay and comes off the glass by the sea', () => {
    const [hall, clay, coast, arena] = GROUNDS.map(flight);
    expect(hall!.top).toBeLessThan(arena!.top * .75); expect(clay!.top).toBeGreaterThan(arena!.top * 1.2); expect(coast!.back).toBeGreaterThan(arena!.back * 1.15);
  });
  it('plays in the Arena exactly as without the mark', () => { expect(flight(3)).toEqual(flight()); });
});

describe('the calendar of the clubs', () => {
  it('starts with the Crown', () => { expect(groundOf({ ...crowned(20), cleared: LAST - 1 }, { rival: 'Lina & Hugo' })).toBeUndefined(); });
  it('takes both pairs to every club and never puts them at the same one', () => {
    for (const pair of [bruno, santi]) expect(new Set(Array.from({ length: 8 }, (_, n) => groundOf(crowned(60 + n), { rival: pair }))).size).toBe(4);
    for (let n = 50; n < 70; n++) expect(groundOf(crowned(n), { rival: bruno })).not.toBe(groundOf(crowned(n), { rival: santi }));
    // The pairs come in turn by default, and even then each of them is met everywhere.
    for (const odd of [0, 1]) expect(new Set(Array.from({ length: 4 }, (_, n) => groundOf(crowned(60 + 2 * n + odd), { rival: odd ? santi : bruno }))).size).toBe(4);
  });
  it('gives a tour three clubs and moves the next tour on', () => {
    const tour = (styles: number, elite: number) => DELTA_ARENA_EVENTS.map(event => groundOf(crowned(80, { tour: { completed: { styles, mastery: 0 }, eliteCompleted: { styles: 0, mastery: elite } } }), { event }));
    expect(tour(0, 0)).toEqual([0, 1, 2]); expect(tour(1, 0)).toEqual([1, 2, 3]); expect(tour(1, 2)).toEqual([3, 0, 1]);
    expect(groundOf(crowned(50, { arenaMedals: ['glass'] }), { event: 'overhead' })).toBe(3);
  });
  it('keeps a home for every cup and an evening at the pair\'s own club', () => {
    expect(['league', 'open', 'regional', 'national', 'world'].map(ranked => groundOf(crowned(70), { ranked: ranked as 'league' }))).toEqual(Object.values(CUP_HOME));
    expect(groundOf(crowned(70), { rival: 'Lina & Hugo', revisit: 1 })).toBe(1);
  });
});

describe('a set on a club court', () => {
  it('is announced, prepared, played, verified and remembered at the same club', async () => {
    const save = [...saves.values()].find(s => s.delta.cleared === LAST && !s.delta.tour?.active)!, { g } = await game(save);
    const pair = [bruno, santi].find(p => groundOf(save.delta, { rival: p }) !== 3)!, ground = groundOf(save.delta, { rival: pair })!;
    const ready = await g.writeSnapshot(await g.open(BASE_SEED), { type: 'prepare', args: [false, 'balanced', undefined, false, pair], postCrownLive: true } as CandidateAction);
    if (ready.status !== 'applied') throw new Error(ready.status);
    const { delta, rpg, reservation } = ready.snapshot.save, setup = preparedLiveSetup(delta, rpg)!;
    expect([delta.draft!.groundV1, setup.groundV1, hallClub({ frontierIndex: 3 }, setup)]).toEqual([ground, ground, ground]);
    const set = new LiveMatchRecorder(setup, CONVERGENCE_SCALE);
    while (!set.finished) { const p = set.newPoint(); expect(p.ball.ground).toBe(ground); while (!p.result && set.withinBudget(p)) p.step(null, null); set.complete(p); }
    const record = set.build();
    expect(verifyLiveRecord(record).ok).toBe(true);
    for (const bad of [4, null, '1']) expect(verifyLiveRecord({ ...record, setup: { ...record.setup, groundV1: bad } }).ok).toBe(false);
    expect(await g.write(ready.snapshot, { type: 'checkpoint', checkpoint: set.checkpoint(), finished: record })).toBe('applied');
    expect((await g.settle(record, reservation!)).status).toBe('applied');
    const world = (await g.open(BASE_SEED)).save as IncSave, memory = world.inc!.world!.rivals[pair]!;
    expect(memory.at).toEqual(record.outcome.winner === 'near' ? { [ground]: 1 } : undefined);
  }, 60_000);
  it('does not exist before the Crown', async () => {
    const save = [...saves.values()].find(s => s.delta.cleared === 1)!, { g } = await game(save);
    const ready = await g.writeSnapshot(await g.open(BASE_SEED), { type: 'prepare', args: [false, 'balanced', undefined, false] } as CandidateAction);
    if (ready.status !== 'applied') throw new Error(ready.status);
    expect(hasGroundMark(ready.snapshot.save.delta.draft)).toBe(false);
  });
  it('counts wins by club only, and an unknown club spoils the save', () => {
    const fact = (x: Partial<SetFact>): SetFact => ({ seq: 1, live: true, rival: bruno, won: true, gamesFor: 4, gamesAgainst: 2, champion: false, ranked: false, veteran: false, ...x });
    const memory = [fact({ ground: 1 }), fact({ seq: 2, ground: 2, won: false, gamesFor: 1, gamesAgainst: 4 }), fact({ seq: 3, ground: 1 }), fact({ seq: 4 })].reduce<ReturnType<typeof rememberRival> | undefined>(rememberRival, undefined)!;
    expect(memory.at).toEqual({ 1: 2 });
    const world = { ...saves.get(60)!.inc!.world! }, w = (at: unknown) => ({ ...world, rivals: { ...world.rivals, [bruno]: { ...memory, at } } });
    expect([validWorld(w({ 1: 2 })), validWorld(w({ 4: 1 })), validWorld(w({ 1: 0 })), validWorld(w({}))]).toEqual([true, false, false, false]);
    expect([0, 3, 4, '1', undefined].map(isGround)).toEqual([true, true, false, false, false]);
  });
});

it('shows the club, the bounce and where the pair has been beaten, without naming a plan', () => {
  for (const ground of GROUNDS) {
    const html = renderToStaticMarkup(<GroundStrip ground={ground} rival={bruno} />);
    expect(html).toContain(GROUND_NAME[ground]); expect(html).not.toMatch(/Standard|Aggression|Defence|\bplan\b/i); expect(html).not.toContain('data-won');
  }
  const won = renderToStaticMarkup(<ClubsWon rival={bruno} memory={{ first: [1, 1, 4, 2], last: [1, 1, 4, 2], run: 1, plans: {}, at: { 1: 1, 3: 2 } }} />);
  expect(won.match(/data-won/g)).toHaveLength(2); expect(won).toContain('beaten at: Clay Circuit, Champions Arena');
});
