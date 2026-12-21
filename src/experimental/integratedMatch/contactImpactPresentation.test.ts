import { describe, expect, it, vi } from 'vitest';
import { PadelMatchRenderer, type MatchRenderFrame, type RendererOptions } from './PadelMatchRenderer';

const impact = { x: 0, y: 1, z: 2, progress: 0.22, strength: 0.85, color: '#42aafb' };

function paint(impactBurst: MatchRenderFrame['impactBurst'], options: Partial<RendererOptions> = {}) {
  const strokes: Array<string | CanvasGradient | CanvasPattern> = [];
  const context = {
    save: vi.fn(), restore: vi.fn(), beginPath: vi.fn(), arc: vi.fn(), fill: vi.fn(),
    moveTo: vi.fn(), lineTo: vi.fn(), strokeStyle: '',
    stroke() { strokes.push(this.strokeStyle); },
  };
  const frame = { impactBurst, visualMode: 'premium-v1' } as MatchRenderFrame;
  new PadelMatchRenderer()['renderImpactBurst'](context as unknown as CanvasRenderingContext2D, frame,
    { x: 0, y: 0, width: 320, height: 360 }, 'Cplus',
    { reducedMotion: false, showContactOverlay: false, elapsedSec: 0, ...options });
  return strokes;
}

describe('strong recorded contact paint', () => {
  it('adds one inner accent to a current strong contact but not to a light or expired burst', () => {
    expect(paint(impact)).toEqual([impact.color, '#ffe599', ...Array(4).fill(impact.color)]);
    expect(paint({ ...impact, strength: 0.51 })).toEqual([impact.color]);
    expect(paint({ ...impact, progress: 0.7 })).toEqual([impact.color]);
  });

  it('does not add a ring without contact or over accessibility treatments', () => {
    expect(paint(undefined)).toEqual([]);
    expect(paint(impact, { reducedMotion: true })).toEqual([]);
    expect(paint(impact, { highContrastCourt: true })).toEqual(Array(5).fill(impact.color));
  });
});
