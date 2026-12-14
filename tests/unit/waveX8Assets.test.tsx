import { existsSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { ARCHIVE_MODELS, ARCHIVE_SLOTS } from '../../src/experimental/bplus/archive';
import { DUET_STARTER_KIT } from '../../src/experimental/duetVisualExcellence/kitArt';
import { mapNativeArchiveToEquipmentLoadout } from '../../src/experimental/integratedMatch/contract';
import { KitIcon, kitSource, partnerPortrait } from '../../src/experimental/waveX2/PlaytestKit';

it('covers starters and all 84 models with 12 shared court images and two generic symbols', () => {
  const paths = new Set<string>();
  expect(ARCHIVE_MODELS).toHaveLength(84);
  for (const props of [...ARCHIVE_SLOTS.map(slot => ({ slot, id: undefined })), ...ARCHIVE_MODELS]) {
    const { slot, id } = props;
    const src = kitSource(props);
    const html = renderToStaticMarkup(<KitIcon {...props} />);
    if (slot === 'shorts' || slot === 'shoes') {
      expect(src).toBeUndefined();
      if (id === undefined) {
        // Empty slot shows the starter picture; owned models keep the generic symbol.
        expect(html).toContain('data-art="starter"');
        expect(html).toContain('src="' + DUET_STARTER_KIT[slot] + '"');
        expect(existsSync('public' + DUET_STARTER_KIT[slot])).toBe(true);
        continue;
      }
      expect(html).toContain('data-art="slot"');
      expect(html).not.toContain('<img');
      continue;
    }
    const look = mapNativeArchiveToEquipmentLoadout({ [slot]: id })[slot];
    expect(src).toMatch(new RegExp('/equipment/equip-' + look + '-' + slot + '.webp$'));
    expect(html).toContain('src="' + src + '"');
    expect(existsSync('public' + src)).toBe(true);
    paths.add(src!);
  }
  expect(paths.size).toBe(12);
  expect(ARCHIVE_SLOTS.map(slot => kitSource({ slot })?.split('/').pop())).toEqual([
    'equip-northglass-racket.webp', undefined, 'equip-starter-jersey.webp', undefined,
    'equip-cream-overgrip.webp', 'equip-navy-wristband.webp',
  ]);
  for (const grade of ['common', 'rare', 'epic'] as const) {
    expect(kitSource({ slot: 'racket', id: `2:racket:${grade}` })).toContain(
      grade === 'epic' ? 'equip-graphite_pro-' : 'equip-northglass-');
  }
});

it('only changes the canonical Mateo portrait in playtest', () => {
  expect(partnerPortrait('partner_mateo', true)).toContain('bust-mateo-192.webp');
  expect(partnerPortrait('partner_mateo', false)).toContain('portrait-mateo.webp');
  for (const id of ['partner_sofia', 'partner_lucas']) {
    expect(partnerPortrait(id, true)).toBe(partnerPortrait(id, false));
    expect(partnerPortrait(id, true)).not.toContain('mateo');
  }
});
