import { describe, expect, it } from 'vitest';
import { readHighContrastCourt, writeHighContrastCourt } from './courtContrastPref';

describe('courtContrastPref', () => {
  it('defaults to false without storage and persists explicit toggles safely', () => {
    expect(readHighContrastCourt(undefined)).toBe(false);
    writeHighContrastCourt(true, undefined);

    const map = new Map<string, string>();
    const storage = {
      getItem: (k: string) => map.get(k) ?? null,
      setItem: (k: string, v: string) => { map.set(k, v); },
      removeItem: (k: string) => { map.delete(k); },
    };

    expect(readHighContrastCourt(storage)).toBe(false);
    writeHighContrastCourt(true, storage);
    expect(readHighContrastCourt(storage)).toBe(true);
    writeHighContrastCourt(false, storage);
    expect(readHighContrastCourt(storage)).toBe(false);
  });
});
