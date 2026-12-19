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

it('does not start an ordinary set behind Settings, even if Settings closed before the art arrived', () => {
  const gate = new CourtReadiness(true, false);
  expect(gate.settingsOpened('loading', true, true)).toBe(false);
  // Repeat opening and menu dismissal do not clear the one-shot latch.
  expect(gate.settingsOpened('loading', true, true)).toBe(false);
  expect(gate.holdLoadedCourt('ready', false)).toBe(true);
  // An already paused court only continues by the independent Resume action.
  expect(gate.settingsOpened('paused', true, true)).toBe(false);
  expect(gate.holdLoadedCourt('ready', false)).toBe(false);
});

it('keeps non-ordinary loading and protected terminal handling unchanged', () => {
  const nonOrdinary = new CourtReadiness(true, false);
  expect(nonOrdinary.settingsOpened('loading', true, false)).toBe(false);
  expect(nonOrdinary.holdLoadedCourt('ready', false)).toBe(false);
  expect(nonOrdinary.settingsOpened('live', false, false)).toBe(true);
  expect(nonOrdinary.settingsOpened('ended', false, false)).toBe(false);
  expect(nonOrdinary.settingsOpened('error', true, false)).toBe(false);
});

it('coalesces Settings with OS-level interruptions into one normal ready pause', () => {
  const gate = new CourtReadiness(true, true);
  gate.settingsOpened('loading', true, true);
  gate.interrupt('loading');
  expect(gate.holdLoadedCourt('ready', true)).toBe(true);
  expect(gate.settingsOpened('paused', true, true)).toBe(false);
  expect(gate.holdLoadedCourt('ready', false)).toBe(false);
});

it('transfers a Settings interruption recorded before court controls install into the first load only', () => {
  const gate = new CourtReadiness(true, false, true);
  expect(gate.holdLoadedCourt('ready', false)).toBe(true);
  expect(gate.holdLoadedCourt('ready', false)).toBe(false);
  expect(new CourtReadiness(true, false, false).holdLoadedCourt('ready', false)).toBe(false);
  expect(new CourtReadiness(false, false, true).holdLoadedCourt('ready', false)).toBe(false);
});
