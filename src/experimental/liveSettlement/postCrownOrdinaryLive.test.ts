import { expect, it } from 'vitest';
import { creditSet, freshRpg } from '../../lib/legacies/progression';
import { incExtension } from '../incrementalV02/extension';
import { CROWN_SERIES_RIVALS } from '../livingWorld7/postCrownSeries';
import { INTEGRATED_RPG_V4 } from '../livePractice/heroMasteryV1';
import { CONVERGENCE_SCALE } from '../livePractice/sportingSetup';
import { createArchiveCareer } from '../v10g/sportFirst';
import { canPlayChampion, lockDeltaTactic, prepareDeltaMatch, settleDeltaMatch, settleDeltaSportingScore } from '../w19/deltaEngine';
import { careerHorizon } from '../waveX2/careerHorizonPlan';
import { exactPostCrownLiveResult } from '../waveX2/rematchPreparation';
import { matchIntent } from '../waveX2/waveX2Model';
import { MemoryAuthority } from './authority';
import { CandidateCareer, type CandidateAction } from './candidateCareer';
import { CANDIDATE_SLOT, decodeCandidate, encodeCandidate, wrapCandidate } from './candidateSave';
import { preparedLiveSetup } from './deltaAdapter';
import { restoreCheckpoint } from './isolation';
import { D23_RPG_KERNEL_V4, LiveMatchRecorder, verifyLiveRecord } from './record';

// Disposable deterministic contract fixture: the ordinary rules create all four
// titles. High initial test attributes shorten setup; no real player's history.
const ext = incExtension('phase2-200', 2);
const [rival, other] = CROWN_SERIES_RIVALS;
function earnedFourthTitle() {
  const base = wrapCandidate(createArchiveCareer(1796800400000, 'sport-stable'));
  const start = ext.prepareInitial!(base).delta;
  let delta = { ...start, athlete: { ...start.athlete, axes: { power: 23, agility: 24, control: 25 } } };
  let rpg = freshRpg();
  for (let i = 0; i < 24 && delta.cleared < 4; i++) {
    const next = settleDeltaMatch(lockDeltaTactic(prepareDeltaMatch(delta, canPlayChampion(delta), 'balanced'), 'balanced'), 'balanced');
    rpg = creditSet(rpg, { id: 'quick:' + next.matchSeq, won: next.wins > delta.wins });
    delta = next;
  }
  expect(delta.cleared).toBe(4);
  expect(delta.localWins).toBe(0);
  const save = ext.reconcile({ ...wrapCandidate(delta), rpg });
  expect(decodeCandidate(encodeCandidate(save))).toEqual(save);
  return save;
}
const fixture = earnedFourthTitle();
function career(a: MemoryAuthority, integratedRpgV1 = true) {
  return new CandidateCareer(a, true, true, ext, true, false, { integratedRpgV1, crownSeries: true });
}
async function open(integratedRpgV1 = true, save = fixture) {
  const a = new MemoryAuthority();
  await a.adopt(CANDIDATE_SLOT, encodeCandidate(save));
  return { a, c: career(a, integratedRpgV1) };
}
const ordinary = (name: string) => ({ kind: 'ordinary' as const, name });
const prepare = { type: 'prepare', postCrownLive: true, courtSideV1: 'left', args: [false, 'patient_defense', undefined, false, rival] } as const;
const playPoint = (rec: LiveMatchRecorder) => {
  const p = rec.newPoint();
  while (!p.result && rec.withinBudget(p)) p.step(null);
  rec.complete(p);
};

it('offers an explicit Live alternative beside named ordinary Quick after the fourth title only in the local integrated profile', () => {
  const state = fixture.delta;
  expect(careerHorizon(state,fixture.rpg,undefined)[0]).toMatchObject({id:'arena-entry',route:'match',have:0,need:2});
  expect(matchIntent(state, ordinary(rival!))).toMatchObject({ live: false, ordinaryName: rival });
  expect(matchIntent(state, ordinary(rival!), true)).toMatchObject({ live: false, ordinaryName: rival, postCrownOrdinaryLive: true });
  expect(matchIntent(state, ordinary(other!), true)).toMatchObject({ ordinaryName: other, postCrownOrdinaryLive: true });
  expect(matchIntent(state, ordinary('Mia & Leo'), true)).toBeNull();
  expect(matchIntent({ ...state, localWins: 2 }, { kind: 'title' }, true)).toMatchObject({ live: false, champion: true });
  expect(matchIntent({ ...state, sportResearch: 'durable-arena' }, ordinary(rival!), true)?.postCrownOrdinaryLive).toBeUndefined();
});

it('keeps the frozen ordinary set and v4 identity across pause, reopen and one real verified settlement', async () => {
  const { a, c } = await open();
  const before = await c.open();
  expect(await c.write(before, { ...prepare, args: [...prepare.args] })).toBe('applied');
  const started = await c.open();
  const setup = preparedLiveSetup(started.save.delta, started.save.rpg);
  expect(setup).toMatchObject({ seq: fixture.delta.matchSeq + 1, frontierIndex: 3, rivalName: rival,
    champion: false, courtSideV1: 'left', heroMasteryV1: INTEGRATED_RPG_V4, styles: { near: 'defensive' } });
  expect(matchIntent(started.save.delta, undefined, true)).toMatchObject({ live: true, rivalName: rival });
  expect(await c.write(started, { type: 'canonical' })).toBe('rejected');
  const rec = new LiveMatchRecorder(setup!, CONVERGENCE_SCALE);
  playPoint(rec);
  expect(await c.write(started, { type: 'checkpoint', checkpoint: rec.checkpoint() })).toBe('applied');
  const reloaded = career(a);
  const pending = await reloaded.open();
  const setupAgain = preparedLiveSetup(pending.save.delta, pending.save.rpg);
  const resumed = restoreCheckpoint(pending.save.interrupted!.checkpoint, setupAgain!, CONVERGENCE_SCALE)!;
  expect(resumed.checkpoint()).toEqual(rec.checkpoint());
  while (!resumed.finished) playPoint(resumed);
  const result = resumed.build();
  expect(result.kernelVersion).toBe(D23_RPG_KERNEL_V4);
  expect(verifyLiveRecord(result)).toMatchObject({ ok: true });
  expect(await reloaded.write(pending, { type: 'checkpoint', checkpoint: resumed.checkpoint(), finished: result })).toBe('applied');
  expect(await reloaded.settle(result, started.save.reservation!)).toMatchObject({ status: 'applied' });
  expect(await reloaded.settle(result, started.save.reservation!)).toMatchObject({ status: 'duplicate', applied: true });
  const after = await reloaded.open();
  expect(encodeCandidate(after.save)).toBe(after.row.payload);
  expect(after.save.delta).toMatchObject({ cleared: 4, matchSeq: fixture.delta.matchSeq + 1, titles: fixture.delta.titles,
    localWins: Number(result.outcome.winner === 'near'), draft: null, last: null });
  expect(after.save.delta.arenaMedals).toEqual(fixture.delta.arenaMedals);
  expect(after.save.delta.tour).toEqual(fixture.delta.tour);
  expect(canPlayChampion(after.save.delta)).toBe(false); // one win is not two
  expect(after.save.rpg?.earnedSets.at(-1)).toBe(result.matchId);
  expect(after.save.result?.source).toBe('live');
  if (after.save.result?.source !== 'live') throw new Error('missing Live receipt');
  const { record, receipt } = after.save.result;
  const score = record.outcome.finalScore;
  const fact = {
    source:'live' as const, rival:record.setup.rivalName, won:record.outcome.winner === 'near', cashCents:receipt.cashCents,
    scoreLabel:`${score.gamesPlayer}–${score.gamesOpponent}`,
  };
  expect(exactPostCrownLiveResult(after.save.delta, fact, record, after.save.rpg?.earnedSets.at(-1))).toBe(true);
  expect(exactPostCrownLiveResult(after.save.delta, { ...fact, rival:other! }, record, after.save.rpg?.earnedSets.at(-1))).toBe(false);
});

it('retains old ordinary Quick and Crown Series, and Live uses the same qualification and reward rules for the same score', async () => {
  const { c } = await open();
  const before = await c.open();
  // A selected receiving side is scoped to the explicit Live action. It must
  // not be accepted as part of the otherwise unchanged ordinary Quick draft.
  expect(await c.write(before, { type: 'prepare', args: [...prepare.args], courtSideV1: 'left' })).toBe('rejected');
  expect(await c.write(before, { type: 'prepare', args: [...prepare.args] })).toBe('applied');
  const quick = await c.open();
  expect(preparedLiveSetup(quick.save.delta, quick.save.rpg)).toBeNull();
  expect(matchIntent(quick.save.delta, undefined, true)?.live).toBe(false);
  expect(await c.write(quick, { type: 'canonical' })).toBe('applied');
  const firstQuick = await c.open();
  const afterFirst = firstQuick.save.delta;
  expect(afterFirst.last?.match.opponentName).toBe(rival);
  expect(afterFirst.localWins).toBe(1);
  expect(canPlayChampion(afterFirst)).toBe(false);
  expect(careerHorizon(afterFirst,firstQuick.save.rpg,undefined)[0]).toMatchObject({id:'arena-entry',route:'match',have:1,need:2});
  const legacy = await open(false);
  expect(await legacy.c.write(await legacy.c.open(), { ...prepare, args: [...prepare.args] })).toBe('rejected');
  const separate = await open(true, firstQuick.save);
  const valid = { ...prepare, args: [false, 'patient_defense', undefined, false, other] } satisfies CandidateAction;
  expect(await separate.c.write(await separate.c.open(), { ...prepare, args: [true, 'balanced'] })).toBe('rejected');
  expect(await separate.c.write(await separate.c.open(), valid)).toBe('applied');
  const live = await separate.c.open();
  const canonical = settleDeltaMatch(lockDeltaTactic(prepareDeltaMatch(afterFirst, false, 'patient_defense', undefined, false, other), 'patient_defense'), 'patient_defense');
  const settled = settleDeltaSportingScore(live.save.delta, canonical.last!.match);
  for (const key of ['wins','localWins','cleared','titles','xp','archive','athlete','world','arenaMedals','tour'] as const) {
    expect(settled[key]).toEqual(canonical[key]);
  }
  expect(settled.localWins).toBe(2);
  expect(canPlayChampion(settled)).toBe(true);
  expect(careerHorizon(settled,firstQuick.save.rpg,undefined)[0]).toMatchObject({id:'arena-medal-glass',choice:{kind:'cup',event:'glass'}});
  expect(canPlayChampion(settled)).toBe(canPlayChampion(canonical));

  expect(await c.write(await c.open(), { type: 'crown-series-start', first: other! })).toBe('applied');
  const series = await c.open();
  expect(await c.write(series, { ...prepare, args: [...prepare.args] })).toBe('rejected');
  expect(await c.write(series, { type: 'crown-series-round', id: series.save.crownSeries!.active!.id, rival: other!, plan: 'balanced' })).toBe('applied');
  expect((await c.open()).save.crownSeries?.active?.rounds[0]?.rival).toBe(other);
});
