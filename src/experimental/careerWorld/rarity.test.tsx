import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ARCHIVE_GRADES } from '../bplus/archive';
import { CollectionItemArt } from '../waveX2/CollectionItemIdentity';

const css = readFileSync('src/experimental/careerWorld/rarity.css', 'utf8');

describe('rarity at a glance', () => {
  it('marks every item picture with its rarity', () => {
    for (const grade of ARCHIVE_GRADES) expect(renderToStaticMarkup(<CollectionItemArt id={`4:shoes:${grade}`} />)).toContain(`data-grade="${grade}"`);
  });
  it('has one plate per rarity and stops the light band for reduced motion', () => {
    const plates = ARCHIVE_GRADES.map(g => new RegExp(`data-grade='${g}'\\], \\.x2-r-${g}\\) \\{ --plate-hi: (#\\w+)`).exec(css)?.[1]);
    expect(new Set(plates).size).toBe(4); expect(plates).not.toContain(undefined);
    expect(css.indexOf('animation: cw-gold')).toBeGreaterThan(css.indexOf('prefers-reduced-motion: no-preference'));
  });
});
