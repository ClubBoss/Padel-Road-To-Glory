import { expect, it } from 'vitest';
import { incExtension } from '../incrementalV02/extension';
import { PracticePoint } from '../livePractice/simulation';
import { CONVERGENCE_SCALE, setupBuilds, physicalExecutionOf } from '../livePractice/sportingSetup';
import { MemoryAuthority } from './authority';
import { reopenBo3 } from './bo3Proof';
import { CandidateCareer } from './candidateCareer';
import { decodeCandidate, encodeCandidate } from './candidateSave';
import { preparedLiveSetup } from './deltaAdapter';
import { playLiveSet } from './driver';
import { checkpointScale } from './finishCareer';
import { LiveMatchRecorder, verifyLiveRecord } from './record';

async function prepared(side?: 'left' | 'right') {
  const career = new CandidateCareer(new MemoryAuthority(), true, true, incExtension('phase2-200', 2), true);
  const fresh = await career.open(1796800400000);
  expect(await career.write(fresh, {type:'prepare',args:[false,'balanced'],courtSideV1:side})).toBe('applied');
  const prep = await career.open();
  return { career, prep, setup: preparedLiveSetup(prep.save.delta, prep.save.rpg)! };
}

it('changes actual diagonal receive lanes, never service rotation, fit, axes or legacy defaults', async () => {
  const legacy = await prepared();
  expect(legacy.setup).not.toHaveProperty('courtSideV1');
  const unchanged = setupBuilds(legacy.setup, CONVERGENCE_SCALE);
  for (const side of ['left','right'] as const) {
    const { setup, career, prep } = await prepared(side);
    expect(setup.courtSideV1).toBe(side);
    expect(setup.playerSide).toBe(legacy.setup.playerSide);
    const builds = setupBuilds(setup, CONVERGENCE_SCALE);
    expect(builds).toEqual({...unchanged,alex:{...unchanged.alex,courtSideV1:side}});
    for (const deuce of [true,false]) {
      for (const server of ['alex','mateo','mia','leo'] as const) {
        const p = new PracticePoint('serve', 101, setup.styles, builds, 'near', {server,attempt:1,deuce}, physicalExecutionOf(CONVERGENCE_SCALE));
        const [alex, partner] = p.athletes;
        const lane = side === 'left' ? -1 : 1;
        const sign = deuce ? 1 : -1;
        if (server === 'alex' || server === 'mateo') {
          expect(Math.sign((server === 'alex' ? alex : partner)!.x)).toBe(sign);
          while (!p.result && p.tick < 250 && !p.events.some(e=>e.kind==='surface' && e.surface==='floor')) p.step(null);
          expect(p.events.some(e=>e.kind==='surface' && e.surface==='floor')).toBe(true);
          expect(alex!.lane).toBe(lane);
          expect(partner!.lane).toBe(-lane);
        } else {
          expect(Math.sign(alex!.x)).toBe(lane);
          expect(Math.sign(partner!.x)).toBe(-lane);
          expect((lane === -sign ? alex : partner)!.z).toBe(8);
        }
      }
    }
    const rec = new LiveMatchRecorder(setup, CONVERGENCE_SCALE);
    expect(reopenBo3({version:'bo3-rpg-v2',fixture:setup,completed:[]})).toBeNull();
    expect(() => setupBuilds(setup, 'pair-relative')).toThrow('invalid Live formation');
    expect(checkpointScale(legacy.setup,rec.checkpoint())).toBeUndefined();
    expect(await career.write(prep,{type:'prepare',args:[false,'balanced'],courtSideV1:side==='left'?'right':'left'})).toBe('rejected');
    expect(decodeCandidate(encodeCandidate({...prep.save,delta:{...prep.save.delta,draft:{...prep.save.delta.draft!,courtSideV1:'bad' as 'right'}}}))).toBeNull();
  }
});

it('rejects side opt-in on flag-off authority', async () => {
  const career = new CandidateCareer(new MemoryAuthority(),true,true,incExtension('phase2-200',2));
  expect(await career.write(await career.open(1796800400000),{type:'prepare',args:[false,'balanced'],courtSideV1:'right'})).toBe('rejected');
});

it('replays a tagged sporting set only on the matching kernel, survives reload and settles once', async () => {
  const { setup, career, prep } = await prepared('right');
  const done = playLiveSet(setup,CONVERGENCE_SCALE,'idle');
  expect(verifyLiveRecord(done).ok).toBe(true);
  expect(verifyLiveRecord({...done,scale:'pair-relative'}).ok).toBe(false);
  expect(verifyLiveRecord({...done,kernelVersion:'live-kernel-convergence-v1'}).ok).toBe(false);
  expect(verifyLiveRecord({...done,setup:{...setup,courtSideV1:'left'}}).ok).toBe(false);
  expect(verifyLiveRecord({...done,setup:{...setup,bo3Leg:{version:'bo3-rpg-v2',ordinal:0,first:'near'}}}).ok).toBe(false);
  const { slot, setupDigest, attempts } = done;
  expect(await career.write(prep,{type:'checkpoint',checkpoint:{slot,setupDigest,attempts},finished:done})).toBe('applied');
  const frozen = await career.open();
  expect(frozen.save.interrupted?.finished?.setup.courtSideV1).toBe('right');
  const reservation = frozen.save.reservation!;
  expect((await career.settle(done,reservation)).status).toBe('applied');
  expect((await career.settle(done,reservation)).status).toBe('duplicate');
  expect((await career.open()).save.rpg?.earnedSets).toEqual([done.matchId]);
});
