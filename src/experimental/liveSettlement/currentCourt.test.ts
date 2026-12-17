import { expect, it, vi } from 'vitest';
import { MemoryAuthority } from './authority';
import { CandidateCareer } from './candidateCareer';
import { samePreparedCourt } from './currentCourt';
import { CANDIDATE_SLOT } from './candidateSave';

it('reads only existing authority, without adopting when absent', async () => {
  const authority = new MemoryAuthority();
  const adopt = vi.spyOn(authority, 'adopt');
  const career = new CandidateCareer(authority, true);
  expect(await career.readExisting()).toBeUndefined();
  expect(adopt).not.toHaveBeenCalled();
});

it('allows only the same existing prepared court and unchanged checkpoint, accepting passive-only revision changes', async () => {
  const authority = new MemoryAuthority();
  const career = new CandidateCareer(authority, true);
  const fresh = await career.open();
  expect(await career.write(fresh, { type: 'prepare', args: [false, 'balanced'] })).toBe('applied');
  const current = (await career.readExisting())!;
  const passive = {row: {...current.row, rev:current.row.rev+1}, save:{...current.save,
    delta:{...current.save.delta, clockMs:current.save.delta.clockMs+1000}}};
  expect(samePreparedCourt(current,current)).toBe(true);
  expect(samePreparedCourt(current,passive)).toBe(true);
  expect(samePreparedCourt(passive,current)).toBe(false);
  expect(samePreparedCourt(current,{...current,row:{...current.row,payload:"changed at same revision"}})).toBe(false);
  expect(samePreparedCourt(current,undefined)).toBe(false);
  expect(samePreparedCourt(current,{...current, save:{...current.save, identity:'replacement'}})).toBe(false);
  const progressed = {...current, save:{...current.save, interrupted:{
    checkpoint:{slot:'court',setupDigest:'different-prefix',attempts:[]}
  }}};
  expect(samePreparedCourt(current,progressed)).toBe(false);
  expect(await career.write(current, {type:'discard'})).toBe('applied');
  const discarded = (await career.readExisting())!;
  expect(samePreparedCourt(current,discarded)).toBe(false);
  expect(await career.write(discarded, { type: 'prepare', args: [false, 'balanced'] })).toBe('applied');
  const replaced = (await career.readExisting())!;
  expect(samePreparedCourt(current,replaced)).toBe(false);
  expect(await authority.read(CANDIDATE_SLOT)).toEqual(replaced.row);
});
