import { describe, expect, it } from 'vitest';
import { BLEND_SEC, PoseBlend } from './poseBlend';
import type { ProcessedSprite } from './spriteAtlas';

const a = { height: 1 } as ProcessedSprite, b = { height: 2 } as ProcessedSprite;

describe('passing between painted poses', () => {
  it('starts at the last drawn hand and lets go within the blend', () => {
    const blend = new PoseBlend();
    expect(blend.begin('x', a, 0, 1)).toBeUndefined(); blend.end('x', 5, 6, .7);
    const first = blend.begin('x', b, 1 / 60, 1)!;
    expect(first).toMatchObject({ sprite: a, handX: 5, handY: 6, rotation: .7 });
    expect(first.weight).toBeLessThan(1);
    expect(blend.begin('x', b, 2 / 60, 1)!.weight).toBeLessThan(first.weight);
    expect(blend.begin('x', b, BLEND_SEC + .02, 1)).toBeUndefined();
  });
  it('holds nothing back at contact and after a pause', () => {
    const blend = new PoseBlend();
    blend.begin('x', a, 0, 1); blend.end('x', 5, 6, .7);
    expect(blend.begin('x', b, 1 / 60, 0)).toBeUndefined();
    expect(blend.begin('x', a, 3, 1)).toBeUndefined();
  });
});
