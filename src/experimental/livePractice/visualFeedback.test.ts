import { COURT_WORLD } from '../integratedMatch/courtProjection';
import { describe, expect, it } from 'vitest';
import type { ActionSequence, PadelSpritePack, ProcessedSprite } from '../integratedMatch/spriteAtlas';
import { LocomotionTracker, resolveAll } from './locomotion';
import { practiceFrame, type ContactEvent } from './practiceFrame';
import { courtFeel } from './courtFeel';
import { PracticePoint } from './simulation';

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

describe('Wave VI.B visual game feel presentation', () => {
  it('preserves strict PR94 parity when visualMode is omitted', () => {
    const point = new PracticePoint('reach', 7);
    const tracker = new LocomotionTracker();
    const pack = stubPack();

    for (let i = 0; i < 300 && !point.result; i += 1) {
      point.step(null);
      const contacts = point.events.filter((ev): ev is ContactEvent => ev.kind === 'surface' && point.tick - ev.tick < 24);
      const frame = practiceFrame(point, 0, pack, contacts, 'en', resolveAll(tracker, point), tracker.ballTrail(point, 9), 'landing');
      expect(frame.visualMode).toBeUndefined();
      expect(frame.impactBurst).toBeUndefined();
      expect(frame.authority).toBeUndefined();
      expect(frame.ball.squash).toBe(0);
      for (const actor of frame.actors) expect(actor.kinematics?.crouchPx ?? 0).toBe(0);
      for (const marker of frame.floorBounces ?? []) expect(marker.kind).toBeUndefined();
    }
  });

  it('populates impactBurst, brief ball squash, grounded crouch and typed floor markers under feedback-v1 without mutating simulation', () => {
    const a = new PracticePoint('reach', 7);
    const b = new PracticePoint('reach', 7);
    const tracker = new LocomotionTracker();
    const pack = stubPack();
    let sawBurst = false;
    let sawSquash = false;
    let sawCrouch = false;
    let sawLanding = false;
    let sawBounce = false;

    for (let i = 0; i < 420 && !a.result; i += 1) {
      a.step(null);
      b.step(null);
      tracker.recordBall(b, 11);
      const contacts = b.events.filter((ev): ev is ContactEvent => ev.kind === 'surface' && b.tick - ev.tick < 24);
      const frame = practiceFrame(b, 0, pack, contacts, 'en', resolveAll(tracker, b), tracker.ballTrail(b, 11), 'landing', undefined, 'feedback-v1');
      if (frame.impactBurst) {
        sawBurst = true;
        expect(frame.impactBurst.progress).toBeGreaterThanOrEqual(0);
        expect(frame.impactBurst.progress).toBeLessThanOrEqual(1);
        expect(frame.impactBurst.strength).toBeGreaterThan(0);
      }
      if (frame.ball.squash < 1) sawSquash = true;
      for (const actor of frame.actors) {
        const c = actor.kinematics?.crouchPx ?? 0;
        expect(c).toBeGreaterThanOrEqual(0);
        expect(c).toBeLessThanOrEqual(3.5);
        if (c > 0.2) sawCrouch = true;
      }
      if (frame.floorBounces?.some(m => m.kind === 'landing')) sawLanding = true;
      if (frame.floorBounces?.some(m => m.kind === 'bounce')) sawBounce = true;
      expect(frame.authority).toBe(b.authority);
      expect(frame.visualMode).toBe('feedback-v1');
    }

    expect(sawBurst).toBe(true);
    expect(sawSquash).toBe(true);
    expect(sawCrouch).toBe(true);
    expect(sawLanding).toBe(true);
    expect(sawBounce).toBe(true);
    expect(b.athletes).toEqual(a.athletes);
    expect(b.ball).toEqual(a.ball);
    expect(b.events).toEqual(a.events);
  });

  it('separates real outgoing rally legs without shifting the visible ball or its impact', () => {
    const point = new PracticePoint('reach', 7);
    const tracker = new LocomotionTracker(true, true);
    const pack = stubPack();
    const distinct = new Set<string>();
    for (let i = 0; i < 420 && !point.result; i += 1) {
      point.step(null);
      tracker.recordBall(point);
      const motion = resolveAll(tracker, point);
      const frame = practiceFrame(point, 0, pack, [], 'en', motion, tracker.ballTrail(point, 11), 'landing', undefined, 'premium-v1');
      for (const reduced of [false, true]) {
        const shown = courtFeel(frame, point, 'landing', reduced, true, true);
        if (point.ready || point.result || (point.serve && point.hits === 0)) {
          expect(shown.ball.trail).toEqual([]);
          continue;
        }
        expect(shown.ball.trail[0]).toEqual(shown.ball.position);
        const impact = point.events.slice().reverse().find(event => event.tick === point.tick &&
          (event.kind === 'stroke' || event.kind === 'surface'));
        if (impact?.kind === 'stroke' || impact?.kind === 'surface') {
          expect(shown.ball.trail.length).toBeLessThanOrEqual(2);
          const y = impact.kind === 'surface' && impact.surface === 'floor' ? COURT_WORLD.BALL_RADIUS : impact.y;
          expect(shown.ball.trail.at(-1)).toEqual({ mode: 'world-3d', x: impact.x, y, z: impact.z });
          if (shown.observedCourtMark) distinct.add(shown.observedCourtMark.kind);
        }
      }
    }
    expect(distinct.has('contact')).toBe(true);
    expect(distinct.has('bounce')).toBe(true);
  });

  it('keeps identical smooth ball trail history whether sampled at 1x or 3x frame cadence', () => {
    const p1 = new PracticePoint('reach', 11);
    const p3 = new PracticePoint('reach', 11);
    const t1 = new LocomotionTracker(true, true);
    const t3 = new LocomotionTracker(true, true);

    for (let tick = 0; tick < 180 && !p1.result; tick += 1) {
      p1.step(null);
      t1.recordBall(p1);
      t1.ballTrail(p1);

      p3.step(null);
      t3.recordBall(p3);
      if (tick % 3 === 2) expect(t3.ballTrail(p3)).toEqual(t1.ballTrail(p1));
    }

    expect(t3.ballTrail(p3)).toEqual(t1.ballTrail(p1));
    expect(p3.events).toEqual(p1.events);
  });
});

it('eases only confirmed backhand recovery at the Convergence presentation boundary', () => {
  const pack = stubPack();
  let sample: { before: number; after: number } | undefined;
  for (let seed = 1; seed <= 20 && !sample; seed++) {
    const point = new PracticePoint('reach', seed);
    // Inject only the renderer's selector. The actual stroke and contact are
    // produced by the untouched older physics as a matched presentation fixture.
    Object.defineProperty(point, 'racketVersion', { value: 'racket-convergence-v1' });
    const tracker = new LocomotionTracker();
    for (let i = 0; i < 500 && !point.result && !sample; i++) {
      point.step(null);
      const motion = resolveAll(tracker, point);
      const on = practiceFrame(point, 0, pack, [], 'en', motion);
      const off = practiceFrame(point, 0, pack, [], 'en', motion, [], 'landing', undefined, undefined, false, true);
      on.actors.forEach((actor, j) => {
        const old = off.actors[j]!;
        const stroke = point.athletes[j]?.stroke;
        if (actor.action === 'backhand' && stroke?.madeContact && point.tick > stroke.impact && point.tick < stroke.end) {
          expect(actor.actionProgress).toBeGreaterThan(old.actionProgress);
          expect(actor.actionProgress).toBeLessThanOrEqual(1);
          sample ??= { before: old.actionProgress, after: actor.actionProgress };
        } else {
          expect(actor.actionProgress).toBe(old.actionProgress);
        }
      });
      expect(on.ball).toEqual(off.ball);
      expect(on.contact).toEqual(off.contact);
    }
  }
  expect(sample).toBeDefined();
});

it('changes follow-through off contact without changing scoring geometry', () => {
  const pack = stubPack();
  let nonBackhand = false;
  let matchedContact = false;
  for (let seed = 1; seed <= 16 && !(nonBackhand && matchedContact); seed += 1) {
    const point = new PracticePoint('reach', seed);
    const tracker = new LocomotionTracker();
    for (let i = 0; i < 600 && !point.result; i += 1) {
      point.step(null);
      const motion = resolveAll(tracker, point);
      const base = practiceFrame(point, 0, pack, [], 'en', motion);
      const tuned = practiceFrame(point, 0, pack, [], 'en', motion, [], 'landing', undefined, undefined, false, false, true);
      const reduced = practiceFrame(point, 0, pack, [], 'en', motion, [], 'landing', undefined, undefined, false, true, true);
      expect(tuned.ball).toEqual(base.ball);
      expect(tuned.contact).toEqual(base.contact);
      expect(tuned.aimPreview).toEqual(base.aimPreview);
      if (tuned.contact?.isStrikeEvent) matchedContact = true;
      tuned.actors.forEach((a, j) => {
        const stroke = point.athletes[j]?.stroke;
        const actor = base.actors[j]!;
        expect(a.position).toEqual(actor.position);
        expect(a.strike).toEqual(actor.strike);
        expect(reduced.actors[j]?.actionProgress).toBe(actor.actionProgress);
        if (stroke?.madeContact && point.tick === stroke.impact) expect(a.actionProgress).toBe(actor.actionProgress);
        if (stroke?.madeContact && a.action !== 'backhand' && a.action !== 'serve' && point.tick > stroke.impact && point.tick < stroke.end &&
            a.actionProgress !== actor.actionProgress) nonBackhand = true;
      });
    }
  }
  expect(matchedContact).toBe(true);
  expect(nonBackhand).toBe(true);
});

it('keeps the confirmed hitter across skipped impact frames in both motion modes', () => {
  const point = new PracticePoint('reach', 7);
  const tracker = new LocomotionTracker();
  const pack = stubPack();
  let afterImpact = false;
  for (let i = 0; i < 300 && !point.result; i++) {
    point.step(null);
    const last = point.events.filter(e => e.kind === 'stroke').at(-1);
    const motion = resolveAll(tracker, point);
    for (const reduced of [false, true]) {
      const frame = practiceFrame(point, 0, pack, [], 'ru', motion, [], 'off', undefined, 'premium-v1', false, reduced, true, true, true);
      const legacy = practiceFrame(point, 0, pack, [], 'ru', motion, [], 'off', undefined, 'premium-v1', false, reduced, true, true, false);
      expect(legacy.lastHitterId).toBeUndefined();
      expect(legacy.activeActorId).toBe(frame.activeActorId);
      if (last && !point.result && point.tick - last.tick > 2) {
        afterImpact = true;
        expect(frame.activeActorId).toBeNull();
      }
      expect(frame.lastHitterId).toBe(point.ready || point.result ? undefined : last?.actor);
    }
  }
  expect(afterImpact).toBe(true);
});
