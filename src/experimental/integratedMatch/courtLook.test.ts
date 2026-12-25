import { describe, expect, it } from 'vitest';
import people from '../careerWorld/people.json';
import { resolveCastVisualProfile } from './castIdentity';
import { npcPopulation } from '../longTerm/npcWorld';
import world from '../careerWorld/worldPeople.json';
import { applyCourtLook, clothOrHair, withCourtLook, worldBank } from './courtLook';

describe('rivals on court wear the colours of their portrait', () => {
  it('changes only the colour, and only in Career World', () => {
    const profile = resolveCastVisualProfile('Valeria', 'far', 'mia');
    expect(withCourtLook(profile, profile.key, false)).toBe(profile);
    const look = withCourtLook(profile, profile.key, true);
    expect(look).toMatchObject({ baseBank: profile.baseBank, accentColor: profile.accentColor,
      look: { hair: people.valeria.hair, shirt: people.valeria.shirt } });
    expect(look.key).not.toBe(profile.key);
  });
  it('gives a partner the hair and skin of the portrait and leaves the team shirt and Mateo alone', () => {
    const [sofia, mateo] = ['Sofia', 'Mateo'].map(name => resolveCastVisualProfile(name, 'near'));
    expect(withCourtLook(sofia!, 'Sofia', true)).toMatchObject({ baseBank: 'mateo', look: { hair: expect.any(Array), skin: expect.any(Array) } });
    expect(withCourtLook(sofia!, 'Sofia', true).look!.shirt).toBeUndefined();
    expect(withCourtLook(mateo!, 'Mateo', true)).toBe(mateo);
    expect(withCourtLook(sofia!, 'Sofia', false)).toBe(sofia);
  });
  it('knows every named rival, also those without a court profile of their own', () => {
    for (const [name, p] of Object.entries(people)) for (const slot of ['mia', 'leo'])
      expect(withCourtLook(resolveCastVisualProfile(name, 'far', slot), name, true).look, name).toEqual({ hair: p.hair, skin: p.skin, shirt: p.shirt });
  });
  it('gives every world player the sex and colours of the portrait, and no pair the same body twice', () => {
    const everyone = npcPopulation('court-look').flatMap(pair => pair.name.split(' & ').map(name => name.toLowerCase()));
    // Mia and Leo are the painted sheets themselves.
    for (const name of everyone.filter(n => n !== 'mia' && n !== 'leo')) expect(worldBank(name, 'mia', true), name).toBeDefined();
    for (const [name, p] of Object.entries(world)) {
      const women = ['mia', 'nora'];
      expect([worldBank(name, 'mia', true), worldBank(name, 'leo', true)].every(bank => women.includes(bank!) === (p.sex === 'woman')), name).toBe(true);
    }
    expect(worldBank('Facu', 'mia', true)).not.toBe(worldBank('Sergio', 'leo', true));
    expect(worldBank('Lara', 'mia', true)).not.toBe(worldBank('Olga', 'leo', true));
    expect(worldBank('Facu', 'mia', false)).toBeUndefined();
  });
  it('agrees with the bodies that named rivals already have', () => {
    for (const name of Object.keys(people)) {
      const own = resolveCastVisualProfile(name, 'far', 'leo');
      if (own.key === name) expect(['mia', 'nora'].includes(own.baseBank), name).toBe(['mia', 'nora'].includes(worldBank(name, 'leo', true)!));
    }
  });
  it('tells hair and shirt from skin and outline', () => {
    expect(clothOrHair('mia', 168, 72, 24, 0.35)).toBe('shirt');
    expect(clothOrHair('mia', 96, 40, 30, 0.08)).toBe('hair');
    for (const bank of ['mia', 'leo', 'nora', 'sam'] as const) {
      expect(clothOrHair(bank, 216, 144, 120, 0.3), bank).toBeUndefined();
      expect(clothOrHair(bank, 24, 4, 24, 0.7), bank).toBeUndefined();
    }
  });
  it('leaves skin and see-through pixels byte for byte', () => {
    const data = new Uint8ClampedArray([216, 144, 120, 255, 168, 72, 24, 0, 168, 72, 24, 255, 168, 72, 24, 255]);
    applyCourtLook(data, 4, 'leo', { hair: [0, 0, 0], shirt: [10, 200, 10] });
    expect([...data.slice(0, 8)]).toEqual([216, 144, 120, 255, 168, 72, 24, 0]);
    expect(data[9]).toBeGreaterThan(data[8]!);
  });
});
