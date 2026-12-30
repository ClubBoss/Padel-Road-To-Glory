import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { buildApplause } from '../../adapters/audio/crowdSound';
import { computeCourtStageRect, getCourtCalibration } from '../integratedMatch/courtProjection';
import type { PracticeEvent } from '../livePractice/simulation';
import { CourtSpectacle, CROWD_ART, crowdReaction, endZoom, frameOn, type PointEnd } from './courtSpectacle';

const point: PointEnd = { winner: 'near', fault: false, key: false, game: false, set: false, hits: 4 };
const stroke = (speed: number, incoming = 8) => ({ kind: 'stroke', tick: 1, actor: 'alex', action: 'smash', x: 1, y: 2, z: 3, speed, incoming } as unknown as PracticeEvent);
const actor = (id: string, team: 'near' | 'far', x: number, z: number) => ({ id, team, action: 'celebrate', position: { mode: 'world-3d' as const, x, z, jumpY: 0 } });
const frame = { actors: [actor('alex', 'near', 2, 4), actor('mateo', 'near', -2, 4), actor('mia', 'far', -2, -5), actor('leo', 'far', 2, -5)], ball: { visible: false } } as never;
const W = 390, H = 844, stage = computeCourtStageRect(W, H, 'Cplus');

describe('court spectacle', () => {
  it('answers a point by its weight, and a fault with silence', () => {
    expect(crowdReaction({ ...point, fault: true })).toBeUndefined();
    expect(crowdReaction(point)).toBe('polite');
    expect(crowdReaction({ ...point, hits: 20 })).toBe('warm');
    expect(crowdReaction({ ...point, set: true })).toBe('big');
    expect(crowdReaction({ ...point, winner: 'far', set: true })).toBe('warm');
    expect(endZoom({ ...point, fault: true })).toBe(1);
  });

  it('never shows anything outside the drawn court', () => {
    for (const zoom of [1, 1.09, 1.2, 1.42]) for (const x of [-50, 0, 195, 390, 500]) for (const y of [0, 420, 900]) {
      const c = frameOn({ x, y }, zoom, W, H);
      expect(c.x).toBeLessThanOrEqual(0); expect(c.y).toBeLessThanOrEqual(0);
      expect(c.x + W * zoom).toBeGreaterThanOrEqual(W - 1e-9); expect(c.y + H * zoom).toBeGreaterThanOrEqual(H - 1e-9);
    }
  });

  it('keeps the knock of the hardest hit inside the picture and lets it end', () => {
    const s = new CourtSpectacle(0);
    s.event(stroke(34), false);
    expect(s.pace()).toBeLessThan(1);
    for (let i = 0; i < 120; i++) {
      const c = s.view(frame, stage, W, H, false);
      expect(c.zoom).toBeLessThan(1.03); expect(c.x).toBeLessThanOrEqual(0); expect(c.x + W * c.zoom).toBeGreaterThanOrEqual(W - 1e-9);
      expect(c.y).toBeLessThanOrEqual(0); expect(c.y + H * c.zoom).toBeGreaterThanOrEqual(H - 1e-9);
      s.advance(16);
    }
    expect(s.pace()).toBe(1); expect(s.moving).toBe(false);
  });

  it('leaves ordinary hits and serves alone', () => {
    const s = new CourtSpectacle(0);
    s.event(stroke(18), false); s.event(stroke(30, 0), false);
    expect(s.pace()).toBe(1); expect(s.moving).toBe(false);
  });

  it('goes to the winners after a point and back to the whole court before the next one', () => {
    const s = new CourtSpectacle(0);
    s.end({ ...point, set: true }, false);
    for (let i = 0; i < 60; i++) { s.advance(16); s.view(frame, stage, W, H, false); }
    expect(s.view(frame, stage, W, H, false).zoom).toBeGreaterThan(1.15);
    s.begin();
    for (let i = 0; i < 40; i++) { s.advance(16); s.view(frame, stage, W, H, false); }
    expect(s.view(frame, stage, W, H, false)).toEqual({ zoom: 1, x: 0, y: 0 });
  });

  it('does not pan the stands up behind the HUD during a near-side celebration', () => {
    const { crop } = getCourtCalibration('Cplus');
    for (const [width, height] of [[320, 568], [390, 664]] as const) {
      const stage = computeCourtStageRect(width, height, 'Cplus');
      const top = stage.y + (381 / 1200 - crop.top) * stage.height / crop.height;
      const spectacle = new CourtSpectacle(0, undefined, true);
      spectacle.end({ ...point, set: true }, false);
      for (let tick = 0; tick < 60; tick++) {
        spectacle.advance(16);
        const camera = spectacle.view(frame, stage, width, height, false);
        expect(top * camera.zoom + camera.y).toBeGreaterThanOrEqual(top - .00001);
      }
    }
  });

  it('leans in before a point that decides, and only then', () => {
    const lean = (key: boolean) => { const s = new CourtSpectacle(0); s.begin(key); const ready = { ...(frame as object), readyServer: { server: 'alex', attempt: 1 } } as never;
      let zoom = 1; for (let i = 0; i < 120; i++) { s.advance(16); zoom = s.view(ready, stage, W, H, false).zoom; } return zoom; };
    expect(lean(false)).toBe(1); expect(lean(true)).toBeCloseTo(1.09, 5);
  });

  it('stands still for reduced motion', () => {
    const s = new CourtSpectacle(0);
    s.event(stroke(34), true); s.end({ ...point, set: true }, true); s.advance(500);
    expect(s.pace()).toBe(1);
    expect(s.view(frame, stage, W, H, true)).toEqual({ zoom: 1, x: 0, y: 0 });
    expect(s.dress(frame, true).actors).toEqual((frame as { actors: unknown }).actors);
  });

  it('lets only the winners jump, and lands them', () => {
    const s = new CourtSpectacle(0); s.end({ ...point, set: true }, false);
    let top = 0;
    for (let i = 0; i < 250; i++) { s.advance(16); for (const a of s.dress(frame, false).actors) { const y = a.position.mode === 'world-3d' ? a.position.jumpY : 0; if (a.team === 'far') expect(y).toBe(0); else top = Math.max(top, y); } }
    expect(top).toBeGreaterThan(.2);
    expect(s.dress(frame, false).actors.every(a => a.position.mode === 'world-3d' && a.position.jumpY === 0)).toBe(true);
  });

  it('keeps lob, volley, and long-rally presentation non-blocking and calm-safe', () => {
    const s = new CourtSpectacle(0);
    s.begin(true);
    const lob = { kind: 'stroke', tick: 2, actor: 'mia', action: 'lob', x: -1, y: 1.2, z: -4, speed: 12, incoming: 10 } as unknown as PracticeEvent;
    const volley = { kind: 'stroke', tick: 3, actor: 'alex', action: 'volley_fh', x: 1, y: 1.3, z: 2, speed: 18, incoming: 12 } as unknown as PracticeEvent;
    s.event(lob, false);
    expect(s.pace()).toBe(1);
    s.event(volley, false);
    expect(s.pace()).toBe(1);
    // Floor bounce clears lob state cleanly without extending hit-stop.
    s.event({ kind: 'surface', tick: 4, surface: 'floor', x: 0, y: 0, z: 3 } as unknown as PracticeEvent, false);
    expect(s.pace()).toBe(1);
  });
});

it('applause is finite, normalised, repeatable and ends in silence', () => {
  for (const kind of ['polite', 'warm', 'big'] as const) {
    const a = buildApplause(kind);
    expect(a.every(Number.isFinite)).toBe(true);
    expect(Math.max(...a.map(Math.abs))).toBeLessThanOrEqual(1.0001);
    expect(Math.abs(a.at(-1)!)).toBeLessThan(1e-6);
    expect(buildApplause(kind)).toEqual(a);
  }
});

it('every spectator has a small transparent picture under the name the court asks for', () => {
  for (const src of CROWD_ART) {
    const file = readFileSync('public' + src);
    expect(file.subarray(8, 12).toString(), src).toBe('WEBP');
    expect(file.length, src).toBeLessThan(30_000);
  }
});
