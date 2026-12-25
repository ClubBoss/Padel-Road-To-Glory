import { describe, expect, it } from 'vitest';
import { computeCourtStageRect } from './courtProjection';
import { drawStrokeArc } from './strokeArc';

const stage = computeCourtStageRect(390, 700, 'Cplus');
/** The highest point of every line drawn, in drawing order: shadow, reach, then the charge. */
function tops(preparation: number): number[] {
  const lines: number[] = []; let top = Infinity;
  const at = (_x: number, y: number) => { top = Math.min(top, y); };
  const own: Record<string, unknown> = { beginPath: () => { top = Infinity; }, moveTo: at, lineTo: at, stroke: () => lines.push(top) };
  const ctx = new Proxy(own, { get: (t, k) => t[k as string] ?? (() => undefined), set: (t, k, v) => { t[k as string] = v; return true; } });
  drawStrokeArc(ctx as unknown as CanvasRenderingContext2D, { x: 0, z: 5 }, { groundReach: 1, preparation, phase: 'preparing', intent: 'placed' }, stage, 'Cplus');
  return lines;
}

describe('stroke arc', () => {
  it('grows from the player and meets the reach at a full charge', () => {
    const [low, half, full] = [.2, .5, 1].map(tops) as [number[], number[], number[]];
    expect(low[2]).toBeGreaterThan(half[2]!); expect(half[2]).toBeGreaterThan(full[2]!);
    expect(half[2]).toBeGreaterThan(half[1]!); expect(full[2]).toBeCloseTo(full[1]!);
  });
  it('shows only the reach before any charge', () => expect(tops(0)).toHaveLength(2));
});
