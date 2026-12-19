import { describe, expect, it } from 'vitest';
import { BASE_RACKET_V1, CONTROL_RACKET_V1, POWER_RACKET_V1 } from '../bplus/racketChoiceV1';
import { incExtension } from '../incrementalV02/extension';
import { clubhouseLiveIntegratedRpgEnabled } from '../livePractice/heroMasteryV1';
import { RACKET_D23_RPG_V2 } from '../livePractice/simulation';
import { CONVERGENCE_SCALE, executionForSetup, validLiveRacketVariantSetup } from '../livePractice/sportingSetup';
import { availableSp } from '../../lib/legacies/progression';
import { MemoryAuthority } from './authority';
import { CandidateCareer } from './candidateCareer';
import { decodeCandidate, encodeCandidate } from './candidateSave';
import { preparedLiveSetup } from './deltaAdapter';
import { checkpointScale } from './finishCareer';
import { restoreCheckpoint } from './isolation';
import { D23_RPG_KERNEL_V2, LiveMatchRecorder, verifyLiveRecord } from './record';

// DISPOSABLE ENGINEERING FIXTURE: a fresh in-memory career created by this test only.
// Every point, award and choice below is produced by the real authority from zero; nothing
// here is an owner save or earned progression of a real player.
const now = 1797000023000;
const extension = incExtension('phase2-200', 2);
const integrated = (store: MemoryAuthority, flag = true, changeover = false) =>
  new CandidateCareer(store, true, true, extension, true, false, { integratedRpgV1: flag, liveChangeover: changeover });
const racketOnly = (store: MemoryAuthority) =>
  new CandidateCareer(store, true, true, extension, true, false, { racketChoiceV1: true });
const setupOf = (snapshot: Awaited<ReturnType<CandidateCareer['open']>>) =>
  preparedLiveSetup(snapshot.save.delta, snapshot.save.rpg)!;

async function playOne(g: CandidateCareer) {
  expect(await g.write(await g.open(now), { type: 'prepare', args: [false, 'balanced'] })).toBe('applied');
  const prep = await g.open(now);
  const setup = setupOf(prep);
  const rec = new LiveMatchRecorder(setup, CONVERGENCE_SCALE);
  while (!rec.finished) { const p = rec.newPoint(); while (!p.result && rec.withinBudget(p)) p.step(null); rec.complete(p); }
  const record = rec.build();
  if (setup.heroMasteryV1 !== undefined || setup.racketVariantV1 !== undefined) {
    expect(await g.settle(record, prep.save.reservation!)).toMatchObject({ status: 'orphaned' }); // unbound marked set
    expect(await g.write(prep, { type: 'checkpoint', checkpoint: rec.checkpoint(), finished: record })).toBe('applied');
  }
  expect(await g.settle(record, prep.save.reservation!)).toMatchObject({ status: 'applied' });
  return { prep, setup, record };
}

describe('D23 Integrated Sporting RPG v1 authority', () => {
  it('opts in only on one exact local playtest flag', () => {
    expect(clubhouseLiveIntegratedRpgEnabled('/playtest', '127.0.0.1', new URLSearchParams('rpgLive1=1'))).toBe(true);
    for (const [path, host, query] of [
      ['/convergence/cup', '127.0.0.1', 'rpgLive1=1'], ['/playtest', '1.2.3.4', 'rpgLive1=1'],
      ['/playtest', 'localhost', 'rpgLive1=1&rpgLive1=1'], ['/playtest', 'localhost', 'rpgLive1=0'], ['/playtest', '127.0.0.1', ''],
    ]) expect(clubhouseLiveIntegratedRpgEnabled(path!, host!, new URLSearchParams(query))).toBe(false);
  });

  it('develops, specializes, equips an earned racket model and plays verified Live in one save', async () => {
    const store = new MemoryAuthority();
    const g = integrated(store, true, true);

    // 1. Every admitted ordinary Live set is bound to the integrated kernel, even before any option.
    const first = await playOne(g);
    expect(first.prep.save.delta.draft?.heroMasteryV1).toBe(3);
    expect(executionForSetup(first.setup, CONVERGENCE_SCALE)).toBe(RACKET_D23_RPG_V2);
    expect(first.setup.opponentPolicyV1).toBeDefined(); // the existing rival profile roster, unchanged
    expect(first.setup.progression?.tendency).toBeUndefined();
    expect(first.record.kernelVersion).toBe(D23_RPG_KERNEL_V2);
    expect(verifyLiveRecord(first.record)).toMatchObject({ ok: true });

    // 2. Earned racket offer from the real first-win case, then the integrated-only Power model.
    let after = await g.open(now);
    for (let i = 0; i < 4 && !after.save.delta.archive?.racketChoiceV1; i += 1) { await playOne(g); after = await g.open(now); }
    const offer = after.save.delta.archive!.racketChoiceV1!;
    expect(offer).toBeDefined();
    const choose = { type: 'choose-racket-v1' as const, reviewed: offer, revision: after.save.delta.archive!.revision, model: POWER_RACKET_V1 };
    expect(await g.write(after, choose)).toBe('applied');
    expect((await g.open(now)).save.delta.archive?.racketChoiceV1?.selected).toBe(POWER_RACKET_V1);
    expect(await g.write(await g.open(now), { type: 'equip', model: BASE_RACKET_V1 })).toBe('applied');

    // 3. Athlete development: an earned point into Agility, learn Net Rush free, equip it with one refundable point.
    let snap = await g.open(now);
    for (let i = 0; i < 4 && availableSp(snap.save.rpg!) < 2; i += 1) { await playOne(g); snap = await g.open(now); }
    expect(availableSp(snap.save.rpg!)).toBeGreaterThanOrEqual(2);
    expect(await g.write(snap, { type: 'toggle-net-rush' })).toBe('rejected'); // not learned yet
    expect(await g.write(await g.open(now), { type: 'learn-net-rush' })).toBe('rejected'); // no permanent Agility yet
    expect(await g.write(await g.open(now), { type: 'allocate', axis: 'agility' })).toBe('applied');
    expect(await g.write(await g.open(now), { type: 'learn-net-rush' })).toBe('applied');
    const spBefore = availableSp((await g.open(now)).save.rpg!);
    expect(await g.write(await g.open(now), { type: 'toggle-net-rush' })).toBe('applied');
    const equipped = await g.open(now);
    expect(equipped.save.rpg).toMatchObject({ learnedNetRush: true, activeNetRush: true });
    expect(availableSp(equipped.save.rpg!)).toBe(spBefore - 1);
    expect(decodeCandidate(encodeCandidate(equipped.save))).toEqual(equipped.save);

    // 4. The next ordinary Live set executes all of it: specialization, Agility rank, Power racket vector.
    expect(await g.write(equipped, { type: 'prepare', args: [false, 'balanced'] })).toBe('applied');
    const staged = await g.open(now);
    const setup = setupOf(staged);
    expect(setup.heroMasteryV1).toBe(3);
    expect(setup.progression?.tendency).toBe('net_attacker');
    expect(setup.racketVariantV1).toBe(POWER_RACKET_V1);
    const { racketChoiceV1: _choice, ...plainArchive } = staged.save.delta.archive!;
    const plain = preparedLiveSetup({ ...staged.save.delta, archive: plainArchive }, staged.save.rpg)!;
    const a = setup.athletes[0].effective, b = plain.athletes[0].effective;
    expect([a.power - b.power, a.agility - b.agility, a.control - b.control].map(v => Math.round(v * 100))).toEqual([20, 0, -20]);

    // 5. Interrupt, resume from the saved checkpoint, finish, verify and settle exactly once.
    const rec = new LiveMatchRecorder(setup, CONVERGENCE_SCALE);
    const advance = () => { const p = rec.newPoint(); while (!p.result && rec.withinBudget(p)) p.step(null); rec.complete(p); };
    while (!rec.changeoverAvailable && !rec.finished) advance();
    expect(rec.changeoverAvailable).toBe(true);
    expect(await g.write(staged, { type: 'checkpoint', checkpoint: rec.checkpoint() })).toBe('applied');
    const beforeChange = await g.open(now);
    expect(rec.chooseChangeover('patient_defense')).toBe(true);
    expect(await g.write(beforeChange, { type: 'checkpoint', checkpoint: rec.checkpoint() })).toBe('applied');
    const resumed = await integrated(store, true, true).open(now);
    const cp = resumed.save.interrupted!.checkpoint;
    expect(cp.heroMasteryV1).toBe(3);
    expect(checkpointScale(setupOf(resumed), cp)).toBe(CONVERGENCE_SCALE);
    expect(restoreCheckpoint(cp, setupOf(resumed), CONVERGENCE_SCALE)?.checkpoint()).toEqual(cp);
    while (!rec.finished) advance();
    const final = rec.build();
    expect(final.kernelVersion).toBe(D23_RPG_KERNEL_V2);
    expect(final.changeover?.plan).toBe('patient_defense');
    expect(verifyLiveRecord(final)).toMatchObject({ ok: true });
    expect(verifyLiveRecord({ ...final, kernelVersion: 'live-kernel-d23-hero-soft-angle-v1' })).toMatchObject({ ok: false, reason: 'kernel_mismatch' });
    expect(await g.write(resumed, { type: 'checkpoint', checkpoint: rec.checkpoint(), finished: final })).toBe('applied');
    expect(await g.settle(final, staged.save.reservation!)).toMatchObject({ status: 'applied' });
    expect(await g.settle(final, staged.save.reservation!)).toMatchObject({ status: 'duplicate', applied: true });
    const warm = await g.open(now);
    expect(encodeCandidate(warm.save)).toBe(warm.row.payload);
    expect(warm.save.rpg).toMatchObject({ learnedNetRush: true, activeNetRush: true });
    expect(warm.save.result).toMatchObject({ source: 'live', record: { setup: { racketVariantV1: POWER_RACKET_V1, heroMasteryV1: 3 } } });

    // 6. Unequipping refunds the point; the next preparation drops the option.
    expect(await g.write(warm, { type: 'toggle-net-rush' })).toBe('applied');
    const off = await g.open(now);
    expect(off.save.rpg?.activeNetRush).toBeUndefined();
    expect(availableSp(off.save.rpg!)).toBe(availableSp(warm.save.rpg!) + 1);
  }, 60000);

  it('keeps every earlier route closed to the integrated options', async () => {
    const store = new MemoryAuthority();
    const g = racketOnly(store);
    await playOne(g);
    await playOne(g);
    expect(await g.write(await g.open(now), { type: 'allocate', axis: 'agility' })).toBe('applied');
    expect(await g.write(await g.open(now), { type: 'learn-net-rush' })).toBe('rejected');
    const s = await g.open(now);
    const offer = s.save.delta.archive?.racketChoiceV1;
    if (offer) expect(await g.write(s, { type: 'choose-racket-v1', reviewed: offer, revision: s.save.delta.archive!.revision, model: POWER_RACKET_V1 })).toBe('rejected');
    expect(s.save.delta.draft?.heroMasteryV1).toBeUndefined();
    // The Power model and a tendency are refused outside the integrated preparation.
    expect(await g.write(s, { type: 'prepare', args: [false, 'balanced'] })).toBe('applied');
    const setup = setupOf(await g.open(now));
    expect(setup.heroMasteryV1).toBeUndefined();
    expect(validLiveRacketVariantSetup({ ...setup, racketVariantV1: POWER_RACKET_V1 }, CONVERGENCE_SCALE)).toBe(false);
    expect(validLiveRacketVariantSetup({ ...setup, racketVariantV1: CONTROL_RACKET_V1, heroMasteryV1: 2 }, CONVERGENCE_SCALE)).toBe(true);
    expect(() => new LiveMatchRecorder({ ...setup, progression: { endurance: 0, angle: false, tendency: 'net_attacker' } }, CONVERGENCE_SCALE))
      .toThrow('Unsupported hero mastery preparation');
  }, 30000);
});
