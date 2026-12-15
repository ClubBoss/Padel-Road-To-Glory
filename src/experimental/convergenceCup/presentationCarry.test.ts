import { expect, it } from 'vitest';
import { cupPresentationCarry } from './presentationCarry';

it('keeps opted-in Cup and Living Career presentation through the existing round trip', () => {
  expect(cupPresentationCarry('?cupRoad5=1&living5=1', true, true)).toBe('&cupRoad5=1&living5=1');
  expect(cupPresentationCarry('?cupRoad5=1&living5=1', true, false)).toBe('&cupRoad5=1');
  expect(cupPresentationCarry('?cupRoad5=1&living5=1', false, false)).toBe('');
  expect(cupPresentationCarry('?cupRoad5=0&living5=2&debug=1', true, true)).toBe('');
  expect(cupPresentationCarry('', true, true)).toBe('');
});
