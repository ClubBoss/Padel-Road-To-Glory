import { describe, expect, it } from 'vitest';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { castNameplateAccent, resolveCastVisualProfile } from './castIdentity';

describe('castIdentity', () => {
  it('assigns every career partner a distinct identity and kit profile', () => {
    const mateo = resolveCastVisualProfile('Mateo Vega', 'near', 'mateo');
    const sofia = resolveCastVisualProfile('Sofia Navarro', 'near', 'mateo');
    const lucas = resolveCastVisualProfile('Lucas Lind', 'near', 'mateo');

    expect(mateo.baseBank).toBe('mateo');
    expect(mateo.kitTintRgb).toBeUndefined();
    expect(sofia.baseBank).toBe('mateo');
    expect(sofia.kitTintRgb).toBeDefined();
    expect(lucas.baseBank).toBe('mateo');
    expect(lucas.kitTintRgb).toBeDefined();
    expect(sofia.kitTintRgb).not.toEqual(lucas.kitTintRgb);
    expect(new Set([mateo.accentColor, sofia.accentColor, lucas.accentColor]).size).toBe(3);
  });

  it('gives every opponent pair across all four frontiers two distinct silhouettes (never twin Leo clones)', () => {
    const allPairs = FRONTIERS.flatMap((f) => [
      ...f.ordinaryRivals.map((r) => r.name),
      f.champion.name,
    ]);
    expect(allPairs.length).toBe(12);

    for (const pair of allPairs) {
      const [first, second] = pair.split(' & ');
      const a = resolveCastVisualProfile(first!, 'far', 'mia');
      const b = resolveCastVisualProfile(second!, 'far', 'leo');
      expect(a.baseBank, `${pair} should have two distinct silhouettes`).not.toBe(b.baseBank);
    }
  });

  it('supports Russian first names identically to English cast identities', () => {
    expect(resolveCastVisualProfile('София Наварро', 'near', 'mateo').key).toBe('sofia');
    expect(resolveCastVisualProfile('Лукас Линд', 'near', 'mateo').key).toBe('lucas');
    expect(resolveCastVisualProfile('Маркос', 'far', 'mia').key).toBe('marcos');
    expect(resolveCastVisualProfile('Елена', 'far', 'leo').key).toBe('elena');
  });

  it('keeps canonical hero gold accent and distinct team/cast nameplate accents', () => {
    expect(castNameplateAccent({ displayName: 'Alex', team: 'near', id: 'alex', isHero: true })).toContain('244, 200, 122');
    expect(castNameplateAccent({ displayName: 'Marcos', team: 'far', id: 'mia', isHero: false })).toBe(
      resolveCastVisualProfile('Marcos', 'far', 'mia').accentColor,
    );
  });
});
