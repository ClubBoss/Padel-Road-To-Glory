import { expect, it } from 'vitest';
import { courtBackAction } from './courtLeave';

it('routes active and between-point career play to choices rather than discarding a rally', () => {
  const route = (phase: string, completedSet = false, checkpointExit = true, transferred = false) =>
    courtBackAction({ phase, completedSet, checkpointExit, transferred });
  for (const phase of ['ready', 'live', 'ended']) expect(route(phase)).toBe('pause');
  expect(route('paused')).toBe('focus-choice');
  expect(route('ended', true)).toBe('leave');
  expect(route('error')).toBe('leave');
  expect(route('live', false, false)).toBe('leave');
  expect(route('live', false, true, true)).toBe('ignore');
});
