import { expect, it } from 'vitest';
import { LiveSet } from './liveSet';
import { liveServeHandoff } from './liveServeHandoff';

it('uses the actual service order only when a new server takes their first attempt', () => {
  const set = new LiveSet();
  const next = () => liveServeHandoff(set.history.at(-1), set.next(), set.winner);
  expect(next()).toBeUndefined();
  set.record({winner:'far',reason:'service_fault'});
  expect(next()).toBeUndefined();
  set.record({winner:'near',reason:'second_bounce'});
  expect(next()).toBeUndefined();
  for (let i = 0; i < 3; i++) set.record({winner:'near',reason:'second_bounce'});
  expect(next()).toBe('mia');
  set.record({winner:'near',reason:'service_fault'});
  expect(next()).toBeUndefined();
  for (let i = 0; i < 4; i++) set.record({winner:'far',reason:'second_bounce'});
  expect(next()).toBe('mateo');
});
