import { describe, expect, it } from 'vitest';
import { careerVariant } from './variant';

describe('Living Home proof isolation', () => {
  const control = '?v10a2=1&gear=earned&prep=auto&reveal=bag';
  it('is opt-in on the A2 challenger and isolates the save key', () => {
    const before = careerVariant(control);
    const proof = careerVariant(control + '&homeproof=1');
    expect(before.homeproof).toBe(false);
    expect(proof.homeproof).toBe(true);
    expect(proof.key).not.toBe(before.key);
    expect(proof.earned).toBe(before.earned);
    expect(proof.preparation).toBe(before.preparation);
    expect(proof.reveal).toBe(before.reveal);
    expect(careerVariant('?v10a=1&homeproof=1').homeproof).toBe(false);
  });
  it('preserves the proof and entitlement options when changing language', () => {
    const proof = careerVariant(control + '&homeproof=1');
    const url = new URL(proof.languageHref(false), 'http://localhost');
    const localized = careerVariant(url.search);
    expect(url.searchParams.get('lang')).toBe('ru');
    expect(localized.key).toBe(proof.key);
    expect(localized.homeproof).toBe(true);
  });
});
