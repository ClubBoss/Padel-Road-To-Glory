import { expect, it } from 'vitest';
import type { IncState } from '../incrementalV02/state';
import type { DeltaState } from '../w19/deltaEngine';
import { homeCardDue, readHomeNote, type HomeCard } from './homeCards';
import { readOwnSide } from './ownSide';

const ALL: HomeCard[] = ['train', 'goals', 'invest', 'deals', 'titles', 'more'];
const at = (matchSeq: number) => ({ matchSeq } as DeltaState), inc = (world: object) => ({ world } as unknown as IncState);
it('an early title does not open every picture of Home at once', () => {
  const due = (seq: number) => ALL.filter(id => homeCardDue(at(seq), inc({}), id)).length;
  for (let seq = 1; seq < 12; seq++) expect(due(seq) - due(seq - 1)).toBeLessThanOrEqual(1);
  expect(due(9)).toBe(ALL.length);
});
it('nothing in use and nothing asked for is hidden', () => {
  expect(homeCardDue(at(2), inc({ deals: { now: {} } }), 'deals')).toBe(true);
  for (const id of ALL) expect(homeCardDue(at(1), inc({ guide: { all: true } }), id)).toBe(true);
});
it('a career under way keeps what it already saw, a new one starts empty', () => {
  expect(readHomeNote(null, '1', 5, ALL).known).toEqual(ALL);
  expect(readHomeNote(null, '1', 0, ['train']).known).toEqual([]);
  expect(readHomeNote('{"id":"1","known":["train","x"]}', '1', 30, ALL).known).toEqual(['train']);
  expect(readHomeNote('{"id":"2","known":[]}', '1', 30, ALL).known).toEqual(ALL);
  expect(readHomeNote('broken', '1', 30, ALL).known).toEqual(ALL);
});
it('the chosen side belongs to one career', () => {
  expect(readOwnSide(7, '{"id":7,"side":"right"}')).toBe('right');
  for (const raw of ['{"id":8,"side":"right"}', '{"id":7,"side":"up"}', 'x', null]) expect(readOwnSide(7, raw)).toBeUndefined();
});
