import { describe, expect, it } from 'vitest';
import { BASE_RACKET_V1, CONTROL_RACKET_V1, POWER_RACKET_V1, POWER_RACKET_V2 } from '../bplus/racketChoiceV1';
import { incExtension } from '../incrementalV02/extension';
import { clubhouseLiveDepthPilotEnabled, clubhouseLiveIntegratedRpgEnabled } from '../livePractice/heroMasteryV1';
import { RACKET_D23_RPG_V4 } from '../livePractice/simulation';
import { CONVERGENCE_SCALE, executionForSetup, validLiveRacketVariantSetup } from '../livePractice/sportingSetup';
import { availableSp, permanentRank, techniqueTier } from '../../lib/legacies/progression';
import { MemoryAuthority } from './authority';
import { CandidateCareer } from './candidateCareer';
import { decodeCandidate, encodeCandidate } from './candidateSave';
import { preparedLiveSetup } from './deltaAdapter';
import { checkpointScale } from './finishCareer';
import { restoreCheckpoint } from './isolation';
import { D23_RPG_KERNEL_V2, D23_RPG_KERNEL_V3, D23_RPG_KERNEL_V4, LiveMatchRecorder, verifyLiveRecord } from './record';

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

  it('keeps depth off outside one exact loopback playtest opt-in', () => {
    const local = (str: string) => new URLSearchParams(str);
    expect(clubhouseLiveDepthPilotEnabled('/playtest', '127.0.0.1', local('rpgLive1=1&rpgDepth1=1'))).toBe(true);
    expect(clubhouseLiveDepthPilotEnabled('/playtest', 'localhost', local('rpgDepth1=1'))).toBe(false);
    expect(clubhouseLiveDepthPilotEnabled('/playtest', 'localhost', local('rpgLive1=1&rpgDepth1=1&rpgDepth1=1'))).toBe(false);
    expect(clubhouseLiveDepthPilotEnabled('/convergence/cup', 'localhost', local('rpgLive1=1&rpgDepth1=1'))).toBe(false);
    expect(clubhouseLiveDepthPilotEnabled('/playtest', 'example.com', local('rpgLive1=1&rpgDepth1=1'))).toBe(false);
  });

  it('binds only fresh pilot ordinary preparations to v5 and preserves a v4 replay in the same store', async () => {
    const store = new MemoryAuthority();
    const v4 = await playOne(integrated(store));
    expect(v4.record.kernelVersion).toBe(D23_RPG_KERNEL_V4);
    const pilot = new CandidateCareer(store, true, true, extension, true, false,
      { integratedRpgV1: true, integratedDepthPilot: true });
    const v5 = await playOne(pilot);
    expect(v5.setup.heroMasteryV1).toBe(6);
    expect(v5.record.kernelVersion).toBe('live-kernel-d23-rpg-v5');
    expect(verifyLiveRecord(v5.record)).toMatchObject({ ok: true });
    expect(verifyLiveRecord(v4.record)).toMatchObject({ ok: true });
    expect(verifyLiveRecord({ ...v5.record, kernelVersion: D23_RPG_KERNEL_V4 })).toMatchObject({ ok: false, reason: 'kernel_mismatch' });
    expect(verifyLiveRecord({ ...v4.record, kernelVersion: v5.record.kernelVersion })).toMatchObject({ ok: false, reason: 'kernel_mismatch' });
    const warm = await pilot.open(now);
    expect(decodeCandidate(encodeCandidate(warm.save))).toEqual(warm.save);
  });

  it('issues the two new models only from a verified pilot win; freezes the selected model with unchanged ownership', async () => {
    const g = new CandidateCareer(new MemoryAuthority(), true, true, extension, true, false,
      { integratedRpgV1: true, integratedDepthPilot: true });
    let won = await g.open(now);
    for (let i=0; i<6 && !won.save.delta.archive?.racketChoiceV1; i++) {
      await playOne(g);
      won = await g.open(now);
    }
    const archive = won.save.delta.archive!;
    const offer = archive.racketChoiceV1!;
    expect(offer).toMatchObject({ version:2, issuedUnder:'integrated-rpg-v5' });
    const choose = {type:'choose-racket-v1' as const, reviewed:offer, revision:archive.revision, model:POWER_RACKET_V2};
    expect(await g.write(won, choose)).toBe('applied');
    const chosen = await g.open(now);
    expect(chosen.save.delta.archive?.owned).toEqual(archive.owned);
    expect(chosen.save.delta.archive?.ppHalf).toBe(archive.ppHalf);
    expect(await g.write(chosen,{ ...choose, revision:chosen.save.delta.archive!.revision,model:BASE_RACKET_V1 })).toBe('rejected');
    expect(await g.write(chosen,{type:'equip',model:BASE_RACKET_V1})).toBe('applied');
    const active = await playOne(g);
    expect(active.setup.racketVariantV1).toBe(POWER_RACKET_V2);
    expect(verifyLiveRecord(active.record)).toMatchObject({ok:true});
    expect(validLiveRacketVariantSetup({...active.setup,heroMasteryV1:5},CONVERGENCE_SCALE)).toBe(false);
    expect((await g.open(now)).save.delta.archive?.racketChoiceV1?.selected).toBe(POWER_RACKET_V2);
  });

  it('develops, specializes, equips an earned racket model and plays verified Live in one save', async () => {
    const store = new MemoryAuthority();
    const g = integrated(store, true);

    // 1. Every admitted ordinary Live set is bound to the integrated kernel, even before any option.
    const first = await playOne(g);
    expect(first.prep.save.delta.draft?.heroMasteryV1).toBe(5);
    expect(executionForSetup(first.setup, CONVERGENCE_SCALE)).toBe(RACKET_D23_RPG_V4);
    expect(first.setup.opponentPolicyV1).toBeDefined(); // the existing rival profile roster, unchanged
    expect(first.setup.progression?.tendency).toBeUndefined();
    expect(first.record.kernelVersion).toBe(D23_RPG_KERNEL_V4);
    expect(first.setup.progression?.mastery).toBeUndefined(); // nothing equipped, no tier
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
    expect(setup.heroMasteryV1).toBe(5);
    expect(setup.progression?.tendency).toBe('net_attacker');
    expect(setup.progression?.mastery).toBeUndefined(); // Agility 1: tier 1, the v2 behaviour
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
    const resumed = await integrated(store, true).open(now);
    const cp = resumed.save.interrupted!.checkpoint;
    expect(cp.heroMasteryV1).toBe(5);
    expect(checkpointScale(setupOf(resumed), cp)).toBe(CONVERGENCE_SCALE);
    expect(restoreCheckpoint(cp, setupOf(resumed), CONVERGENCE_SCALE)?.checkpoint()).toEqual(cp);
    while (!rec.finished) advance();
    const final = rec.build();
    expect(final.kernelVersion).toBe(D23_RPG_KERNEL_V4);
    expect(final.changeover?.plan).toBe('patient_defense');
    expect(verifyLiveRecord(final)).toMatchObject({ ok: true });
    expect(verifyLiveRecord({ ...final, kernelVersion: 'live-kernel-d23-hero-soft-angle-v1' })).toMatchObject({ ok: false, reason: 'kernel_mismatch' });
    expect(await g.write(resumed, { type: 'checkpoint', checkpoint: rec.checkpoint(), finished: final })).toBe('applied');
    expect(await g.settle(final, staged.save.reservation!)).toMatchObject({ status: 'applied' });
    expect(await g.settle(final, staged.save.reservation!)).toMatchObject({ status: 'duplicate', applied: true });
    const warm = await g.open(now);
    expect(encodeCandidate(warm.save)).toBe(warm.row.payload);
    expect(warm.save.rpg).toMatchObject({ learnedNetRush: true, activeNetRush: true });
    expect(warm.save.result).toMatchObject({ source: 'live', record: { setup: { racketVariantV1: POWER_RACKET_V1, heroMasteryV1: 5 } } });

    // 6. Unequipping refunds the point; the next preparation drops the option.
    expect(await g.write(warm, { type: 'toggle-net-rush' })).toBe('applied');
    const off = await g.open(now);
    expect(off.save.rpg?.activeNetRush).toBeUndefined();
    expect(availableSp(off.save.rpg!)).toBe(availableSp(warm.save.rpg!) + 1);

    // 7. Long-term mastery: more earned Agility raises Net Rush to tier 2 at permanent rank 3.
    // The tier is frozen into the preparation and replayed on v4; no item, currency or usage count raises it.
    let grow = await g.open(now);
    for (let i = 0; i < 14 && permanentRank(grow.save.rpg!, 'agility') < 3; i += 1) {
      if (availableSp(grow.save.rpg!) > 0) expect(await g.write(grow, { type: 'allocate', axis: 'agility' })).toBe('applied');
      else await playOne(g);
      grow = await g.open(now);
    }
    expect(techniqueTier(grow.save.rpg!, 'rush')).toBe(2);
    for (let i = 0; i < 6 && availableSp(grow.save.rpg!) < 1; i += 1) { await playOne(g); grow = await g.open(now); }
    expect(await g.write(grow, { type: 'toggle-net-rush' })).toBe('applied');
    expect(await g.write(await g.open(now), { type: 'prepare', args: [false, 'balanced'] })).toBe('applied');
    const tiered = await g.open(now);
    const tierSetup = setupOf(tiered);
    expect(tierSetup.progression?.mastery).toEqual({ rush: 2 });
    const tierRec = new LiveMatchRecorder(tierSetup, CONVERGENCE_SCALE);
    while (!tierRec.finished) { const p = tierRec.newPoint(); while (!p.result && tierRec.withinBudget(p)) p.step(null); tierRec.complete(p); }
    const tierRecord = tierRec.build();
    expect(tierRecord.kernelVersion).toBe(D23_RPG_KERNEL_V4);
    expect(verifyLiveRecord(tierRecord)).toMatchObject({ ok: true });
    // A tier can never ride on an earlier identity.
    expect(verifyLiveRecord({ ...tierRecord, kernelVersion: D23_RPG_KERNEL_V2 })).toMatchObject({ ok: false });
    expect(() => new LiveMatchRecorder({ ...tierSetup, heroMasteryV1: 3 }, CONVERGENCE_SCALE)).toThrow();
    expect(await g.write(tiered, { type: 'checkpoint', checkpoint: tierRec.checkpoint(), finished: tierRecord })).toBe('applied');
    expect(await g.settle(tierRecord, tiered.save.reservation!)).toMatchObject({ status: 'applied' });

    // 7b. The chain continues to the highest tier inside the current level cap: Agility 5 at level 6.
    let deep = await g.open(now);
    for (let i = 0; i < 24 && permanentRank(deep.save.rpg!, 'agility') < 5; i += 1) {
      if (availableSp(deep.save.rpg!) > 0) expect(await g.write(deep, { type: 'allocate', axis: 'agility' })).toBe('applied');
      else await playOne(g);
      deep = await g.open(now);
    }
    expect(techniqueTier(deep.save.rpg!, 'rush')).toBe(3);
    expect(deep.save.rpg!.activeNetRush).toBe(true);
    expect(await g.write(deep, { type: 'prepare', args: [false, 'balanced'] })).toBe('applied');
    const top = await g.open(now);
    expect(setupOf(top).progression?.mastery).toEqual({ rush: 3 });
    const topRec = new LiveMatchRecorder(setupOf(top), CONVERGENCE_SCALE);
    while (!topRec.finished) { const p = topRec.newPoint(); while (!p.result && topRec.withinBudget(p)) p.step(null); topRec.complete(p); }
    const topRecord = topRec.build();
    expect(verifyLiveRecord(topRecord)).toMatchObject({ ok: true });
    expect(await g.write(top, { type: 'checkpoint', checkpoint: topRec.checkpoint(), finished: topRecord })).toBe('applied');
    expect(await g.settle(topRecord, top.save.reservation!)).toMatchObject({ status: 'applied' });
    const reload = await integrated(store, true).open(now);
    expect(techniqueTier(reload.save.rpg!, 'rush')).toBe(3);
    expect(reload.save.result).toMatchObject({ source: 'live', record: { setup: { heroMasteryV1: 5, progression: { mastery: { rush: 3 } } } } });

    // 8. A v2 preparation (heroMasteryV1: 3) from an earlier candidate save still records and verifies on v2.
    const { mastery: _m, ...v2Progression } = tierSetup.progression!;
    const v2 = new LiveMatchRecorder({ ...tierSetup, heroMasteryV1: 3, progression: v2Progression }, CONVERGENCE_SCALE);
    while (!v2.finished) { const p = v2.newPoint(); while (!p.result && v2.withinBudget(p)) p.step(null); v2.complete(p); }
    const v2Record = v2.build();
    expect(v2Record.kernelVersion).toBe(D23_RPG_KERNEL_V2);
    expect(verifyLiveRecord(v2Record)).toMatchObject({ ok: true });
    // Preserve the donor v3 reader separately; new career preparations never mint that identity.
    const donorV3 = new LiveMatchRecorder({ ...tierSetup, heroMasteryV1: 4 }, CONVERGENCE_SCALE);
    while (!donorV3.finished) { const p = donorV3.newPoint(); while (!p.result && donorV3.withinBudget(p)) p.step(null); donorV3.complete(p); }
    const donorRecord = donorV3.build();
    expect(donorRecord.kernelVersion).toBe(D23_RPG_KERNEL_V3);
    expect(verifyLiveRecord(donorRecord)).toMatchObject({ ok: true });
    expect(verifyLiveRecord({ ...donorRecord, kernelVersion: D23_RPG_KERNEL_V4 })).toMatchObject({ ok: false, reason: 'kernel_mismatch' });
  }, 120000);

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
