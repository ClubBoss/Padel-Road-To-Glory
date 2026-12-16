import { describe, expect, it } from 'vitest';
import { clubhouseUxEnabled, isLivingCareer, isProductIntegrity, LIVING_MUTE_KEY, PRODUCT_INTEGRITY_DB, readLivingMute, readLivingStorySeen, writeLivingMute, writeLivingStorySeen } from './livingSession';

describe('private Living Career session', () => {
  it('uses the new visual language only on the explicit private premium route', () => {
    for (const input of ['', 'ux6=0', 'ux6=1&ux6=1', 'ux6=1&ux6=0']) {
      expect(clubhouseUxEnabled('/playtest', new URLSearchParams(input), true)).toBe(false);
    }
    const q = new URLSearchParams('ux6=1');
    expect(clubhouseUxEnabled('/playtest', q, true)).toBe(true);
    expect(clubhouseUxEnabled('/playtest', q, false)).toBe(false);
    expect(clubhouseUxEnabled('/career', q, true)).toBe(false);
  });

  it('requires the explicit Living flag on the private Beta route', () => {
    expect(isLivingCareer(true, new URLSearchParams('living=1'))).toBe(true);
    expect(isLivingCareer(false, new URLSearchParams('living=1'))).toBe(false);
    expect(isLivingCareer(true, new URLSearchParams('living=0'))).toBe(false);
    expect(isLivingCareer(true, new URLSearchParams(''))).toBe(false);
  });

  it('requires the fourth explicit opt-in and isolates both preferences', () => {
    const q = new URLSearchParams('integrity=1');
    expect(isProductIntegrity(true, q)).toBe(true);
    expect(isProductIntegrity(false, q)).toBe(false);
    expect(isProductIntegrity(true, new URLSearchParams('integrity=0'))).toBe(false);
    const data = new Map<string, string>();
    const s = { setItem: (key: string, value: string) => data.set(key, value), getItem: (key: string) => data.get(key) ?? null };
    writeLivingMute(true, s, PRODUCT_INTEGRITY_DB);
    writeLivingStorySeen(3, s, PRODUCT_INTEGRITY_DB);
    expect(readLivingMute(false, s)).toBe(false);
    expect(readLivingStorySeen(s)).toBe(0);
    expect(readLivingMute(false, s, PRODUCT_INTEGRITY_DB)).toBe(true);
    expect(readLivingStorySeen(s, PRODUCT_INTEGRITY_DB)).toBe(3);
  });

  it('remembers both values using only the isolated key', () => {
    const values = new Map([['another-career:mute', '1']]);
    const s = { setItem: (key: string, value: string) => values.set(key, value), getItem: (key: string) => values.get(key) ?? null };
    expect(readLivingMute(false, s)).toBe(false);
    writeLivingMute(true, s);
    expect(readLivingMute(false, s)).toBe(true);
    writeLivingMute(false, s);
    expect(readLivingMute(true, s)).toBe(false);
    expect(values.get(LIVING_MUTE_KEY)).toBe('0');
    expect(values.get('another-career:mute')).toBe('1');
  });

  it('remembers only valid per-tab story acknowledgement without touching audio or saves', () => {
    const values = new Map<string, string>();
    const s = { setItem: (key: string, value: string) => values.set(key, value), getItem: (key: string) => values.get(key) ?? null };
    expect(readLivingStorySeen(s)).toBe(0);
    writeLivingStorySeen(2, s);
    writeLivingStorySeen(8, s);
    expect(readLivingStorySeen(s)).toBe(2);
    expect(values.size).toBe(1);
    expect(values.has(LIVING_MUTE_KEY)).toBe(false);
  });

  it('falls back gracefully when browser storage throws', () => {
    const fail = () => { throw new Error('blocked'); };
    expect(readLivingMute(true, {getItem:fail})).toBe(true);
    expect(() => writeLivingMute(true, {setItem:fail})).not.toThrow();
  });
});
