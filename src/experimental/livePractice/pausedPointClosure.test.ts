import { expect, it } from 'vitest';
import { closureFrame, pauseForCourtSettings, resumeClosureDoneAt, settledPointHoldMs } from './pausedPointClosure';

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
