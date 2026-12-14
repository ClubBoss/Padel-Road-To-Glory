import { describe, expect, it } from 'vitest';
import { MemoryAuthority } from './authority';
import { CandidateCareer } from './candidateCareer';
import { preparedLiveSetup } from './deltaAdapter';
import { LiveMatchRecorder } from './record';
import { CONVERGENCE_SCALE } from '../livePractice/sportingSetup';

describe('closure checkpoint admission', () => {
  it('rejects an unreadable point without advancing the committed revision, then keeps valid checkpoints', async () => {
    const authority = new MemoryAuthority();
    const career = new CandidateCareer(authority, true, true);
    const start = await career.open(1796800400000);
    expect(await career.write(start,{type:'prepare',args:[false,'balanced']})).toBe('applied');
    const prep = await career.open();
    const setup = preparedLiveSetup(prep.save.delta, prep.save.rpg)!;
    const court = new LiveMatchRecorder(setup, CONVERGENCE_SCALE);
    const playPoint = () => {
      const point = court.newPoint();
      while(!point.result) point.step(null);
      court.complete(point);
      return court.checkpoint();
    };
    const valid = playPoint();
    const bad = { ...valid, attempts: valid.attempts.map(a => ({...a, ticks: 0})) };
    expect(await career.write(prep,{type:'checkpoint',checkpoint:bad})).toBe('rejected');
    expect((await career.open()).row).toEqual(prep.row);
    expect(await career.write(prep,{type:'checkpoint',checkpoint:valid})).toBe('applied');
    const first = await career.open();
    expect(await career.write(first,{type:'checkpoint',checkpoint:valid})).toBe('rejected');
    const second = playPoint();
    expect(await career.write(first,{type:'checkpoint',checkpoint:second})).toBe('applied');
    expect((await new CandidateCareer(authority,true,true).open()).save.interrupted?.checkpoint).toEqual(second);
    const third = playPoint();
    expect(await career.write(first,{type:'checkpoint',checkpoint:third})).not.toBe('applied');
  });
});
