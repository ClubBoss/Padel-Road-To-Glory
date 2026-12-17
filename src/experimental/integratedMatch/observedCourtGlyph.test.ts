import { describe, expect, it } from 'vitest';
import { observedCourtGlyph, contactBallGapRadius as gap } from './observedCourtGlyph';

describe('observed court mark silhouettes', () => {
  it('distinguishes floor, wall and racket even when colour is omitted', () => {
    const net = observedCourtGlyph('net', 8);
    expect(net).toHaveLength(2);
    expect(net.every(line => line.length === 3)).toBe(true);
    expect(net[0]!.at(-1)![0]).toBeLessThan(0);
    expect(net[1]![0]![0]).toBeGreaterThan(0);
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


it('can preserve open contact tips while reserving the actual ball outline at Mia render ticks 175, 177 and 180', () => {
  // Screen-space deltas derived from the actual 2f7bd3e event/ball states, at true scale;
  // these command/geometry tests are not a retroactive replay or a claim of pixel improvement.
  expect(gap(6.8, { dx: 0, dy: 0, rx: 7.75, ry: 5.25 })).toBe(8.8);
  expect(gap(6.8, { dx: -1.59, dy: -0.68, rx: 7.125, ry: 5.875 })).toBe(8.8);
  expect(gap(6.8, { dx: -3.99, dy: -1.43, rx: 6.5, ry: 6.5 })).toBe(8.8);
});

it('keeps the original contact mark when the ball is already elsewhere or would erase its shape', () => {
  expect(gap(6.8, { dx: -24, dy: 10, rx: 6.5, ry: 6.5 })).toBeUndefined();
  expect(gap(6.8, { dx: 0, dy: 0, rx: 12, ry: 12 })).toBeUndefined();
});
