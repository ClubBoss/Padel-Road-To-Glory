import { describe, expect, it } from 'vitest';
import { runMotionProbe } from './motionProbe';

// Wave I P0 gate: Auto points rendered through the real renderer on the
// metadata-only sprite pack. Baseline d2aff92: foot jump max 13.1 px/tick
// (15 ticks over 8 px), 152 near-contact frames with the ball drawn on the
// wrong side of the body.
describe('match motion continuity', () => {
  it('keeps feet continuous, contact intact and the ball layered correctly', () => {
    const s = runMotionProbe({ attempts: 3 });
    expect(s.strokes).toBeGreaterThan(50);
    expect(s.footJumpPx.over8).toBe(0);
    expect(s.footJumpPx.max).toBeLessThan(8);
    expect(s.contactResidualPx.median).toBeLessThanOrEqual(7);
    // Low balls on the near (player) side use the athlete's own low pose:
    // baseline medians forehand 19.1 px, lob 14.5 px.
    expect(s.contactByGroup['lob:near']!.median).toBeLessThanOrEqual(8);
    const misordered = s.occlusion.ballBehindButDrawnFront + s.occlusion.ballFrontButDrawnBehind;
    expect(misordered).toBeLessThanOrEqual(Math.ceil(s.occlusion.nearContactFrames * 0.03));
  }, 60_000);

  it('keeps kernel strikes registered in premium mode', () => {
    const premium = runMotionProbe({ attempts: 3, visualMode: 'premium-v1' });
    expect(premium.strokes).toBeGreaterThan(50);
    expect(premium.contactResidualPx.median).toBeLessThanOrEqual(7);
    expect(premium.contactByGroup['lob:near']!.median).toBeLessThanOrEqual(8);
  }, 60_000);
});
