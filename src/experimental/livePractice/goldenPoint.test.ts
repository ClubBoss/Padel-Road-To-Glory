import { expect, it } from 'vitest';
import { LiveSet } from './liveSet';
import { liveSetStatus, setPointSide } from './goldenPoint';

it('distinguishes regular deuce from tie-break, maintaining the stakes after a first fault', () => {
  const set = new LiveSet();
  const point = (winner: 'near' | 'far') => set.record({ winner, reason: 'second_bounce' });
  for (let i = 0; i < 3; i++) { point('near'); point('far'); }
  expect(liveSetStatus(set)).toMatchObject({ points: ['40', '40'], golden: true });
  set.record({ winner: 'far', reason: 'service_fault' });
  expect(liveSetStatus(set, 'fault')).toMatchObject({ points: ['40', '40'], golden: true, attempt: 2, fault: 'fault' });
  point('near');
  expect(liveSetStatus(set).golden).toBe(false);
  for (const winner of ['far','near','far','near','far','near','far'] as const) {
    for (let i = 0; i < 4; i++) point(winner);
  }
  expect(set.tieBreak).toBe(true);
  for (let i = 0; i < 3; i++) { point('near'); point('far'); }
  expect(liveSetStatus(set).golden).toBe(false);
});

it('projects authoritative set-point stakes strictly from the short-set contract', () => {
  expect(setPointSide({ winner: undefined, tieBreak: false, games: { near: 3, far: 1 }, points: { near: 3, far: 2 } })).toBe('near');
  expect(setPointSide({ winner: undefined, tieBreak: false, games: { near: 2, far: 3 }, points: { near: 1, far: 3 } })).toBe('far');
  expect(setPointSide({ winner: undefined, tieBreak: false, games: { near: 3, far: 3 }, points: { near: 3, far: 2 } })).toBeUndefined();
  expect(setPointSide({ winner: undefined, tieBreak: true, games: { near: 4, far: 4 }, points: { near: 6, far: 5 } })).toBe('near');
  expect(setPointSide({ winner: undefined, tieBreak: true, games: { near: 4, far: 4 }, points: { near: 6, far: 6 } })).toBeUndefined();
  expect(setPointSide({ winner: 'near', tieBreak: false, games: { near: 4, far: 1 }, points: { near: 0, far: 0 } })).toBeUndefined();
});
