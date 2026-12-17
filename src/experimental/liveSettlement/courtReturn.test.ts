import { expect, it, vi } from 'vitest';
import { CandidateCareer, type CandidateSnapshot } from './candidateCareer';
import { MemoryAuthority } from './authority';
import { readCourtReturn } from './courtReturn';
import { preparedLiveSetup } from './deltaAdapter';
import { playLiveSet } from './driver';
import { CONVERGENCE_SCALE } from '../livePractice/sportingSetup';

const now = 1796800400000;
async function openPrepared() {
  const authority = new MemoryAuthority();
  const career = new CandidateCareer(authority, true);
  const blank = await career.open(now);
  expect(await career.write(blank, {type:'prepare',args:[false,'net_pressure']})).toBe('applied');
  const selected = (await career.readExisting())!;
  return {authority, career, selected, owner:{row:selected.row, identity:selected.save.identity, reservation:selected.save.reservation!}};
}

it('returns the exact bound paused set or its completed terminal, never adding another claim', async () => {
  const {authority, career, selected, owner} = await openPrepared();
  const record = playLiveSet(preparedLiveSetup(selected.save.delta,selected.save.rpg)!, CONVERGENCE_SCALE,'idle');
  const checkpoint = {slot:record.slot, setupDigest:record.setupDigest, attempts:record.attempts.slice(0,1)};
  expect(await career.write(selected,{type:'checkpoint',checkpoint})).toBe('applied');
  const paused = (await career.readExisting())!;
  expect(await readCourtReturn(career, owner, paused)).toEqual({current:paused,reward:false});
  expect((await career.settle(record,owner.reservation)).status).toBe('applied');
  const completed = (await career.readExisting())!;
  expect(await readCourtReturn(career, owner, paused)).toEqual({current:completed,reward:true});
  expect(await authority.claim(record.slot)).toMatchObject({matchId:record.matchId,state:'applied'});
  expect(await career.readExisting()).toEqual(completed);
});

it('refuses missing, unreadable, different-owner, replacement reservation, rollback and tampered row without an adopt', async () => {
  const {career, selected, owner} = await openPrepared();
  const noAdopt = vi.spyOn(career,'open');
  const readExisting = vi.spyOn(career,'readExisting');
  readExisting.mockResolvedValueOnce(undefined);
  expect(await readCourtReturn(career,owner)).toEqual({problem:'unavailable'});
  readExisting.mockRejectedValueOnce(new Error('denied'));
  expect(await readCourtReturn(career,owner)).toEqual({problem:'unavailable'});
  const guard = async (current:CandidateSnapshot, acknowledged?:CandidateSnapshot) => {
    readExisting.mockResolvedValueOnce(current);
    expect(await readCourtReturn(career,owner,acknowledged)).toEqual({problem:'stale'});
  };
  await guard({...selected,save:{...selected.save,identity:'other'}});
  await guard({...selected,save:{...selected.save,reservation:owner.reservation+1}});
  await guard({...selected,row:{...selected.row,payload:'different bytes at same revision'}});
  await guard(selected,{...selected,row:{...selected.row,rev:selected.row.rev+1}});
  expect(noAdopt).not.toHaveBeenCalled();
});
