import { expect, it } from 'vitest';
import { availableSp } from '../../lib/legacies/progression';
import { pointPlanReviewKey } from '../../lib/legacies/pointPlans';
import { incExtension } from '../incrementalV02/extension';
import { MemoryAuthority } from './authority';
import { CandidateCareer, type CandidateAction } from './candidateCareer';
import { CONVERGENCE_SCALE } from '../livePractice/sportingSetup';
import { playLiveSet } from './driver';
import { preparedLiveSetup } from './deltaAdapter';

const NOW = 1796800400000;
it('CAS-commits the explicitly confirmed mixed plan once and prepares the actual permanent Live axes', async () => {
  const authority = new MemoryAuthority();
  const extension = incExtension('phase2-200', 2);
  const career = new CandidateCareer(authority, true, true, extension, false, true);
  await career.open(NOW);
  // Two ordinary sets run in memory through the test driver and actual settlement.
  for (let attempt = 0; attempt < 2; attempt++) {
    const ready = await career.open(NOW);
    expect(await career.write(ready, {type:'prepare',args:[false,'balanced']})).toBe('applied');
    const prep = await career.open(NOW);
    const setup = preparedLiveSetup(prep.save.delta, prep.save.rpg)!;
    const done = playLiveSet(setup, CONVERGENCE_SCALE, 'idle');
    const { slot, setupDigest, attempts } = done;
    expect(await career.write(prep, {type:'checkpoint', checkpoint:{slot,setupDigest,attempts}, finished:done})).toBe('applied');
    expect((await career.settle(done, prep.save.reservation!)).status).toBe('applied');
  }
  const before = await career.open(NOW);
  const rpg = before.save.rpg!;
  expect(availableSp(rpg)).toBe(2);
  const action = { type: 'apply-point-plan', id: 'mixed', cost: 2,
    reviewed: pointPlanReviewKey(rpg, before.save.delta.athlete.createdAtMs, before.save.delta.matchSeq) } as const;
  expect(await new CandidateCareer(authority, true, true, extension).write(before, action)).toBe('rejected');
  expect(await career.write(before, { ...action, cost: 1 } as unknown as CandidateAction)).toBe('rejected');
  expect(await career.write(before, { ...action, reviewed: 'different' })).toBe('rejected');
  const racers = await Promise.all([career.write(before, action), career.write(before, action)]);
  expect(racers.sort()).toEqual(['applied', 'stale']);
  const applied = await career.open(NOW);
  expect(applied.row.rev).toBe(before.row.rev + 1);
  expect(availableSp(applied.save.rpg!)).toBe(0);
  expect(applied.save).toEqual({ ...before.save, rpg: {
    ...rpg, ranks: { ...rpg.ranks, power: 1, agility: 1 },
  } });
  expect(await career.write(applied, action)).toBe('rejected');
  expect(await career.write(applied, {type:'prepare', args:[false,'balanced']})).toBe('applied');
  const prep = await career.open(NOW);
  const ordinary = preparedLiveSetup(prep.save.delta, rpg)!;
  const improved = preparedLiveSetup(prep.save.delta, prep.save.rpg)!;
  expect(improved.athletes[0].effective).toEqual({ ...ordinary.athletes[0].effective,
    power: ordinary.athletes[0].effective.power + 1,
    agility: ordinary.athletes[0].effective.agility + 1,
  });
  expect(improved.athletes.slice(1)).toEqual(ordinary.athletes.slice(1));
  expect(improved.progression).toEqual(ordinary.progression);
  const rechecked = { ...action, reviewed: pointPlanReviewKey(prep.save.rpg!, prep.save.delta.athlete.createdAtMs, prep.save.delta.matchSeq) };
  expect(await career.write(prep, rechecked)).toBe('rejected');
});

it('applies the Control qualification, then learns and equips through three separate authority actions', async () => {
  const authority = new MemoryAuthority();
  const career = new CandidateCareer(authority, true, true, incExtension('phase2-200', 2), false, true);
  let next = await career.open(NOW);
  for (let i = 0; i < 4 && availableSp(next.save.rpg!) < 3; i++) {
    expect(await career.write(next, {type:'prepare', args:[false,'balanced']})).toBe('applied');
    const snap = await career.open(NOW);
    const setup = preparedLiveSetup(snap.save.delta, snap.save.rpg)!;
    const done = playLiveSet(setup, CONVERGENCE_SCALE, 'idle');
    expect(await career.write(snap, {type:'checkpoint', checkpoint:{
      slot:done.slot, setupDigest:done.setupDigest, attempts:done.attempts}, finished:done})).toBe('applied');
    expect((await career.settle(done,snap.save.reservation!)).status).toBe('applied');
    next = await career.open(NOW);
  }
  const rpg = next.save.rpg!;
  expect(availableSp(rpg)).toBe(3);
  expect(await career.write(next, {type:'learn-angle'})).toBe('rejected');
  expect(await career.write(next, {type:'apply-point-plan', id:'control-agility', cost:2,
    reviewed:pointPlanReviewKey(rpg,next.save.delta.athlete.createdAtMs,next.save.delta.matchSeq)})).toBe('applied');
  const qualified = await career.open(NOW);
  expect(availableSp(qualified.save.rpg!)).toBe(1);
  expect(qualified.save.rpg).toMatchObject({ learnedAngle:false, activeAngle:false, ranks:{control:1,agility:1} });
  expect(await career.write(qualified, {type:'toggle-angle'})).toBe('rejected');
  expect(await career.write(qualified, {type:'learn-angle'})).toBe('applied');
  const learned = await career.open(NOW);
  expect(availableSp(learned.save.rpg!)).toBe(1);
  expect(learned.save.rpg).toMatchObject({learnedAngle:true,activeAngle:false});
  expect(await career.write(learned, {type:'toggle-angle'})).toBe('applied');
  const equipped = await career.open(NOW);
  expect(availableSp(equipped.save.rpg!)).toBe(0);
  expect(equipped.save.delta).toEqual(next.save.delta);
  expect(equipped.save.result).toEqual(next.save.result);
  expect(await career.write(equipped, {type:'prepare', args:[false,'balanced']})).toBe('applied');
  const prep = await career.open(NOW);
  expect(preparedLiveSetup(prep.save.delta, prep.save.rpg)?.progression).toEqual({angle:true,endurance:0});
});
