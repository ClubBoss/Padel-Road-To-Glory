import { describe, expect, it } from 'vitest';
import { computeCourtStageRect } from './courtProjection';
import { drawStrokeArc } from './strokeArc';

const stage = computeCourtStageRect(390, 700, 'Cplus');
/** The bright end of the arc. */
function tip(preparation: number, side: -1 | 1) {
  const dots: number[][] = [];
  const ctx = new Proxy({} as Record<string, unknown>, { get: (t, k) => k === 'arc' ? (x: number, y: number, r: number) => dots.push([x, y, r]) : t[k as string] ?? (() => undefined), set: (t, k, v) => { t[k as string] = v; return true; } });
  drawStrokeArc(ctx as unknown as CanvasRenderingContext2D, { x: 0, z: 5 }, { groundReach: 1.4, preparation, phase: 'preparing', intent: 'placed' }, side, stage, 'Cplus');
  return dots[0];
}

describe('stroke arc', () => {
  it('runs to the racket side as the stroke gets stronger', () => {
    const right = [.1, .5, 1].map(p => tip(p, 1)!), left = [.1, .5, 1].map(p => tip(p, -1)!);
    expect(right[0]![0]).toBeLessThan(right[1]![0]!); expect(right[1]![0]).toBeLessThan(right[2]![0]!);
    expect(left[0]![0]).toBeGreaterThan(left[1]![0]!); expect(left[1]![0]).toBeGreaterThan(left[2]![0]!);
    expect(right[2]![2]).toBeGreaterThan(right[0]![2]!);
  });
  it('shows only the reach before any preparation', () => expect(tip(0, 1)).toBeUndefined());
});
