import { expect, it } from 'vitest';
import { cupNeedsCourt } from './waveX2Model';

it('plays a cup on court only, and leaves Quick where a cup has no court set', () => {
  expect(cupNeedsCourt({ arenaEvent: 'glass', lateLive: true })).toBe(true);
  expect(cupNeedsCourt({ arenaEvent: 'glass' })).toBe(false); // A trial partner: the court does not take this cup.
  expect(cupNeedsCourt({ lateLive: true })).toBe(false); // An ordinary set during a tour keeps Quick.
  expect(cupNeedsCourt(null)).toBe(false);
});
