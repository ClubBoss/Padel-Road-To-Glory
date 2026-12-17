import { expect, it } from 'vitest';
import { CourtReadiness } from './courtReadiness';

it('keeps an interrupted loading court pending through foreground return until its normal explicit Continue', () => {
  const gate = new CourtReadiness(true, false);
  gate.interrupt('loading');
  gate.interrupt('loading');
  expect(gate.holdLoadedCourt('ready', false)).toBe(true);
  expect(gate.holdLoadedCourt('ready', false)).toBe(false);
});

it('does not change uninterrupted or legacy opening, or mask terminal errors', () => {
  expect(new CourtReadiness(true, false).holdLoadedCourt('ready', false)).toBe(false);
  expect(new CourtReadiness(true, false).holdLoadedCourt('ready', true)).toBe(true);
  const legacy = new CourtReadiness(false, true);
  legacy.interrupt('loading');
  expect(legacy.holdLoadedCourt('ready', true)).toBe(false);
  const broken = new CourtReadiness(true, true);
  expect(broken.holdLoadedCourt('error', true)).toBe(false);
  const alreadyReady = new CourtReadiness(true, false);
  alreadyReady.interrupt('ready');
  expect(alreadyReady.holdLoadedCourt('ready', false)).toBe(false);
});
