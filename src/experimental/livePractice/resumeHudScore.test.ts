import { expect, it } from 'vitest';
import { readyHudScore } from './LivePractice';
import { LiveSet } from './liveSet';

it('starts with verified set games even before the first post-resume attempt completes', () => {
  const set = new LiveSet();
  const players = ['near', 'far', 'near', 'far', 'near', 'far'] as const;
  for (const side of players) for (let i = 0; i < 4; i++) set.record({ winner: side, reason: 'second_bounce' });
  for (const side of ['near', 'near', 'far', 'near'] as const) set.record({ winner: side, reason: 'second_bounce' });
  expect(set.games).toEqual({ near: 3, far: 3 });
  expect(set.points).toEqual({ near: 3, far: 1 });
  expect(readyHudScore({ near: 0, far: 0 }, false, [set.games.near, set.games.far])).toEqual({ near: 3, far: 3 });
  expect(set.points).toEqual({ near: 3, far: 1 });
});

it('keeps existing same-run scoring and resets fresh or non-set starts as before', () => {
  const stale = { near: 2, far: 1 };
  expect(readyHudScore(stale, true, [3, 3])).toEqual(stale);
  expect(readyHudScore(stale, true)).toEqual(stale);
  expect(readyHudScore(stale, false, [0, 0])).toEqual({ near: 0, far: 0 });
  expect(readyHudScore(stale, false)).toEqual({ near: 0, far: 0 });
});
