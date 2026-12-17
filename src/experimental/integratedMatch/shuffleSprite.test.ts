import { describe, expect, it, vi } from 'vitest';
import type { ProcessedSprite } from './spriteAtlas';
import { shuffleSprite } from './shuffleSprite';

describe('ready shuffle sprite', () => {
  it('uses the actual prebaked bitmap dimensions and converts the logical anchors', () => {
    const drawImage = vi.fn();
    const clearRect = vi.fn();
    const output = { width: 0, height: 0, getContext: () => ({ drawImage, clearRect }) };
    vi.stubGlobal('document', { createElement: () => output });
    try {
      const bitmap = { width: 112, height: 180 };
      const sprite = { canvas: bitmap, width: 224, height: 360, anchorX: 104, anchorY: 358 } as ProcessedSprite;
      const cache = new WeakMap();
      expect(shuffleSprite(cache, sprite, -2)).toBe(output);
      expect(output).toMatchObject({ width: 112, height: 180 });
      expect(drawImage).toHaveBeenNthCalledWith(1, bitmap, 0, 0);
      expect(clearRect).toHaveBeenCalledWith(0, 136, 52, 44);
      expect(drawImage).toHaveBeenNthCalledWith(2, bitmap, 0, 136, 52, 44, 0, 136, 52, 35);
      expect(shuffleSprite(cache, sprite, -2)).toBe(output);
      expect(drawImage).toHaveBeenCalledTimes(2);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
