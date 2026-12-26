import { describe, expect, it } from 'vitest';
import { fullBy, nextTime, SETS_BEFORE_A_REST, type Facts } from './nextTime';

const facts = (x: Partial<Facts> = {}): Facts => ({ sets: SETS_BEFORE_A_REST, gain: 20_000, when: 'by tomorrow morning', ...x });
const studio = (short: number) => ({ name: 'Club Studio', home: true, short });
describe('The line for next time', () => {
  it('waits for a few sets in one sitting and stays silent when nothing is known', () => {
    expect(nextTime(facts({ sets: SETS_BEFORE_A_REST - 1, point: 1, saving: studio(100) }))).toBeUndefined();
    expect(nextTime(facts())).toBeUndefined();
    expect(nextTime(facts({ point: 9, rival: 'Rafa & Bea', near: [3, 0, 2, 6], opens: { name: 'Clips', sets: 4 } }))).toBeUndefined();
  });
  it('says the bank earns the rest only when a full bank really covers it', () => {
    expect(nextTime(facts({ saving: studio(20_000) }))).toEqual({ id: 'move', what: 'move to Club Studio', note: 'Your bank earns the rest by tomorrow morning' });
    expect(nextTime(facts({ saving: studio(20_000), waiting: true }))?.note).toBe('Collect now, and your bank earns the rest by tomorrow morning');
    expect(nextTime(facts({ saving: studio(20_001) }))).toEqual({ id: 'bank', what: 'closer to Club Studio', note: 'Your bank earns $200 by tomorrow morning' });
    expect(nextTime(facts({ saving: studio(0) }))).toBeUndefined();
    expect(nextTime(facts({ saving: { name: 'Legacy Wing 1', home: false, short: 1 } }))?.what).toBe('Legacy Wing 1');
  });
  it('puts a set lost by one game, a new section, a contract and a point before the money', () => {
    const far = { saving: studio(900_000) };
    expect(nextTime(facts({ ...far, rival: 'Rafa & Bea', near: [3, 0, 5, 6], point: 1 }))).toMatchObject({ id: 'near', note: 'One game short: 5:6' });
    expect(nextTime(facts({ ...far, rival: 'Rafa & Bea', near: [3, 0, 0, 1], opens: { name: 'Clips', sets: 1 }, point: 2 }))).toMatchObject({ id: 'opens', what: 'Clips', note: 'New after one more set' });
    expect(nextTime(facts({ ...far, deal: { brand: 'Rayo', cents: 30_000, need: 3, task: 'Win 3 sets in a row' }, point: 1 }))).toMatchObject({ id: 'deal', what: '$300 from Rayo', note: '2 of 3 done: Win 3 sets in a row' });
    expect(nextTime(facts({ ...far, point: 2 }))).toMatchObject({ id: 'point', note: 'About 2 more sets' });
  });
  it('names the time of a full bank as people do', () => {
    const at = (h: number, hours: number) => fullBy(new Date(2026, 11, 31, h, 30), hours);
    expect([at(23, 8), at(20, 8), at(9, 8), at(15, 8), at(7, 8), at(7, 4), at(10, 12), at(22, 14), at(13, 28)]).toEqual(
      ['by tomorrow morning', 'tonight', 'by this evening', 'by tonight', 'by this afternoon', 'by late morning', 'by tonight', 'by tomorrow afternoon', 'by tomorrow evening']);
    expect(at(13, 48)).toBe('in 48 h');
  });
});
