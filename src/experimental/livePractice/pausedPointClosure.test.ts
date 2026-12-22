import { expect, it } from 'vitest';
import { closureFrame, pauseForCourtSettings, resumeClosureDoneAt, settledPointHoldMs, closurePresentationComplete } from './pausedPointClosure';
import { CLOSURE_TICKS, PointClosure, PracticePoint } from './simulation';

it('holds the exact settling pose across pause instead of jumping back to the score tick', () => {
  const initial = { tick: 61 };
  const settled = { tick: 93 };
  const closure = { view: () => settled };
  expect(closureFrame(initial, closure, 'ended')).toBe(settled);
  expect(closureFrame(initial, closure, 'paused')).toBe(settled);
  expect(closureFrame(initial, closure, 'live')).toBe(initial);
  expect(closureFrame(initial, null, 'paused')).toBe(initial);
});

it('preserves the remaining presentation beat across a long settings visit', () => {
  expect(resumeClosureDoneAt(100, 180, 1200)).toBe(1120);
  expect(resumeClosureDoneAt(0, 180, 1200)).toBe(0);
  expect(resumeClosureDoneAt(100, undefined, 1200)).toBe(100);
  expect(resumeClosureDoneAt(100, 180, 150)).toBe(100);
});


it('pauses settings over a scored but unfinished set and leaves the final/recovery routes alone', () => {
  expect(pauseForCourtSettings('ended', true)).toBe(true);
  expect(pauseForCourtSettings('ended', false)).toBe(false);
  expect(pauseForCourtSettings('paused', true)).toBe(false);
  expect(pauseForCourtSettings('error', true)).toBe(false);
  expect(pauseForCourtSettings('ready', false)).toBe(true);
  expect(pauseForCourtSettings('live', false)).toBe(true);
});

it('lets the score be read during closure on ordinary Clubhouse points', () => {
  expect(settledPointHoldMs(true, false, false)).toBe(0);
  expect(settledPointHoldMs(true, true, false)).toBe(700);
  expect(settledPointHoldMs(true, false, true)).toBe(700);
  expect(settledPointHoldMs(false, false, false)).toBe(700);
});


it('skips only a settled dead-ball tail for ordinary uninterrupted Auto, without touching scored input or replay', () => {
  const context={ordinaryUnified:true,manual:false,fault:false,game:false,final:false,changeover:false,pendingSave:false};
  for (const [seed,expected] of [[3,104],[7,78]] as const) {
    const point=new PracticePoint('reach',seed);
    while(!point.result&&point.tick<3600) point.step(null);
    expect(point.result).toBeDefined();
    expect(point.inputs).toHaveLength(0);
    const record=JSON.stringify(point.replayData());
    const c=new PointClosure(point);
    while(!closurePresentationComplete(c,context)&&!c.done) c.step();
    expect(c.tick-point.tick).toBe(expected);
    expect(c.done).toBe(false);
    expect(c.ball.vy).toBe(0);
    expect(Math.hypot(c.ball.vx,c.ball.vz)).toBeLessThan(.5);
    expect(c.athletes.every(a=>Math.hypot(a.vx,a.vz)<.2)).toBe(true);
    // Exactly the same real closure must continue on any protected/interactive beat.
    for (const denied of [{ordinaryUnified:false},{manual:true},{fault:true},{game:true},{final:true},
      {changeover:true},{pendingSave:true}]) expect(closurePresentationComplete(c,{...context,...denied})).toBe(false);
    while(!c.done)c.step();
    expect(c.tick-point.tick).toBe(CLOSURE_TICKS);
    expect(closurePresentationComplete(c,{...context,manual:true})).toBe(true);
    expect(JSON.stringify(point.replayData())).toBe(record);
  }
});
