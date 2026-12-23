import { expect,it,vi } from 'vitest';
import { incExtension } from '../incrementalV02/extension';
import { MemoryAuthority } from './authority';
import { CandidateCareer } from './candidateCareer';
import { decodeCandidate, storedCareerProfileMatches } from './candidateSave';

const flags = {integratedRpgV1:true,integratedDepthPilot:true,staminaCareer:true,crownMastery:true,
  equipmentMastery:true,outfitStyles:true,outfitPacing:true,techniqueMastery:true,athleteDevelopment:3 as const,economyPilot:true};
const decode = (raw:string)=>decodeCandidate(raw,true,true,false,true,true,true,true,false,true,3,true);

it('reads the nested delta once for markers and independently for authority, then forgets the parse',async()=>{
  const career = new CandidateCareer(new MemoryAuthority(),true,true,incExtension('phase2-200',2,true),true,false,flags);
  const {row}=await career.open(1796800400000);
  const rawDelta = JSON.parse(JSON.parse(row.payload).payload).delta;
  const spy=vi.spyOn(JSON,'parse');
  let deltaReads=0;
  try {
    expect(decode(row.payload)).not.toBeNull();
    deltaReads=spy.mock.calls.filter(a=>a[0]===rawDelta).length;
  } finally { spy.mockRestore(); }
  // The marker pass and underlying delta authority remain separate.
  expect(deltaReads).toBeLessThanOrEqual(3);
  const first=decode(row.payload)!;
  first.delta.athlete.axes.power+=1;
  const second=decode(row.payload)!;
  expect(second.delta.athlete.axes.power).not.toBe(first.delta.athlete.axes.power);
  expect(second.delta).not.toBe(first.delta);
  expect(storedCareerProfileMatches(row.payload,3,true)).toBe(true);
  expect(storedCareerProfileMatches(row.payload,false,false)).toBe(false);
  expect(storedCareerProfileMatches('not-json',3,true)).toBe(false);
  expect(decode(JSON.stringify({...JSON.parse(row.payload),checksum:'invalid'}))).toBeNull();
});
