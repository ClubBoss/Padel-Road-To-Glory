import { describe, expect, it } from 'vitest';
import { isLivingCareer, LIVING_MUTE_KEY, readLivingMute, readLivingStorySeen, writeLivingMute, writeLivingStorySeen } from './livingSession';

describe('private Living Career session', () => {
  it('requires the explicit Living flag on the private Beta route', () => {
    expect(isLivingCareer(true, new URLSearchParams('living=1'))).toBe(true);
    expect(isLivingCareer(false, new URLSearchParams('living=1'))).toBe(false);
    expect(isLivingCareer(true, new URLSearchParams('living=0'))).toBe(false);
    expect(isLivingCareer(true, new URLSearchParams(''))).toBe(false);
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
