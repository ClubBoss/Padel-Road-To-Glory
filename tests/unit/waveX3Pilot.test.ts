import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { FRONTIERS } from '../../src/experimental/w181/idleBattlerEngine';
import { DELTA_ARENA_RIVALS } from '../../src/experimental/w19/deltaEngine';
import { resolvePairArt } from '../../src/experimental/waveX2/waveX2Assets';
import { resolveHomeLayerUrls, resolveShowcaseLayerUrls } from '../../src/experimental/waveX3/WaveX3AthleteHero';
import {
  ALEX_X3_BUST,
  ALEX_X3_BUST_THUMB,
  resolveX3EquipmentSlotArt,
  resolveX3PairArt,
} from '../../src/experimental/waveX3/waveX3Assets';

const PUBLIC_ROOT = resolve(process.cwd(), 'public');
const ALL_PAIRS = [
  ...FRONTIERS.flatMap(f => [...f.ordinaryRivals.map(r => r.name), f.champion.name]),
  ...Object.values(DELTA_ARENA_RIVALS).map(r => r.name),
];

const toDisk = (webPath: string) => resolve(PUBLIC_ROOT, webPath.replace(/^\//, ''));
const sha256 = (filePath: string) => createHash('sha256').update(readFileSync(filePath)).digest('hex');

describe('Wave X.3 bounded pilot presentation & provenance contracts', () => {
  it('binds only the authored Nora/Sam rival under the completion portrait opt-in', () => {
    expect(resolveX3PairArt('Nora & Sam').kind).toBe('crest');
    const duo = resolveX3PairArt('Nora & Sam', true);
    expect(duo.kind).toBe('busts');
    if (duo.kind === 'busts') {
      expect([duo.nameA, duo.nameB]).toEqual(['Nora', 'Sam']);
      expect(duo.a).not.toBe(duo.b);
      expect(existsSync(toDisk(duo.a)) && existsSync(toDisk(duo.b))).toBe(true);
    }
    expect(resolveX3PairArt('Unknown Pair', true).kind).toBe('crest');
  });

  it('resolves Mia & Leo to two distinct canonical busts and preserves neutral crest fallbacks for all deferred pairs', () => {
    const seenBustFiles = new Set<string>();
    for (const pairName of ALL_PAIRS) {
      const art = resolveX3PairArt(pairName);
      if (pairName === 'Mia & Leo') {
        expect(art.kind).toBe('busts');
        if (art.kind === 'busts') {
          expect(art.a).not.toBe(art.b);
          expect(existsSync(toDisk(art.a))).toBe(true);
          expect(existsSync(toDisk(art.b))).toBe(true);
          expect(existsSync(toDisk(art.thumbA))).toBe(true);
          expect(existsSync(toDisk(art.thumbB))).toBe(true);
          seenBustFiles.add(art.a);
          seenBustFiles.add(art.b);
        }
      } else {
        expect(art.kind).toBe('crest');
      }
    }
    expect(seenBustFiles.size).toBe(2);
    expect(existsSync(toDisk(ALEX_X3_BUST))).toBe(true);
    expect(existsSync(toDisk(ALEX_X3_BUST_THUMB))).toBe(true);
  });

  it('leaves PR100 Wave X.2 pair portrait bindings completely immutable', () => {
    expect(resolvePairArt('Mia & Leo')).toEqual({
      kind: 'portrait',
      src: '/assets/wave-x/portrait-rivals-regulars.webp',
    });
    expect(resolvePairArt('Nora & Sam')).toEqual({
      kind: 'portrait',
      src: '/assets/wave-x/portrait-rivals-contenders.webp',
    });
    expect(resolvePairArt('Camila & Diego')).toMatchObject({ kind: 'crest', initials: 'CD' });
  });

  it('maps starter and genuinely earned equipment to modular Showcase and Home layers with front-hand occlusion', () => {
    const starterShowcase = resolveShowcaseLayerUrls({});
    expect(starterShowcase).toMatchObject({
      racket: 'northglass',
      jersey: 'starter',
      overgrip: 'cream',
      wristband: 'navy',
    });
    expect(starterShowcase.urls).toEqual([
      '/assets/wave-x3/alex/alex-showcase-base.webp',
      '/assets/wave-x3/alex/alex-showcase-hand-front.webp',
    ]);

    const earnedShowcase = resolveShowcaseLayerUrls({
      racket: '1:racket:common',
      jersey: '1:jersey:common',
      overgrip: '1:overgrip:common',
      wristband: '1:wristband:common',
    });
    expect(earnedShowcase).toMatchObject({
      racket: 'backyard',
      jersey: 'backyard',
      overgrip: 'coral',
      wristband: 'amber',
    });
    expect(earnedShowcase.urls.at(-1)).toBe('/assets/wave-x3/alex/alex-showcase-hand-front.webp');
    for (const url of earnedShowcase.urls) {
      expect(existsSync(toDisk(url))).toBe(true);
    }

    const earnedHome = resolveHomeLayerUrls({
      jersey: '1:jersey:common',
      wristband: '1:wristband:common',
    });
    expect(earnedHome.urls).toEqual([
      '/assets/wave-x3/alex/alex-home-base.webp',
      '/assets/wave-x3/alex/alex-home-jersey-backyard.webp',
      '/assets/wave-x3/alex/alex-home-wrist-amber.webp',
    ]);
    for (const url of earnedHome.urls) {
      expect(existsSync(toDisk(url))).toBe(true);
    }
  });

  it('closes the hand cutout exactly once across all 81 looks, including wrist-only gear', () => {
    for (const jersey of [undefined, '1:jersey:common', '2:jersey:common'] as const)
      for (const wristband of [undefined, '1:wristband:common', '2:wristband:common'] as const)
        for (const racket of [undefined, '1:racket:common', '3:racket:common'] as const)
          for (const overgrip of [undefined, '1:overgrip:common', '2:overgrip:common'] as const) {
            const kit = { jersey, wristband, racket, overgrip };
            const { urls } = resolveShowcaseLayerUrls(kit);
            expect(urls.at(-1)).toMatch(/hand-front\.webp$/);
            expect(new Set(urls).size).toBe(urls.length);
            expect(resolveHomeLayerUrls(kit).urls).toEqual(resolveHomeLayerUrls({ jersey, wristband }).urls);
          }
  });

  it('resolves the 3 representative pilot pixel-art equipment icons and preserves honest fallbacks', () => {
    const starterRacket = resolveX3EquipmentSlotArt('racket', undefined);
    expect(starterRacket).toEqual({
      src: '/assets/wave-x3/equipment/equip-northglass-racket.webp',
      pilotPixelArt: true,
    });

    const earnedBackyardRacket = resolveX3EquipmentSlotArt('racket', '1:racket:common');
    expect(earnedBackyardRacket).toEqual({
      src: '/assets/wave-x3/equipment/equip-backyard-racket.webp',
      pilotPixelArt: true,
    });

    const earnedBackyardJersey = resolveX3EquipmentSlotArt('jersey', '1:jersey:common');
    expect(earnedBackyardJersey).toEqual({
      src: '/assets/wave-x3/equipment/equip-backyard-jersey.webp',
      pilotPixelArt: true,
    });

    const statsShorts = resolveX3EquipmentSlotArt('shorts', '2:shorts:common');
    expect(statsShorts.pilotPixelArt).toBe(false);
  });

  it('verifies every Wave X.3 manifest entry hash, byte size, and budget compliance on disk', () => {
    for (const folder of ['busts', 'alex', 'equipment'] as const) {
      const manifestPath = resolve(PUBLIC_ROOT, 'assets/wave-x3', folder, 'manifest.json');
      expect(existsSync(manifestPath)).toBe(true);
      const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as {
        assets: Array<{
          file: string;
          bytes: number;
          sha256: string;
          thumbnail?: { file: string; bytes: number; sha256: string };
        }>;
      };
      expect(manifest.assets.length).toBeGreaterThan(0);

      let folderBytes = 0;
      for (const entry of manifest.assets) {
        const filePath = resolve(PUBLIC_ROOT, 'assets/wave-x3', folder, entry.file);
        expect(existsSync(filePath)).toBe(true);
        const actualBytes = readFileSync(filePath).byteLength;
        expect(actualBytes).toBe(entry.bytes);
        expect(sha256(filePath)).toBe(entry.sha256);
        folderBytes += actualBytes;

        if (folder === 'busts') {
          expect(actualBytes).toBeLessThanOrEqual(40 * 1024);
          expect(entry.thumbnail).toBeDefined();
          const thumbPath = resolve(PUBLIC_ROOT, 'assets/wave-x3', folder, entry.thumbnail!.file);
          expect(existsSync(thumbPath)).toBe(true);
          expect(readFileSync(thumbPath).byteLength).toBe(entry.thumbnail!.bytes);
          expect(entry.thumbnail!.bytes).toBeLessThanOrEqual(10 * 1024);
          expect(sha256(thumbPath)).toBe(entry.thumbnail!.sha256);
        }
        if (folder === 'equipment') {
          expect(actualBytes).toBeLessThanOrEqual(12 * 1024);
        }
      }
      if (folder === 'alex' || folder === 'equipment') {
        expect(folderBytes).toBeLessThanOrEqual(250 * 1024);
      }
    }
  });
});
