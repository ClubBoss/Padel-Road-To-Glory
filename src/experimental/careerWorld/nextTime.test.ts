import { describe, expect, it } from 'vitest';
import { nextTime, SETS_BEFORE_A_REST, type Facts } from './nextTime';

const facts = (x: Partial<Facts> = {}): Facts => ({ sets: SETS_BEFORE_A_REST, gain: 20_000, hours: 8, ...x });
describe('The line for next time', () => {
  it('waits for a few sets in one sitting and stays silent when nothing is near', () => {
    expect(nextTime(facts({ sets: SETS_BEFORE_A_REST - 1, point: 1 }))).toBeUndefined();
    expect(nextTime(facts())).toBeUndefined();
    expect(nextTime(facts({ point: 9, home: { name: 'Club Studio', short: 900_000 }, rival: 'Rafa & Bea', near: [3, 0, 2, 6] }))).toBeUndefined();
  });
  it('says the bank earns the rest only when a full bank really covers it', () => {
    expect(nextTime(facts({ home: { name: 'Club Studio', short: 20_000 } }))).toEqual({ id: 'move', what: 'move to Club Studio', note: 'Your bank can earn the rest in 8 h' });
    expect(nextTime(facts({ home: { name: 'Club Studio', short: 20_001 } }))).toEqual({ id: 'home', what: 'move to Club Studio', note: '$201 to go' });
    expect(nextTime(facts({ home: { name: 'Club Studio', short: 0 } }))).toBeUndefined();
  });
  it('remembers a set lost by one game and a skill point that is close', () => {
    expect(nextTime(facts({ rival: 'Rafa & Bea', near: [3, 0, 5, 6], point: 1 }))).toMatchObject({ id: 'near', note: 'One game short: 5:6' });
    expect(nextTime(facts({ rival: 'Rafa & Bea', near: [3, 0, 0, 1], point: 2 }))).toMatchObject({ id: 'point', note: 'About 2 more sets' });
  });
});
