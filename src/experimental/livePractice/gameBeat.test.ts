import { expect, it } from 'vitest';
import { LiveSet } from './liveSet';
import { liveSetStatus } from './goldenPoint';
import { earnedGameBeat, settledCourtScoreCues } from './gameBeat';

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

it('plays exactly one scoring signal for a point, game, or set for either pair', () => {
  expect(settledCourtScoreCues({}, undefined, 'point_win')).toEqual(['point_win']);
  expect(settledCourtScoreCues({}, undefined, 'point_loss')).toEqual(['point_loss']);
  expect(settledCourtScoreCues({}, 'near', 'point_win')).toEqual(['game_win']);
  expect(settledCourtScoreCues({}, 'far', 'point_loss')).toEqual(['game_loss']);
  expect(settledCourtScoreCues({ winner: 'near' }, 'near', 'point_win')).toEqual(['set_win']);
  expect(settledCourtScoreCues({ winner: 'far' }, 'far', 'point_loss')).toEqual(['set_loss']);
  expect(settledCourtScoreCues({}, undefined, undefined)).toEqual([]);
});

it('keeps a first fault distinct and treats a double fault as the point actually awarded', () => {
  expect(settledCourtScoreCues({ fault: 'fault' }, undefined, undefined)).toEqual(['fault']);
  expect(settledCourtScoreCues({ fault: 'double' }, undefined, 'point_loss')).toEqual(['point_loss']);
  expect(settledCourtScoreCues({ fault: 'double' }, 'far', 'point_loss')).toEqual(['game_loss']);
  expect(settledCourtScoreCues({ fault: 'double', winner: 'near' }, undefined, 'point_win')).toEqual(['set_win']);
});
