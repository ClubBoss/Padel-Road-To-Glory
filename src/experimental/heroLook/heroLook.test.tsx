import { existsSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ALEX_X3_BUST } from '../waveX3/waveX3Assets';
import { courtHeroParts } from './courtHero';
import { HAIR, HERO_HAIR, HERO_SKIN, heroLookKey, isPainted, PAINTED, paintLook, parseHeroLook, readHeroLook, SKIN, writeHeroLook } from './heroLook';
import { HeroIntro, LookSwatches } from './HeroLookPicker';

const row = (...pixels: number[][]) => new Uint8ClampedArray(pixels.flatMap(p => [...p, 255]));

describe('The look of the hero', () => {
  it('belongs to one career and reads back only what it knows', () => {
    const kept = new Map<string, string>(), store = { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => { kept.set(k, v); } };
    const one = heroLookKey('db', 10)!, two = heroLookKey('db', 11)!;
    expect(readHeroLook(one, store)).toBeUndefined();
    expect(writeHeroLook(one, { skin: 'deep', hair: 'silver' }, store)).toBe(true);
    expect(readHeroLook(one, store)).toEqual({ skin: 'deep', hair: 'silver' });
    expect(readHeroLook(two, store)).toBeUndefined();
    for (const bad of ['deep', 'deep-green', 'toString-black', 'deep-black-x', '']) expect(parseHeroLook(bad)).toBeUndefined();
    expect(heroLookKey(undefined, 10)).toBeUndefined();
    expect(heroLookKey('db', 0)).toBeUndefined();
  });

  it('keeps every byte of the painted hero until another colour is picked', () => {
    const data = row([120, 60, 40], [230, 150, 100], [20, 120, 110]), before = [...data];
    paintLook(data, new Uint8Array([HAIR, SKIN, 0]), PAINTED);
    expect([...data]).toEqual(before);
    expect(isPainted(undefined)).toBe(true);
  });

  it('paints hair and skin only, and a darker pixel stays darker', () => {
    const data = row([60, 30, 20], [120, 60, 40], [180, 90, 60], [230, 150, 100], [20, 120, 110]);
    paintLook(data, new Uint8Array([HAIR, HAIR, HAIR, SKIN, 0]), { skin: 'deep', hair: 'blond' });
    expect([...data.slice(4, 7)].map((v, i) => Math.abs(v - HERO_HAIR.blond[i]!) <= 2)).toEqual([true, true, true]);
    expect([...data.slice(12, 15)].map((v, i) => Math.abs(v - HERO_SKIN.deep[i]!) <= 2)).toEqual([true, true, true]);
    expect(data[0]).toBeLessThan(data[4]!);
    expect(data[8]).toBeGreaterThan(data[4]!);
    expect([...data.slice(16, 19)]).toEqual([20, 120, 110]);
  });

  it('finds hair on the head and never in a jersey of nearly the same colour', () => {
    const w = 6, h = 20, hair = [110, 56, 34], jersey = [150, 72, 28], skin = [226, 146, 98], none = [0, 0, 0];
    const data = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const c = y < 4 ? hair : y === 4 ? none : y < 11 ? jersey : y < 13 ? none : skin;
      data.set([...c, 255], (y * w + x) * 4);
    }
    const parts = courtHeroParts(data, w, h), at = (y: number) => [...parts.slice(y * w, y * w + w)];
    expect(at(1)).toEqual(Array(w).fill(HAIR));
    expect(at(7)).toEqual(Array(w).fill(0));
    expect(at(15)).toEqual(Array(w).fill(SKIN));
  });
});

describe('Choosing the look', () => {
  it('offers every colour with a name for a screen reader and marks the picked one', () => {
    const html = renderToStaticMarkup(<LookSwatches look={{ skin: 'tan', hair: 'teal' }} onPick={() => {}} />);
    expect(html.match(/role="radio"/g)).toHaveLength(Object.keys(HERO_SKIN).length + Object.keys(HERO_HAIR).length);
    expect(html.match(/aria-checked="true" aria-label="(\w+)"/g)).toEqual(['aria-checked="true" aria-label="tan"', 'aria-checked="true" aria-label="teal"']);
  });
  it('opens a career with the painted hero, the name and one button', () => {
    const html = renderToStaticMarkup(<HeroIntro name="Alex" place={{}} onDone={() => {}} />);
    expect(html).not.toContain('hero-edit-cancel');
    expect(renderToStaticMarkup(<HeroIntro name="Robin" look={{ skin: 'tan', hair: 'teal' }} place={{}} onDone={() => {}} />)).toContain('aria-label="Cancel changes"');
    expect(html).toContain('value="Alex"');
    expect(html).toContain(`src="${ALEX_X3_BUST}"`);
    expect(html.match(/type="submit"/g)).toHaveLength(1);
  });
  it('has a mask for every picture of the hero that it repaints', () => {
    for (const name of ['face', 'home', 'showcase', 'showcase-hand']) expect(existsSync(`public/assets/career-art/look/alex-${name}.webp`)).toBe(true);
  });
});
