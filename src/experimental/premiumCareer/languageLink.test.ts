import { describe, expect, it } from 'vitest';
import { careerVariant } from '../v8c/variant';

describe('language link keeps the premium career (QF-08)', () => {
  it('EN to RU keeps premium=1 and the hybrid-art route', () => {
    const href = careerVariant('?sportfirst=bplus-sport-hybrid-art&premium=1').languageHref(false);
    const q = new URLSearchParams(href.split('?')[1]);
    expect(q.get('premium')).toBe('1');
    expect(q.get('lang')).toBe('ru');
    expect(q.get('sportfirst')).toBe('bplus-sport-hybrid-art');
  });
  it('RU to EN keeps premium=1 and drops lang', () => {
    const q = new URLSearchParams(careerVariant('?sportfirst=bplus-sport-hybrid-art&premium=1&lang=ru').languageHref(true).split('?')[1]);
    expect(q.get('premium')).toBe('1');
    expect(q.has('lang')).toBe(false);
  });
  it('a non-premium link is unchanged', () => {
    expect(careerVariant('?sportfirst=bplus-sport-hybrid-art').languageHref(false)).not.toContain('premium');
  });
});
