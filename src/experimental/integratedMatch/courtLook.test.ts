import { describe, expect, it } from 'vitest';
import people from '../careerWorld/people.json';
import { resolveCastVisualProfile } from './castIdentity';
import { applyCourtLook, clothOrHair, withCourtLook } from './courtLook';

describe('rivals on court wear the colours of their portrait', () => {
  it('changes only the colour, and only in Career World', () => {
    const profile = resolveCastVisualProfile('Valeria', 'far', 'mia');
    expect(withCourtLook(profile, false)).toBe(profile);
    const look = withCourtLook(profile, true);
    expect(look).toMatchObject({ baseBank: profile.baseBank, accentColor: profile.accentColor,
      look: { hair: people.valeria.hair, shirt: people.valeria.shirt } });
    expect(look.key).not.toBe(profile.key);
  });
  it('never recolours the partner', () => {
    const partner = resolveCastVisualProfile('Sofia', 'near');
    expect(withCourtLook(partner, true)).toBe(partner);
  });
  it('tells hair and shirt from skin and outline', () => {
    expect(clothOrHair('mia', 168, 72, 24, 0.35)).toBe('shirt');
    expect(clothOrHair('mia', 96, 40, 30, 0.08)).toBe('hair');
    for (const bank of ['mia', 'leo', 'nora', 'sam'] as const) {
      expect(clothOrHair(bank, 216, 144, 120, 0.3), bank).toBeUndefined();
      expect(clothOrHair(bank, 24, 4, 24, 0.7), bank).toBeUndefined();
    }
  });
  it('leaves skin and see-through pixels byte for byte', () => {
    const data = new Uint8ClampedArray([216, 144, 120, 255, 168, 72, 24, 0, 168, 72, 24, 255, 168, 72, 24, 255]);
    applyCourtLook(data, 4, 'leo', { hair: [0, 0, 0], shirt: [10, 200, 10] });
    expect([...data.slice(0, 8)]).toEqual([216, 144, 120, 255, 168, 72, 24, 0]);
    expect(data[9]).toBeGreaterThan(data[8]!);
  });
});
