import { expect, it } from 'vitest';
import { stageSetup } from '../livePractice/careerSetup';
import { CONVERGENCE_SCALE } from '../livePractice/sportingSetup';
import { changeoverResumeDisposition } from './liveChangeover';
import { LiveMatchRecorder, verifyLiveRecord, type RecorderCheckpoint } from './record';
import { restoreCheckpoint } from './isolation';
import { summarizeLivePoints } from '../livePractice/liveMatchReadout';
import { scoutPressure, pairContribution } from '../livePractice/sportingAgency';
import type { PracticePoint } from '../livePractice/simulation';

const setup = { ...stageSetup('early').setup, frontierIndex:0, champion:false, styles:{near:'balanced',far:'balanced'} } as const;
function step(record: LiveMatchRecorder) {
  const p = record.newPoint();
  while (!p.result && p.tick < 12000) p.step(null);
  expect(p.result).toBeDefined();
  record.complete(p);
  return p;
}
function firstGame(record: LiveMatchRecorder) {
  while (record.set.games.near + record.set.games.far === 0) step(record);
  return record.checkpoint();
}

it('binds a once-only tactical change to a played first-game prefix and reconstructs exact next-play input', () => {
  const rec = new LiveMatchRecorder(setup,CONVERGENCE_SCALE);
  expect(rec.chooseChangeover('net_pressure')).toBe(false);
  const prefix = firstGame(rec);
  expect(rec.chooseChangeover('balanced')).toBe(false);
  expect(rec.chooseChangeover('wrong')).toBe(false);
  expect(rec.chooseChangeover('net_pressure')).toBe(true);
  expect(rec.chooseChangeover('patient_defense')).toBe(false);
  const snapshot=rec.checkpoint();
  expect(snapshot.attempts).toEqual(prefix.attempts);
  expect(snapshot.changeover?.afterAttempt).toBe(prefix.attempts.length);
  const resumed=restoreCheckpoint(snapshot,setup,CONVERGENCE_SCALE)!;
  expect(resumed.checkpoint()).toEqual(snapshot);
  const { styles, ...other } = rec.next();
  expect(styles).toEqual({near:'attacking',far:'balanced'});
  const ordinary=restoreCheckpoint(prefix,setup,CONVERGENCE_SCALE)!;
  const { styles: old, ...same } = ordinary.next();
  expect(old).toEqual(setup.styles);
  expect(same).toEqual(other);
  expect(resumed.next()).toEqual(rec.next());
  expect(restoreCheckpoint({...snapshot,changeover:{...snapshot.changeover!,afterAttempt:1}},setup,CONVERGENCE_SCALE)).toBeNull();
  step(ordinary);
  expect(ordinary.chooseChangeover('net_pressure')).toBe(false);
  while (!resumed.finished) step(resumed);
  const final=resumed.build();
  expect(final.version).toBe(2);
  expect(verifyLiveRecord(final).ok).toBe(true);
  // Corrupt structural input cannot throw or select an older interpretation.
  expect(verifyLiveRecord({...final,setup:{...final.setup,styles:undefined}})).toMatchObject({ok:false,reason:'schema'});
  expect(verifyLiveRecord({...final,version:1}).ok).toBe(false);
  expect(verifyLiveRecord({...final,changeover:{...final.changeover!,plan:'patient_defense'}}).ok).toBe(false);
  expect(verifyLiveRecord({...final,changeover:undefined}).ok).toBe(false);
  expect(restoreCheckpoint({...prefix,changeover:{...snapshot.changeover!,version:99}} as unknown as RecorderCheckpoint,setup,CONVERGENCE_SCALE)).toBeNull();
});

it('keeps unchanged Live sets at record v1 with no added property or changeover slot', () => {
  const ordinary = new LiveMatchRecorder(setup,CONVERGENCE_SCALE);
  while (!ordinary.finished) step(ordinary);
  expect(ordinary.build().version).toBe(1);
  expect(ordinary.build()).not.toHaveProperty('changeover');
  expect(verifyLiveRecord(ordinary.build()).ok).toBe(true);
});

it('changes actual movement after the boundary, at unchanged legal serve and actor physical kit', () => {
  const control = new LiveMatchRecorder(setup,CONVERGENCE_SCALE);
  const same = firstGame(control);
  const changed = restoreCheckpoint(same,setup,CONVERGENCE_SCALE)!;
  expect(changed.chooseChangeover('net_pressure')).toBe(true);
  const p=control.newPoint(), q=changed.newPoint();
  expect(p.seed).toBe(q.seed);
  expect(p.serve).toEqual(q.serve);
  expect(p.builds).toEqual(q.builds);
  let maxDepth=0;
  while (!p.result && !q.result && p.tick < 1200) {
    p.step(null); q.step(null);
    if (p.events.some(e=>e.kind==='surface' && e.surface==='floor') &&
        q.events.some(e=>e.kind==='surface' && e.surface==='floor'))
      maxDepth=Math.max(maxDepth,Math.abs(p.athletes[1].z - q.athletes[1].z));
  }
  expect(p.events.find(e=>e.kind==='serve')).toEqual(q.events.find(e=>e.kind==='serve'));
  expect(maxDepth).toBeGreaterThan(.5);
});

it('reboots only a never-ticked resumed serve after durable change; preserves an intervening pause', () => {
  expect(changeoverResumeDisposition(0,false,false)).toBe('ready');
  expect(changeoverResumeDisposition(0,false,true)).toBe('paused');
  expect(changeoverResumeDisposition(1,false,false)).toBe('reject');
  expect(changeoverResumeDisposition(400,true,false)).toBe('retain');
  expect(changeoverResumeDisposition(400,true,true)).toBe('retain');
});


it('recovers first-game reads from the existing validated prefix, without changing the checkpoint or future serve', () => {
  const played = new LiveMatchRecorder(setup,CONVERGENCE_SCALE);
  const firstGame: PracticePoint[] = [];
  while (played.set.games.near + played.set.games.far === 0) {
    const ball=step(played);
    if (ball.result?.reason!=='service_fault') firstGame.push(ball);
  }
  // Include a later rally attempt to prove it cannot contaminate Game 1.
  step(played);
  const snapshot=played.checkpoint(), recovered:PracticePoint[]=[];
  const restored=restoreCheckpoint(snapshot,setup,CONVERGENCE_SCALE,{observeFirstGamePoint:point=>recovered.push(point)});
  expect(restored?.checkpoint()).toEqual(snapshot);
  expect(restored?.next()).toEqual(played.next());
  expect(recovered.map(p=>p.tick)).toEqual(firstGame.map(p=>p.tick));
  expect(summarizeLivePoints(recovered)).toEqual(summarizeLivePoints(firstGame));
  expect(summarizeLivePoints(recovered).far.lobs).toBeGreaterThan(0);
  expect(pairContribution(recovered)).toEqual(pairContribution(firstGame));
  expect(pairContribution(recovered).mateo).toBeGreaterThan(0);
  expect(scoutPressure(recovered)).toEqual(scoutPressure(firstGame));
  expect(scoutPressure(recovered)?.rallies).toBeGreaterThanOrEqual(2);
});
