import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ARCHIVE_MODELS } from '../bplus/archive';
import { catalogKitSource } from '../waveX2/PlaytestKit';
import { duetCatalogKit } from './kitArt';

describe('Duet collection art for owned shorts and shoes', () => {
  it('has one 256 px picture for every model that already has collection art', () => {
    const models = ARCHIVE_MODELS.filter(m => catalogKitSource(m, true));
    expect(models).toHaveLength(28);
    const paths = new Set(models.map(m => duetCatalogKit(m.id)));
    expect(paths.size).toBe(28);
    for (const path of paths) {
      expect(path.startsWith('/assets/duet-visual-excellence/kit/catalog/')).toBe(true);
      expect(existsSync('public' + path)).toBe(true);
      const head = readFileSync('public' + path).subarray(0, 30);
      expect(head.subarray(0, 4).toString()).toBe('RIFF');
      expect(head.subarray(12, 16).toString()).toBe('VP8L');
      // VP8L: 14-bit width-1 and height-1 after the 0x2f signature byte.
      const bits = head.readUInt32LE(21);
      expect([(bits & 0x3fff) + 1, ((bits >> 14) & 0x3fff) + 1]).toEqual([256, 256]);
    }
  });
});
