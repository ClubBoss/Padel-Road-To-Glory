import { expect, it } from 'vitest';
import { careerVariant } from '../../src/experimental/v8c/variant';

it('isolates the challenger from all V10.A and V9.A route namespaces without changing gameplay options', () => {
  const keys = new Set<string>();
  const flags = ['', '&prep=auto', '&gear=earned', '&gear=earned&prep=auto',
    '&gear=earned&prep=auto&reveal=bag', '&gear=earned&reward=cash', '&guided=0'];
  for (const wave of ['v9a','v10a','v10a2']) {
    for (const suffix of flags) {
      const variant = careerVariant('?' + wave + '=1' + suffix);
      expect(variant.challenger).toBe(wave === 'v10a2');
      expect(variant.visual).toBe(wave !== 'v9a');
      expect(variant.v9a).toBe(true);
      expect(keys.has(variant.key)).toBe(false);
      expect(careerVariant(variant.languageHref(false).split('?')[1]!).key).toBe(variant.key);
      expect(careerVariant(variant.languageHref(true).split('?')[1]!).key).toBe(variant.key);
      keys.add(variant.key);
      if (wave === 'v10a2') {
        const baseline = careerVariant('?v10a=1' + suffix);
        for (const name of ['integrated','guided','mode','preparation','earned','reveal','v9a','visual'] as const) {
          expect(variant[name]).toBe(baseline[name]);
        }
      }
    }
  }
  expect(keys.size).toBe(21);
});
