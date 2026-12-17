import { expect, it } from 'vitest';
import { LiveSet } from './liveSet';
import { liveSetStatus } from './goldenPoint';
import { earnedGameBeat } from './gameBeat';

it('awards the premium game beat only on the real non-final game transition', () => {
  const set = new LiveSet();
  const score = () => liveSetStatus(set);
  const point = () => set.record({winner:'near', reason:'second_bounce'});
  expect(earnedGameBeat(undefined, score(), 'near')).toBeUndefined();
  let before = score();
  point();
  expect(earnedGameBeat(before, score(), 'near')).toBeUndefined();
  point(); point(); before = score();
  set.record({winner:'far',reason:'service_fault'});
  expect(earnedGameBeat(before, liveSetStatus(set, 'fault'), 'far')).toBeUndefined();
  point();
  expect(earnedGameBeat(before, score(), 'near')).toBe('near');
  expect(earnedGameBeat(before, score(), 'far')).toBeUndefined();
  expect(earnedGameBeat(before, { ...score(), winner:'near' }, 'near')).toBeUndefined();
});
