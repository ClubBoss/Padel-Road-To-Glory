import { describe, expect, it } from 'vitest';
import type { ActionSequence, PadelSpritePack, ProcessedSprite } from '../integratedMatch/spriteAtlas';
import { LocomotionTracker, resolveAll } from './locomotion';
import { practiceFrame, type ContactEvent } from './practiceFrame';
import { PracticePoint, RACKET_COORDINATION_V1 } from './simulation';

function stubPack(): PadelSpritePack {
  const sprite: ProcessedSprite = {
    canvas: {} as HTMLCanvasElement,
    width: 64,
    height: 96,
    anchorX: 32,
    anchorY: 90,
    handX: 44,
    handY: 50,
    racketAngle: 0,
    racketOrientation: 'upright',
    sweetSpotOffsetX: 0,
    sweetSpotOffsetY: -20,
    heightScale: 1,
    racketBehind: false,
    drawGripOverlay: false,
  };
  const seq: ActionSequence = { frames: [sprite, sprite, sprite], contactProgress: 0.46, wristArcRad: 0.4, status: 'registered' };
  const bank = new Proxy({} as Record<string, ActionSequence>, { get: () => seq });
  const wbMap = new Proxy({} as Record<string, unknown>, { get: () => bank });
  const alexByJersey = new Proxy({} as Record<string, unknown>, { get: () => wbMap });
  return {
    ready: true,
    courtImage: {} as HTMLImageElement,
    alexByJersey,
    mateo: bank,
    mia: bank,
    leo: bank,
    rackets: new Proxy({} as Record<string, unknown>, {
      get: () => ({ upright: sprite, angled: sprite }),
    }),
  } as unknown as PadelSpritePack;
}

describe('Wave VIII Phase A: locomotion facing stability and lean bounds', () => {
  it('aligns facing immediately when entering a sprint from planted stance instead of moonwalking', () => {
    const tracker = new LocomotionTracker(true);
    const actor = { id: 'alex', vx: 0.2, vz: 0, stroke: null } as never;
    // Planted stance initialized facing right
    expect(tracker.resolve(actor, 1).action).toBe('ready');
    // Sprint left from planted stance should immediately enter run_left (not run_right for 30 ticks)
    (actor as { vx: number }).vx = -4.2;
    const entered = tracker.resolve(actor, 35);
    expect(entered.action).toBe('run_left');
    expect(entered.moving).toBe(true);
    expect(Math.abs(entered.leanRad)).toBeLessThanOrEqual(0.045);
  });

  it('applies planted/moving hysteresis to prevent low-speed preparation flicker', () => {
    const tracker = new LocomotionTracker(true);
    const actor = { id: 'alex', vx: 0, vz: 0, stroke: null } as never;
    expect(tracker.resolve(actor, 1).moving).toBe(false);
    // Below enter threshold (0.55) stays planted
    (actor as { vx: number }).vx = 0.45;
    expect(tracker.resolve(actor, 2).moving).toBe(false);
    // Above enter threshold transitions to moving
    (actor as { vx: number }).vx = 0.7;
    expect(tracker.resolve(actor, 3).moving).toBe(true);
    // Above exit threshold (0.25) stays moving
    (actor as { vx: number }).vx = 0.35;
    expect(tracker.resolve(actor, 4).moving).toBe(true);
    // Below exit threshold returns to planted
    (actor as { vx: number }).vx = 0.15;
    expect(tracker.resolve(actor, 5).moving).toBe(false);
  });
  it('keeps the pre-Wave VIII facing, lean and planted threshold without premium', () => {
    const tracker = new LocomotionTracker();
    const actor = { id: 'alex', vx: 0, vz: 0, stroke: null } as never;
    tracker.resolve(actor, 1);
    (actor as { vx: number }).vx = 0.45;
    expect(tracker.resolve(actor, 2)).toMatchObject({ action: 'ready', moving: true, leanRad: 0.45 * 0.012 * 0.12 });
    (actor as { vx: number }).vx = -4.2;
    expect(tracker.resolve(actor, 35)).toMatchObject({ action: 'run_right', leanRad: -4.2 * 0.012 });
    expect(tracker.resolve(actor, 65).action).toBe('run_left');
  });

});

describe('Wave VIII Phase B: intuitive aiming preview', () => {
  it('produces read-only deterministic aimPreview under premium-v1 with distinct lob vs pressure apex', () => {
    const pack = stubPack();
    const runAim = (aimY: number) => {
      const p = new PracticePoint('reach', 7, undefined, undefined, 'near', undefined, RACKET_COORDINATION_V1);
      const tracker = new LocomotionTracker();
      while (p.ready) p.step(null);
      for (let i = 0; i < 8; i += 1) p.step(null);
      p.step(null, { x: 0.4, y: aimY }, { held: true });
      const liveBeforeRendering = structuredClone({ ball: p.ball, athletes: p.athletes, replay: p.replayData() });
      const contacts = p.events.filter((ev): ev is ContactEvent => ev.kind === 'surface' && p.tick - ev.tick < 24);
      const premiumFrame = practiceFrame(p, 0, pack, contacts, 'en', resolveAll(tracker, p), tracker.ballTrail(p, 11), 'landing', undefined, 'premium-v1');
      const baselineFrame = practiceFrame(p, 0, pack, contacts, 'en', resolveAll(tracker, p), tracker.ballTrail(p, 9), 'landing');
      expect(baselineFrame.aimPreview).toBeUndefined();
      expect({ ball: p.ball, athletes: p.athletes, replay: p.replayData() }).toEqual(liveBeforeRendering);
      return premiumFrame.aimPreview;
    };

    const pressure = runAim(-0.9);
    const finesse = runAim(0.9);
    expect(pressure).toBeDefined();
    expect(finesse).toBeDefined();
    expect(finesse!.apexY).toBeGreaterThan(pressure!.apexY);
  });
});
