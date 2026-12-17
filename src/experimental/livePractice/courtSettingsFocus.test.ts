import { expect, it } from 'vitest';
import { wrapCourtSettingsFocus } from './courtSettingsFocus';

it('keeps Tab and Shift+Tab within court settings at either boundary', () => {
  const controls = ['close', 'options', 'resume'];
  expect(wrapCourtSettingsFocus(controls, 'close', true)).toBe('resume');
  expect(wrapCourtSettingsFocus(controls, 'resume', false)).toBe('close');
  expect(wrapCourtSettingsFocus(controls, 'options', false)).toBeUndefined();
  expect(wrapCourtSettingsFocus(controls, 'options', true)).toBeUndefined();
});

it('recovers focus from outside and handles a single available control', () => {
  expect(wrapCourtSettingsFocus(['close', 'resume'], null, false)).toBe('close');
  expect(wrapCourtSettingsFocus(['close', 'resume'], null, true)).toBe('resume');
  expect(wrapCourtSettingsFocus(['close'], 'close', true)).toBe('close');
  expect(wrapCourtSettingsFocus([], null, false)).toBeUndefined();
});
