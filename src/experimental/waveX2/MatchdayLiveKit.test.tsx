import { existsSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { MatchdayLiveKit } from './MatchdayLiveKit';
import type { ArchiveLoadout } from '../bplus/archive';
import { duetCatalogKit } from '../duetVisualExcellence/kitArt';

const t = (en: string) => en;

it('shows only the actually worn items, with approved imagery and the correct court visual limits', () => {
  const equipped: ArchiveLoadout = {
    racket: '1:racket:common', overgrip: '1:overgrip:rare', jersey: '1:jersey:common', shorts: '2:shorts:rare',
  }; // Component example, not a substitute for the genuine settled save.
  const html = renderToStaticMarkup(<MatchdayLiveKit equipped={equipped} angle={false} catalogArt ru={false} t={t} />);
  const exact = [
    '/assets/wave-x3/equipment/equip-backyard-racket.webp',
    '/assets/wave-x8/equipment/equip-coral-overgrip.webp',
    '/assets/wave-x3/equipment/equip-backyard-jersey.webp',
    duetCatalogKit('2:shorts:rare'),
  ];
  expect(html).toContain('data-testid="wx-live-worn-items"');
  for (const asset of exact) {
    expect(html).toContain(asset);
    expect(existsSync('public' + asset)).toBe(true);
  }
  expect(html).toContain('data-render-mode="authored_geometry"');
  expect(html).toContain('data-render-mode="palette_layer"');
  expect(html).toContain('data-render-mode="unsupported"');
  expect(html).toContain('Stats only on court');
  expect(html).not.toContain('data-slot="shoes"');
  expect(html).not.toContain('data-slot="wristband"');
});

it('keeps an empty kit omitted and rejects a model in the wrong equipment slot', () => {
  const markup = (equipped: ArchiveLoadout) =>
    renderToStaticMarkup(<MatchdayLiveKit equipped={equipped} angle={false} ru t={(en, ru) => ru ?? en} />);
  expect(markup({})).toBe('');
  expect(markup({racket: '2:shorts:rare'})).toBe('');
  const html = markup({racket: '4:racket:legendary'});
  expect(html).toContain('Общая модель на корте');
  expect(html).not.toContain('Форма на корте');
});
