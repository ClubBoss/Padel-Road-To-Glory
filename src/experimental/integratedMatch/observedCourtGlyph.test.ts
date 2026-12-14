import { describe, expect, it } from 'vitest';
import { observedCourtGlyph } from './observedCourtGlyph';

describe('observed court mark silhouettes', () => {
  it('distinguishes floor, wall and racket even when colour is omitted', () => {
    const floor = observedCourtGlyph('bounce', 8), wall = observedCourtGlyph('glass', 8), racket = observedCourtGlyph('contact', 8);
    expect(floor).toEqual([[[-8, -2], [-4.96, 2], [4.96, 2], [8, -2]]]);
    expect(wall).toHaveLength(3);
    expect(wall.every(([a, b]) => a![1] === b![1])).toBe(true);
    expect(racket).toHaveLength(4);
    expect(racket.every(([a, b]) => a![1] !== b![1])).toBe(true);
    for (const shape of [floor, wall, racket]) for (const line of shape) {
      expect(line.at(0)).not.toEqual(line.at(-1));
    }
  });
});
