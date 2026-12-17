import { expect, it } from 'vitest';
import { readyServiceMarker } from '../integratedMatch/readyServiceMarker';
import { sameVisibleCourtFrame } from './visibleCourtFrame';

it('redraws phase-owned second-serve cue while keeping a paused point immutable', () => {
  const point = {};
  const ready = { point, tick: 0, phase: 'ready', locale: 'ru', reducedMotion: true };
  const paused = { ...ready, phase: 'paused' };
  const spec = { server:'mia', attempt:2, deuce:true } as const;
  expect(readyServiceMarker(true, 'ready', true, spec, spec)).toEqual({server:'mia',attempt:2});
  expect(sameVisibleCourtFrame(ready, paused)).toBe(false);
  expect(readyServiceMarker(true, 'paused', true, spec, spec)).toBeUndefined();
  expect(sameVisibleCourtFrame(paused, ready)).toBe(false);
  expect(sameVisibleCourtFrame(paused, {...paused})).toBe(true);
  expect(sameVisibleCourtFrame(paused, {...paused, reducedMotion:false})).toBe(false);
});

it('preserves existing repaint conditions for animated court and language changes', () => {
  const current = { point: {}, tick: 12, phase: 'ended', locale: 'en', reducedMotion: false };
  expect(sameVisibleCourtFrame(null, current)).toBe(false);
  expect(sameVisibleCourtFrame(current, {...current, point:{}})).toBe(false);
  expect(sameVisibleCourtFrame(current, {...current, tick:13})).toBe(false);
  expect(sameVisibleCourtFrame(current, {...current, locale:'ru'})).toBe(false);
});
