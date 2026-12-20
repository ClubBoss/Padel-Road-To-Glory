import { describe, expect, it, vi } from 'vitest';
import { CandidateCareer, type CandidateSnapshot } from './candidateCareer';
import { MemoryAuthority } from './authority';
import { openTabCareer, rememberTabCareer, reopenKnownCareer, tabCareerKey } from './reopenKnownCareer';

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

describe('same-tab live career reopen across a reload', () => {
  function tab() {
    const rows = new Map<string,string>();
    return () => ({
      getItem: (key:string) => rows.get(key) ?? null,
      setItem: (key:string, value:string) => { rows.set(key,value); },
    });
  }

  it('keeps only revision and identity, scopes them to this DB and never adopts when its row is lost', async () => {
    const storage = tab();
    const authority = new MemoryAuthority();
    const career = new CandidateCareer(authority,true);
    const firstOpen = await openTabCareer(career,'stamina',undefined,storage);
    if (!('current' in firstOpen)) throw new Error('fresh startup should create');
    rememberTabCareer('stamina',firstOpen.current,storage);
    expect(storage().getItem(tabCareerKey('stamina'))).toEqual(JSON.stringify([firstOpen.current.save.identity,1]));
    const missingAuthority = new MemoryAuthority();
    const afterReload = new CandidateCareer(missingAuthority,true);
    const adopt = vi.spyOn(missingAuthority,'adopt');
    for (let i=0;i<2;i++) {
      expect(await openTabCareer(afterReload,'stamina',undefined,storage)).toEqual({problem:'unavailable'});
    }
    expect(adopt).not.toHaveBeenCalled();
    expect(await afterReload.readExisting()).toBeUndefined();
    // Switching to an unrelated profile or a fresh tab does not read this marker.
    expect(await openTabCareer(afterReload,'different-profile',undefined,storage)).toHaveProperty('current');
    expect(adopt).toHaveBeenCalledOnce();
    const freshTab = new CandidateCareer(new MemoryAuthority(),true);
    expect(await openTabCareer(freshTab,'stamina',undefined,tab())).toHaveProperty('current');
  });

  it('reopens the same or newer authority, but not rollback or a replacement generation', async () => {
    const storage = tab(), authority = new MemoryAuthority();
    const career = new CandidateCareer(authority,true);
    const first = await career.open(1796800400000);
    rememberTabCareer('stamina',first,storage);
    expect(await openTabCareer(career,'stamina',undefined,storage)).toEqual({current:first});
    expect(await career.write(first, {type:'prepare',args:[false,'net_pressure']})).toBe('applied');
    const prepared=(await career.readExisting())!;
    expect(await openTabCareer(career,'stamina',undefined,storage)).toEqual({current:prepared});
    rememberTabCareer('stamina',prepared,storage);
    const read = vi.spyOn(career,'readExisting');
    read.mockResolvedValueOnce(first);
    expect(await openTabCareer(career,'stamina',undefined,storage)).toEqual({problem:'stale'});
    read.mockResolvedValueOnce({...prepared,save:{...prepared.save,identity:'other'}});
    expect(await openTabCareer(career,'stamina',undefined,storage)).toEqual({problem:'stale'});
    // In an existing mounted game, the exact same-revision bytes still matter.
    read.mockResolvedValueOnce({...prepared,row:{...prepared.row,payload:'other bytes'}});
    expect(await openTabCareer(career,'stamina',prepared,storage)).toEqual({problem:'stale'});
  });

  it('fails closed on a corrupt present marker and keeps the in-memory guard if tab storage is denied', async () => {
    const storage = tab();
    const authority = new MemoryAuthority();
    const career = new CandidateCareer(authority,true);
    const adopt = vi.spyOn(authority,'adopt');
    storage().setItem(tabCareerKey('stamina'),'{');
    expect(await openTabCareer(career,'stamina',undefined,storage)).toEqual({problem:'unavailable'});
    expect(adopt).not.toHaveBeenCalled();
    const denied = () => { throw new Error('blocked'); };
    const first = await career.open(1796800400000);
    expect(() => rememberTabCareer('stamina',first,denied)).not.toThrow();
    vi.spyOn(career,'readExisting').mockResolvedValueOnce(undefined);
    expect(await openTabCareer(career,'stamina',first,denied)).toEqual({problem:'unavailable'});
    expect(adopt).toHaveBeenCalledOnce();
    // With no readable tab marker or in-memory observation, normal first-open behavior remains.
    const newAuthority = new MemoryAuthority();
    expect(await openTabCareer(new CandidateCareer(newAuthority,true),'stamina',undefined,denied)).toHaveProperty('current');
  });
});
