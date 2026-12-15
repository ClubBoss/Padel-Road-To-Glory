import { expect, it } from 'vitest';
import { cupRoad } from './cupRoad';

const en = (s: string) => s;
const ru = (_: string, s: string) => s;
const won = { near: 2, far: 1 };

it('never carries last edition into this semifinal or invents an unlocked final', () => {
  expect(cupRoad('glass', won, 0, false, undefined, en)).toEqual(['Set 1', 'Win the semifinal']);
  expect(cupRoad('glass', undefined, 2, true, undefined, ru)).toEqual(['Продолжить сет 3', 'Выиграйте полуфинал']);
});
it('keeps terminal advancement and trophy pending until settlement', () => {
  expect(cupRoad('glass', undefined, 2, false, 'near', en)).toEqual(['Won', 'Advance to enter']);
  expect(cupRoad('glass', undefined, 3, false, 'far', en)).toEqual(['Lost', 'Not reached']);
  expect(cupRoad('overhead', won, 3, false, 'near', ru)).toEqual(['Победа 2:1', 'Забрать кубок']);
  expect(cupRoad('overhead', won, 2, false, 'far', en)).toEqual(['Won 2:1', 'Lost']);
});
it('reconstructs a reopened final with its verified semifinal result', () => {
  expect(cupRoad('overhead', won, 1, true, undefined, en)).toEqual(['Won 2:1', 'Resume set 2']);
});
