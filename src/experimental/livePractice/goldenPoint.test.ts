import { expect, it } from 'vitest';
import { LiveSet } from './liveSet';
import { isGoldenPoint } from './goldenPoint';

it('distinguishes regular deuce from tie-break, maintaining the stakes after a first fault', () => {
  const set = new LiveSet();
  const point = (winner: 'near' | 'far') => set.record({ winner, reason: 'second_bounce' });
  for (let i = 0; i < 3; i++) { point('near'); point('far'); }
  expect(isGoldenPoint(set)).toBe(true);
  set.record({ winner: 'far', reason: 'service_fault' });
  expect(isGoldenPoint(set)).toBe(true);
  point('near');
  expect(isGoldenPoint(set)).toBe(false);
  for (const winner of ['far','near','far','near','far','near','far'] as const) {
    for (let i = 0; i < 4; i++) point(winner);
  }
  expect(set.tieBreak).toBe(true);
  for (let i = 0; i < 3; i++) { point('near'); point('far'); }
  expect(isGoldenPoint(set)).toBe(false);
});
