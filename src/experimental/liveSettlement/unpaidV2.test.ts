import { expect, it } from 'vitest';
import { creditCash, MAX_TECHNICAL_LEDGER_CENTS } from '../../core/economy/ledger';
import { incExtension } from '../incrementalV02/extension';
import { CONVERGENCE_SCALE } from '../livePractice/sportingSetup';
import { MemoryAuthority } from './authority';
import { CandidateCareer } from './candidateCareer';
import { preparedLiveSetup } from './deltaAdapter';
import { playLiveSet } from './driver';

it('holds a verified finished v2 set without consuming its slot on unpaid purse', async () => {
  const au = new MemoryAuthority();
  const career = new CandidateCareer(au, true, true, incExtension('phase2-200', 2));
  const fresh = await career.open(1796800400000);
  expect(await career.write(fresh, { type: 'develop', change: d => {
    const e = d.athlete.economy;
    const txSeq = d.txSeq + 1;
    const r = creditCash(e, MAX_TECHNICAL_LEDGER_CENTS - e.lifetimeEarnedCents, 'delta:' + txSeq + ':ceiling-fixture');
    expect(r.applied).toBe(true);
    return { ...d, txSeq, athlete: { ...d.athlete, economy: r.ledger } };
  } })).toBe('applied');
  expect(await career.write(await career.open(), { type: 'prepare', args: [false, 'balanced'] })).toBe('applied');
  const prep = await career.open();
  const done = playLiveSet(preparedLiveSetup(prep.save.delta, prep.save.rpg)!, CONVERGENCE_SCALE, 'idle');
  const { slot, setupDigest, attempts } = done;
  expect(await career.write(prep, { type: 'checkpoint', checkpoint: { slot, setupDigest, attempts }, finished: done })).toBe('applied');
  const before = await career.open();
  const reservation = before.save.reservation!;
  expect((await career.settle({ ...done, outcomeDigest: 'bad' }, reservation)).status).toBe('rejected');
  expect((await career.settle(done, reservation + 1)).status).toBe('orphaned');
  for (let attempt = 0; attempt < 2; attempt++) {
    expect((await career.settle(done, reservation)).status).toBe('pending');
    expect(await au.claim(slot)).toBeUndefined();
    expect((await career.open()).row).toEqual(before.row);
  }
});
