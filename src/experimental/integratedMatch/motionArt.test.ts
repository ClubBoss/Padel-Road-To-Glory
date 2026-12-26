import { existsSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SOFIA, sofiaBank, VICTORY } from './motionArt';
import { meetingPoses, racketSide } from './strokePoses';

beforeEach(() => vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => ({ drawImage() {}, translate() {}, scale() {} }) }) }));
afterEach(() => vi.unstubAllGlobals());

describe('court frames painted for Career World', () => {
  it('has a picture for every strip, and a fist inside every figure', () => {
    for (const name of ['sofia-rear', ...Object.keys(VICTORY).map(body => `${body}-victory`)]) expect(existsSync(`public/assets/career-art/motion/${name}.webp`), name).toBe(true);
    for (const { box: [l, t, r, b], foot, fist: [x, y] } of [...SOFIA, ...Object.values(VICTORY).flat()]) {
      expect(x > l && x < r && y > t && y < b && foot > l && foot < r).toBe(true);
      expect(r <= 160 && b <= 200).toBe(true);
    }
  });

  it('keeps Sofia one size in every pose, and lets her meet a ball on both sides', () => {
    const bank = sofiaBank({} as CanvasImageSource);
    const sizes = Object.values(bank).flatMap(s => s.frames).map(f => f.heightScale / f.height);
    for (const size of sizes) expect(size).toBeCloseTo(sizes[0]!);
    expect(new Set(meetingPoses(bank, 'forehand', false).map(p => racketSide(p.sprite)))).toEqual(new Set([1, -1]));
    expect(racketSide(bank.backhand.frames[2]!)).toBe(-1);
  });
});
