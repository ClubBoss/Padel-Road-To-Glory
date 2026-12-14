import { existsSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { resolveX3PairArt } from './waveX3Assets';

describe('Floors portrait coverage', () => {
  const pairs = FRONTIERS.flatMap(c => [...c.ordinaryRivals, c.champion].map(r => r.name));
  it('matches the full existing four-club career opponent roster, without a picture borrowed from another pair', () => {
    expect(pairs).toHaveLength(12);
    for (const pair of pairs) {
      const result = resolveX3PairArt(pair, true, true, true);
      expect(result.kind).toBe('busts');
      if (result.kind === 'busts') {
        expect(result.nameA + ' & ' + result.nameB).toBe(pair);
        expect(result.a).not.toEqual(result.b);
        for (const src of [result.a, result.b, result.thumbA, result.thumbB]) expect(existsSync('public' + src)).toBe(true);
      }
    }
  });
  it('keeps historical fallback, mentor identity and unknown pair handling', () => {
    expect(resolveX3PairArt('Lina & Hugo', true, true, false).kind).toBe('crest');
    expect(resolveX3PairArt('Lina & Hugo', true, false, true).kind).toBe('crest');
    expect(resolveX3PairArt('Lina & Hugo', false, true, true).kind).toBe('crest');
    expect(resolveX3PairArt('Marcos & Elena', true, true, true)).toMatchObject({b:'/assets/max-art/elena.webp'});
    expect(resolveX3PairArt('Other & Pair',true,true,true).kind).toBe('crest');
  });
});
