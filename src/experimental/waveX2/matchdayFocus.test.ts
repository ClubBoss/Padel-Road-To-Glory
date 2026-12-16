import { describe, expect, it } from 'vitest';
import { focusScrollCorrection } from './matchdayFocus';

describe('Matchday keyboard focus above sticky court actions', () => {
  it('exposes the full actual RU320 receiving target under the sticky Play block', () => {
    expect(focusScrollCorrection({ top: 452.03, bottom: 496.03 }, { top: 61, bottom: 434 })).toBeCloseTo(66.03);
  });
  it('leaves already visible target alone and uses the same rule for the upper inset', () => {
    expect(focusScrollCorrection({ top: 321.03, bottom: 365.03 }, { top: 61, bottom: 409.625 })).toBe(0);
    expect(focusScrollCorrection({ top: 52, bottom: 96 }, { top: 61, bottom: 434 })).toBe(-13);
  });
  it('does not fight the player when the viewport cannot contain the target', () => {
    expect(focusScrollCorrection({ top: 45, bottom: 120 }, { top: 61, bottom: 95 })).toBe(0);
  });
});
