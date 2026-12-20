import { describe, expect, it, vi } from 'vitest';
import { CandidateCareer, type CandidateSnapshot } from './candidateCareer';
import { MemoryAuthority } from './authority';
import { reopenKnownCareer } from './reopenKnownCareer';

describe('known live career recovery', () => {
  async function observedCareer() {
    const authority = new MemoryAuthority();
    const career = new CandidateCareer(authority, true);
    const first = await career.open(1796800400000);
    expect(await career.write(first, {type:'prepare',args:[false,'net_pressure']})).toBe('applied');
    const prepared = (await career.readExisting())!;
    return {authority, career, first, prepared};
  }

  it('accepts the identical or a newer revision of the observed career', async () => {
    const {career,first,prepared}=await observedCareer();
    expect(await reopenKnownCareer(career,prepared)).toEqual({current:prepared});
    expect(await reopenKnownCareer(career,first)).toEqual({current:prepared});
  });

  it('does not adopt a new row during a retry after row loss', async () => {
    const {prepared}=await observedCareer();
    const authority = new MemoryAuthority();
    const career = new CandidateCareer(authority,true);
    const adopt = vi.spyOn(authority,'adopt');
    expect(await reopenKnownCareer(career,prepared)).toEqual({problem:'unavailable'});
    expect(await reopenKnownCareer(career,prepared)).toEqual({problem:'unavailable'});
    expect(adopt).not.toHaveBeenCalled();
    expect(await career.readExisting()).toBeUndefined();
    // Explicit initial startup still has first-career creation semantics.
    expect((await career.open(1796800500000)).save.identity).not.toBe(prepared.save.identity);
    expect(adopt).toHaveBeenCalledOnce();
  });

  it('refuses rollback, different generation and conflicting bytes at the same revision', async () => {
    const {career,first,prepared}=await observedCareer();
    const read = vi.spyOn(career,'readExisting');
    const refused: CandidateSnapshot[] = [
      first,
      {...prepared,save:{...prepared.save,identity:'foreign'}},
      {...prepared,row:{...prepared.row,careerId:'foreign-slot'}},
      {...prepared,row:{...prepared.row,payload:'different bytes'}},
    ];
    for(const current of refused) {
      read.mockResolvedValueOnce(current);
      expect(await reopenKnownCareer(career,prepared)).toEqual({problem:'stale'});
    }
  });

  it('does not turn an unreadable row into a new career', async () => {
    const {authority,career,prepared}=await observedCareer();
    const adopt = vi.spyOn(authority,'adopt');
    vi.spyOn(career,'readExisting').mockRejectedValueOnce(new Error('storage denied'));
    expect(await reopenKnownCareer(career,prepared)).toEqual({problem:'unavailable'});
    expect(adopt).not.toHaveBeenCalled();
  });
});
