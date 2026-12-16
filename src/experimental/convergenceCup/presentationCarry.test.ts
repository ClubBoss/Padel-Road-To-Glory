import { expect, it } from 'vitest';
import { cupPresentationCarry, cupReturnCarry, cupReturnToCareer } from './presentationCarry';

it('keeps opted-in Cup and Living Career presentation through the existing round trip', () => {
  expect(cupPresentationCarry('?cupRoad5=1&living5=1', true, true)).toBe('&cupRoad5=1&living5=1');
  expect(cupPresentationCarry('?cupRoad5=1&living5=1', true, false)).toBe('&cupRoad5=1');
  expect(cupPresentationCarry('?cupRoad5=1&living5=1', false, false)).toBe('');
  expect(cupPresentationCarry('?cupRoad5=0&living5=2&debug=1', true, true)).toBe('');
  expect(cupPresentationCarry('', true, true)).toBe('');
});

it('honors return intent only on enhanced opted-in Cup navigation', () => {
  const enabled = '?cupRoad5=1';
  expect(cupReturnCarry(enabled, true)).toBe('&cupReturn=1');
  expect(cupReturnToCareer(enabled + cupReturnCarry(enabled, true), true)).toBe(true);
  expect(cupReturnCarry(enabled, false)).toBe('');
  expect(cupReturnToCareer(enabled, true)).toBe(false);
  expect(cupReturnToCareer('?cupReturn=1', true)).toBe(false);
  expect(cupReturnToCareer(enabled + '&cupReturn=1', false)).toBe(false);
});

it('preserves the optional Career notes on both local legs without widening the flag allowlist', () => {
  const outgoing = '/convergence/cup?lang=ru' + cupPresentationCarry(
    '?cupRoad5=1&living5=1&careerNotes4=1&debug=1&token=bad&db=external', true, true);
  expect(outgoing).toBe('/convergence/cup?lang=ru&cupRoad5=1&living5=1&careerNotes4=1');
  const search = new URL(outgoing, 'http://127.0.0.1').search;
  const incoming = '/playtest?lang=ru' + cupPresentationCarry(search, true, true) + cupReturnCarry(search, true);
  expect(incoming).toBe('/playtest?lang=ru&cupRoad5=1&living5=1&careerNotes4=1&cupReturn=1');
  expect(cupPresentationCarry('?cupRoad5=1&careerNotes4=1', true, true)).toBe('&cupRoad5=1');
  expect(cupPresentationCarry('?living5=1&careerNotes4=0', true, true)).toBe('&living5=1');
  expect(cupPresentationCarry('?living5=1&careerNotes4=1', true, false)).toBe('');
});
