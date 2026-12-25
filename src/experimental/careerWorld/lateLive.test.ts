import { beforeAll, describe, expect, it } from 'vitest';
import { newGame, playCareer } from '../../../scripts/economy-pilot/playable';
import { BASE_SEED } from '../../../scripts/economy-pilot/trace';
import type { IncSave } from '../incrementalV02/extension';
import { MemoryAuthority } from '../liveSettlement/authority';
import { CANDIDATE_SLOT, encodeCandidate, settledLiveCup } from '../liveSettlement/candidateSave';
import type { CandidateSnapshot } from '../liveSettlement/candidateCareer';
import { preparedLiveSetup } from '../liveSettlement/deltaAdapter';
import { LiveMatchRecorder } from '../liveSettlement/record';
import { CONVERGENCE_SCALE } from '../livePractice/sportingSetup';
import { arenaLiveReady, canPlayChampion, DELTA_ARENA_EVENTS, deltaFrontier, deltaTourAllowedPlans } from '../w19/deltaEngine';

/** Career World TEST: an Arena cup and a set during a tour are played on court under the same rewards as Quick. */
const saves: IncSave[] = [];
beforeAll(async () => {
  const marks = Array.from({ length: 60 }, (_, i) => i + 61);
  await playCareer(BASE_SEED, 'returning', 'rpg3', 120, 'mixed', s => { saves.push(s); }, marks, .6, 'top', undefined, false, 2, true, false,
    { reputation: true, projects: true, world: true, unified: true });
}, 120_000);
const cupReady = (touring: boolean) => saves.find(s => arenaLiveReady(s.delta) && Boolean(s.delta.tour?.active) === touring)!;
const game = (a: MemoryAuthority) => newGame(a, 'rpg3', false, false, 2, true, true, true, true);
const opened = async (save: IncSave) => {
  const authority = new MemoryAuthority();
  await authority.adopt(CANDIDATE_SLOT, encodeCandidate(save));
  const career = game(authority);
  return { authority, career, snapshot: await career.open(BASE_SEED) };
};
const recorder = (snapshot: CandidateSnapshot) => new LiveMatchRecorder(preparedLiveSetup(snapshot.save.delta, snapshot.save.rpg)!, CONVERGENCE_SCALE);
const auto = (r: LiveMatchRecorder) => { const p = r.newPoint(); while (!p.result && r.withinBudget(p)) p.step(null); r.complete(p); };
const cupOf = (s: IncSave) => {
  const event = DELTA_ARENA_EVENTS.find(e => s.delta.tour?.active ? deltaTourAllowedPlans(s.delta.tour, e).length : true)!;
  return { event, plan: s.delta.tour?.active ? deltaTourAllowedPlans(s.delta.tour, event)[0]! : 'balanced' as const, elite: s.delta.tour?.active?.elite === true };
};

describe('late tour and Arena on court', () => {
  it('plays a tour cup on court, pays exactly the Quick rewards once, and survives a reload at every step', async () => {
    const start = cupReady(true), { event, plan, elite } = cupOf(start);
    const { authority, career, snapshot } = await opened(start);
    const args = [true, plan, event, elite, undefined] as const;
    const ready = await career.writeSnapshot(snapshot, { type: 'prepare', args: [...args], lateLive: true });
    if (ready.status !== 'applied') throw new Error(ready.status);
    const { save } = ready.snapshot;
    expect(save.delta.draft).toMatchObject({ lateLiveV1: 1, courtLawV1: 2, arenaEvent: event, selected: plan });
    expect(await career.write(ready.snapshot, { type: 'canonical' })).toBe('rejected'); // a set on court is never also settled by Quick

    // Leave in the middle: the saved points are the ones that come back.
    const r = recorder(ready.snapshot);
    for (let i = 0; i < 5; i++) auto(r);
    const paused = await career.writeSnapshot(ready.snapshot, { type: 'checkpoint', checkpoint: r.checkpoint() });
    if (paused.status !== 'applied') throw new Error(paused.status);
    const back = await game(authority).open(BASE_SEED);
    expect(back.save.interrupted!.checkpoint.attempts).toHaveLength(r.attempts.length);
    while (!r.finished) auto(r);
    const record = r.build();
    // The cup carries the whole-court marks, so it is paid only after its finished record is saved.
    expect((await career.settle(record, back.save.reservation!)).status).toBe('orphaned');
    expect(await career.write(back, { type: 'checkpoint', checkpoint: r.checkpoint(), finished: record })).toBe('applied');
    expect((await career.settle(record, back.save.reservation!)).status).toBe('applied');
    expect((await career.settle(record, back.save.reservation!)).status).toBe('duplicate');

    const after = (await game(authority).open(BASE_SEED)).save, won = record.outcome.winner === 'near', before = start.delta, d = after.delta;
    const f = deltaFrontier(before);
    expect(d).toMatchObject({ matchSeq: before.matchSeq + 1, wins: before.wins + Number(won), titles: before.titles + Number(won), draft: null, last: null });
    expect(d.localWins).toBe(won ? 0 : before.localWins);
    const cash = d.athlete.economy.lifetimeEarnedCents - before.athlete.economy.lifetimeEarnedCents;
    if (won) expect(cash).toBeGreaterThanOrEqual(f.championWinCents); else expect(cash).toBeLessThanOrEqual(f.championLossCents);
    const cup = settledLiveCup(after)!;
    expect(cup).toMatchObject({ event, elite });
    const active = before.tour!.active!, counts = won && (active.format === 'styles' || cup.measured.achieved);
    expect(JSON.stringify(d.tour) === JSON.stringify(before.tour)).toBe(!counts);
  }, 60_000);

  it('keeps Quick for the same cup unchanged', async () => {
    const start = cupReady(true), { event, plan, elite } = cupOf(start), { career, snapshot } = await opened(start);
    const ready = await career.writeSnapshot(snapshot, { type: 'prepare', args: [true, plan, event, elite, undefined] });
    if (ready.status !== 'applied') throw new Error(ready.status);
    expect(ready.snapshot.save.delta.draft).not.toHaveProperty('lateLiveV1');
    expect(preparedLiveSetup(ready.snapshot.save.delta, ready.snapshot.save.rpg)).toBeNull();
    expect(await career.write(ready.snapshot, { type: 'canonical' })).toBe('applied');
  });

  it('plays a qualifying set on court while the tour stays open', async () => {
    const start = saves.find(s => s.delta.tour?.active && !canPlayChampion(s.delta))!, { authority, career, snapshot } = await opened(start);
    const rival = deltaFrontier(start.delta).ordinaryRivals[0]!.name;
    const prepare = { type: 'prepare' as const, args: [false, 'balanced', undefined, false, rival] as [boolean, 'balanced', undefined, false, string], postCrownLive: true as const };
    expect(await career.write(snapshot, prepare)).toBe('rejected');
    const ready = await career.writeSnapshot(snapshot, { ...prepare, lateLive: true });
    if (ready.status !== 'applied') throw new Error(ready.status);
    const r = recorder(ready.snapshot);
    while (!r.finished) auto(r);
    const record = r.build();
    expect(await career.write(ready.snapshot, { type: 'checkpoint', checkpoint: r.checkpoint(), finished: record })).toBe('applied');
    expect((await career.settle(record, ready.snapshot.save.reservation!)).status).toBe('applied');
    const after = (await game(authority).open(BASE_SEED)).save.delta;
    expect(after.tour).toEqual(start.delta.tour);
    expect(after.localWins).toBe(start.delta.localWins + Number(record.outcome.winner === 'near'));
  }, 60_000);

  it('refuses every other way in: another profile, a cup not earned, an ordinary set without a tour, a forged mark', async () => {
    const start = cupReady(false), { career, snapshot } = await opened(start);
    const rival = deltaFrontier(start.delta).ordinaryRivals[0]!.name;
    expect(await career.write(snapshot, { type: 'prepare', args: [false, 'balanced', undefined, false, rival], postCrownLive: true, lateLive: true })).toBe('rejected');
    expect(await career.write(snapshot, { type: 'prepare', args: [true, 'balanced', undefined, false, undefined], lateLive: true })).toBe('rejected');
    expect(await career.write(snapshot, { type: 'prepare', args: [true, 'balanced', 'glass', true, undefined], lateLive: true })).toBe('rejected');
    const early = saves.find(s => s.delta.cleared === 4 && !canPlayChampion(s.delta))!, second = await opened(early);
    expect(await second.career.write(second.snapshot, { type: 'prepare', args: [true, 'balanced', 'glass', false, undefined], lateLive: true })).toBe('rejected');
    const other = newGame(new MemoryAuthority(), 'rpg3', false, false, 2, true, true, true), fresh = await other.open(BASE_SEED);
    expect(await other.write(fresh, { type: 'prepare', args: [false, 'balanced', undefined, false, undefined], lateLive: true })).toBe('rejected');
  });
});
