import { describe, expect, it } from 'vitest';
import { readOrdinarySpeed, writeOrdinarySpeed } from './ordinarySpeedPref';

describe('isolated ordinary Auto pace preference', () => {
  it('defaults to direct 1x and persists only valid speeds', () => {
    let raw: string | null = null;
    const storage = {getItem: () => raw, setItem: (_: string, value: string) => { raw = value; }};
    expect(readOrdinarySpeed(storage)).toBe(1);
    writeOrdinarySpeed(3, storage);
    expect(readOrdinarySpeed(storage)).toBe(3);
    writeOrdinarySpeed(2, storage);
    expect(readOrdinarySpeed(storage)).toBe(2);
    // Manual takeover returns the preference to 1x.
    writeOrdinarySpeed(1, storage);
    expect(readOrdinarySpeed(storage)).toBe(1);
    raw = '99'; expect(readOrdinarySpeed(storage)).toBe(1);
  });
  it('fails open at 1x even when storage is unavailable', () => {
    const storage = {getItem: () => { throw Error('disabled'); }, setItem: () => { throw Error('disabled'); }};
    expect(readOrdinarySpeed(storage)).toBe(1);
    expect(() => writeOrdinarySpeed(3, storage)).not.toThrow();
  });
});
