import { expect, it } from 'vitest';
import { pointOutcomeSurface } from './pointOutcomeSurface';

const base = { clubhouse: true, canPause: true, result: true, finishedSet: false, phase: 'ended', menu: false, finishing: false };
it('gives an actual paused point to the action sheet, never both lower surfaces', () => {
  expect(pointOutcomeSurface(base)).toBe('court');
  expect(pointOutcomeSurface({ ...base, phase: 'paused' })).toBe('pause');
  expect(pointOutcomeSurface({ ...base, phase: 'paused', result: false })).toBeUndefined();
  expect(pointOutcomeSurface({ ...base, phase: 'paused', menu: true })).toBeUndefined();
  expect(pointOutcomeSurface({ ...base, phase: 'paused', finishing: true })).toBeUndefined();
});
it('does not suppress legacy or final-result actions', () => {
  expect(pointOutcomeSurface({ ...base, phase: 'paused', clubhouse: false })).toBe('court');
  expect(pointOutcomeSurface({ ...base, phase: 'paused', finishedSet: true })).toBe('court');
  expect(pointOutcomeSurface({ ...base, phase: 'paused', canPause: false })).toBe('court');
});
