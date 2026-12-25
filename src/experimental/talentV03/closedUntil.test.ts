import { expect, it } from 'vitest';
import type { DeltaState } from '../w19/deltaEngine';
import { closedUntil } from './closedUntil';

it('names what has to end before points and techniques open', () => {
  const at = (x: object) => closedUntil({ draft: null, ...x } as unknown as DeltaState);
  expect(at({ tour: { active: {} } })).toBe('After the Arena tour');
  expect(at({ development: { home: {} } })).toBe('After training');
  expect(at({})).toBeUndefined();
});
