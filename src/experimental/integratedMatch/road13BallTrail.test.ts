import { describe, expect, it, vi } from 'vitest';
import { PadelMatchRenderer, type MatchRenderFrame } from './PadelMatchRenderer';

const start = { x: 20, y: 35, scale: 1, depthT: 0.7 };
const end = { x: 29, y: 29, scale: 1, depthT: 0.65 };

describe('Road 13 observed post-flight ball trail', () => {
  it('draws contrast under-stroke, luminous outer aura, and crisp trailColor core on observed premium trails', () => {
    const strokes: Array<{ color: string; alpha: number; width: number }> = [];
    const ctx = {
      save: vi.fn(),
      restore: vi.fn(),
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      setLineDash: vi.fn(),
      lineCap: '',
      lineDashOffset: 0,
      strokeStyle: '',
      globalAlpha: 1,
      lineWidth: 1,
      stroke() {
        strokes.push({
          color: this.strokeStyle,
          alpha: this.globalAlpha,
          width: this.lineWidth,
        });
      },
    };
    const frame = {
      visualMode: 'premium-v1',
      ballDepth: true,
      ball: { trailColor: '#fff3a6' },
    } as MatchRenderFrame;
    new PadelMatchRenderer()['renderTrailStroke'](
      ctx as unknown as CanvasRenderingContext2D,
      frame,
      start,
      end,
      0.8,
      1,
      0,
    );
    expect(ctx.setLineDash).not.toHaveBeenCalled();
    expect(strokes).toHaveLength(3);
    expect(strokes[0]!.color).toBe('#07111a');
    expect(strokes[1]!.color).toBe('#fff3a6');
    expect(strokes[1]!.width).toBeGreaterThan(strokes[2]!.width);
    expect(strokes[2]!.color).toBe('#fff3a6');
    expect(strokes[2]!.alpha).toBeGreaterThan(0.5);
  });

  it('keeps reducedMotion trail segments short while allowing richer observed trails in full motion', () => {
    const renderer = new PadelMatchRenderer();
    const trail = Array.from({ length: 20 }, (_, i) => ({ mode: 'world-3d' as const, x: i, y: 1, z: 0 }));
    const frame = {
      visualMode: 'premium-v1',
      readingDepth: true,
      ball: { trail, trailColor: '#fff3a6' },
    } as unknown as MatchRenderFrame;
    expect(renderer['trailSegmentCount'](frame, { reducedMotion: true, highContrastCourt: false, showContactOverlay: false, elapsedSec: 0 })).toBe(3);
    expect(renderer['trailSegmentCount'](frame, { reducedMotion: false, highContrastCourt: false, showContactOverlay: false, elapsedSec: 0 })).toBe(14);
  });
});
