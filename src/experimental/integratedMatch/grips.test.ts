import { describe, expect, it } from 'vitest';
import manifest from '../../assets/integrated-match/prebaked/manifest.json';
import { backswing, heldBank, HOLDS, RAISE_FROM, RAISE_HIGH } from './grips';
import type { ActionSequence, ProcessedSprite } from './spriteAtlas';

const sprite = (width: number, height: number) => ({ canvas: {}, width, height, anchorX: width / 2, anchorY: height, handX: 0, handY: 0, racketAngle: .5, racketBehind: false, heightScale: 1 }) as unknown as ProcessedSprite;
const bankOf = (f: ProcessedSprite) => ({ ready: { frames: [f], status: 'registered', contactProgress: .5, wristArcRad: 0 } as ActionSequence });

describe('the racket in the painted fist', () => {
  it('knows only frames that are really in the sheet of that player, one hold for one frame', () => {
    const { frames, layout } = manifest as unknown as { frames: Record<string, { width: number; height: number }>; layout: Record<string, unknown> };
    const alex = (layout.alexByJersey as Record<string, Record<string, unknown>>).starter!.navy;
    for (const [person, holds] of Object.entries(HOLDS)) {
      const bank = (person === 'alex' ? alex : layout[person]) as Record<string, { frames: string[] }>, ids = new Set(Object.values(bank).flatMap(s => s.frames));
      const sizes = [...ids].map(id => `${frames[id]!.width}x${frames[id]!.height}`);
      for (const [size, hold] of Object.entries(holds)) {
        expect(sizes.filter(s => s === size), `${person} ${size}`).toHaveLength(1);
        expect(Math.min(hold.x, hold.y)).toBeGreaterThan(0); expect(Math.max(hold.x, hold.y)).toBeLessThan(1);
      }
    }
  });

  it('moves the racket to the fist and leaves an unknown frame and an unknown player alone', () => {
    const known = sprite(259, 387), other = sprite(1, 2);
    const [f] = heldBank(bankOf(known), 'alex').ready.frames;
    expect(f!.handX).toBeCloseTo(.82 * 259); expect(f!.handY).toBeCloseTo(.557 * 387);
    expect(known.handX).toBe(0);
    expect(heldBank(bankOf(other), 'alex').ready.frames[0]).toBe(other);
    const bank = bankOf(known);
    expect(heldBank(bank, 'somebody')).toBe(bank);
  });

  it('raises the fist with the charge and tips the racket back without a jump', () => {
    const guard = sprite(10, 10), high = sprite(20, 20);
    let last = backswing(guard, high, RAISE_FROM).angle;
    for (let c = RAISE_FROM; c <= 1; c += .01) {
      const now = backswing(guard, high, c);
      expect(now.sprite).toBe(c < RAISE_HIGH ? guard : high);
      expect(now.angle).toBeLessThanOrEqual(last + 1e-9); expect(last - now.angle).toBeLessThan(.06);
      last = now.angle;
    }
    expect(backswing(guard, undefined, 1).sprite).toBe(guard);
  });
});
