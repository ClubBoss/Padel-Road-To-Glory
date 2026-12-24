import { expect, it } from 'vitest';
import { personalPlace, rankedPeople } from './personalRank';

it('gives partners one shared place and counts both of them before the next pair', () => {
  const rows = [{ id: 'a', name: 'Ahmed & Marta', points: 90 }, { id: 'you', name: 'You', points: 70 }, { id: 'b', name: 'Raul & Zoe', points: 70 }];
  const people = rankedPeople(rows, { id: 'you', name: 'Alex', partner: 'Mateo' });
  expect(people.map(p => [p.place, p.name, p.points])).toEqual([[1, 'Ahmed', 90], [1, 'Marta', 90], [3, 'Alex', 70], [3, 'Mateo', 70], [5, 'Raul', 70], [5, 'Zoe', 70]]);
  expect(people.filter(p => p.you).map(p => p.name)).toEqual(['Alex']);
  expect(rankedPeople(rows, { id: 'you', name: 'Alex', partner: 'Mateo' }, 2).map(p => p.place)).toEqual([5, 5]);
  expect(personalPlace(50)).toBe(99);
});
