import { describe, expect, it } from 'vitest';
import { athleteDisplayNameKey, readAthleteDisplayName, writeAthleteDisplayName } from './athleteDisplayName';

describe('optional visual athlete name', () => {
  it('stores the same name on reopening this career only and refuses a stale tab edit', () => {
    const entries = new Map<string,string>();
    const storage = {
      getItem: (key:string) => entries.get(key) ?? null,
      setItem: (key:string,value:string) => { entries.set(key,value); },
      removeItem: (key:string) => { entries.delete(key); },
    };
    const scope=athleteDisplayNameKey('stamina', 42)!;
    const other=athleteDisplayNameKey('stamina', 43)!;
    const otherProfile=athleteDisplayNameKey('quick', 42)!;
    expect(readAthleteDisplayName(scope,storage)).toBeUndefined();
    expect(writeAthleteDisplayName(scope,undefined,'  Эльмар  ',storage)).toBe(true);
    expect(readAthleteDisplayName(scope,storage)).toBe('Эльмар');
    for(const key of [other,otherProfile]) expect(readAthleteDisplayName(key,storage)).toBeUndefined();
    expect(writeAthleteDisplayName(scope,undefined,'Old tab',storage)).toBe(false);
    expect(writeAthleteDisplayName(scope,'Эльмар','Alex',storage)).toBe(true);
    expect(writeAthleteDisplayName(scope,'Alex','',storage)).toBe(true);
    expect(readAthleteDisplayName(scope,storage)).toBeUndefined();
  });

  it('rejects invalid or unavailable writes without a cosmetic success claim', () => {
    expect(athleteDisplayNameKey(undefined,42)).toBeUndefined();
    expect(athleteDisplayNameKey('stamina',0)).toBeUndefined();
    const key=athleteDisplayNameKey('stamina',42)!;
    const storage={getItem:() => 'bad\u202Evalue',setItem:() => {throw new Error('unavailable');},removeItem:() => {throw new Error('unavailable');}};
    expect(readAthleteDisplayName(key,storage)).toBeUndefined();
    expect(writeAthleteDisplayName(key,undefined,'a'.repeat(19),storage)).toBe(false);
    expect(writeAthleteDisplayName(key,undefined,'a\u202Eb',storage)).toBe(false);
    expect(writeAthleteDisplayName(key,undefined,'José',storage)).toBe(false);
  });
});
