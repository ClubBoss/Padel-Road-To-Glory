import { expect, it } from 'vitest';
import { projectCourtToStage } from './courtProjection';
import { ballClearNameplateY as resolve, PadelMatchRenderer, type MatchRenderFrame } from './PadelMatchRenderer';
import { DEFAULT_RIVAL_EQUIPMENT } from './contract';
import { ballNameplateGapEnabled } from '../livePractice/LivePractice';

type Plate = { left: number; right: number; top: number; bottom: number };
const stage = { x: -13.755, y: 155.6357301608682, width: 420.51, height: 540.7285396782636 };
const current = projectCourtToStage(3.7029, 0.0521, -5.7457, stage, 'Cplus');
const farLeo: Plate = { left: 293, right: 320, top: 377, bottom: 391 };

it('can expose the current bounce where the far nameplate overlaps it in the frozen frame-32 geometry', () => {
  // Approximate measured raster rectangle, real ball-state inputs, not a replay or pixel assertion.
  expect(current.x).toBeCloseTo(293.7, 1);
  expect(current.y).toBeCloseTo(385.3, 1);
  expect(resolve(farLeo, { ...current, radius: 4.6 }, 0, false, () => true)).toBe(395);
});

it('keeps unrelated contact and calm play anchored without touching the fit evaluator', () => {
  let measured = false;
  const fits = () => { measured = true; return true; };
  expect(resolve(farLeo, { x: 95, y: 478.9, radius: 4.6 }, 0, false, fits)).toBe(377);
  expect(measured).toBe(false);
});

it('does not force the label into another plate, field edge or blocked row', () => {
  expect(resolve(farLeo, { ...current, radius: 4.6 }, 0, false, () => false)).toBe(377);
  const tail = { left: 100, right: 171, top: 600, bottom: 615 };
  // It would still cross the projected ball after shifting down.
  expect(resolve(tail, { x: 137, y: 617, radius: 6 }, 4, false, () => true)).toBe(600);
});

it('considers the hero pointer and uses a small exit gap to avoid threshold chatter', () => {
  const hero = { left: 89, right: 158, top: 550, bottom: 564 };
  expect(resolve(hero, { x: 123, y: 544, radius: 4 }, 4, false, () => true)).toBe(568);
  const nearBoundary = { x: 123, y: 540, radius: 4 };
  expect(resolve(hero, nearBoundary, 4, false, () => true)).toBe(550);
  expect(resolve(hero, nearBoundary, 4, true, () => true)).toBe(568);
  expect(resolve(hero, { ...nearBoundary, y: 535 }, 4, true, () => true)).toBe(550);
});

it('is opt-in only on the premium continuous career playtest route', () => {
  const gate = (params: string, pathname: string, eligible = true) =>
    ballNameplateGapEnabled(new URLSearchParams(params), pathname, eligible);
  expect(gate('courtBallGap3=1', '/playtest')).toBe(true);
  expect(gate('', '/playtest')).toBe(false);
  expect(gate('courtBallGap3=0', '/playtest')).toBe(false);
  expect(gate('courtBallGap3=1', '/playtest', false)).toBe(false);
  expect(gate('courtBallGap3=1', '/convergence/cup')).toBe(false);
});

it('draws the same name and ball position, then restores the label once the ball is hidden', () => {
  const renderer = new PadelMatchRenderer();
  const noop = () => {};
  const frame: MatchRenderFrame = {
    source: 'live-practice', coordinateMode: 'world-3d', framing: 'Cplus',
    phase: 0, pointIndex: 0, strokeIndex: 1, shot: 'forehand', activeActorId: null, isHoldingPoint: false,
    visualMode: 'premium-v1', continuousPresentation: true, wave1Readability: true,
    actors: [{
      id: 'leo', identity: 'leo', identitySupported: true, isHero: false, displayName: 'Leo', team: 'far', handedness: 'right',
      position: { mode: 'world-3d', x: 4.1155, z: -6.8294, jumpY: 0 },
      action: 'ready', actionProgress: 0, stridePhase: 0, equipment: DEFAULT_RIVAL_EQUIPMENT,
    }],
    ball: { position: { mode: 'world-3d', x: 3.7029, y: 0.0521, z: -5.7457 }, visible: true, trail: [], trailColor: '#fff', squash: 0 },
  };
  const render = (f: MatchRenderFrame, enabled: boolean, elapsedSec: number) => {
    const text: Array<{ label: string; x: number; y: number }> = [];
    const translations: number[][] = [];
    const clips: string[] = [];
    const painted: Array<{ color: string; alpha: number }> = [];
    const paintState = { strokeStyle: '', globalAlpha: 1 };
    const ctx = new Proxy({
      ...paintState,
      measureText: () => ({ width: 16 }),
      fillText: (label: string, x: number, y: number) => { text.push({ label, x, y }); },
      translate: (x: number, y: number) => { translations.push([x, y]); },
      createRadialGradient: () => ({ addColorStop: noop }),
      createLinearGradient: () => ({ addColorStop: noop }),
      clip: (mode: string) => { clips.push(mode); },
      stroke: () => { painted.push({ color: paintState.strokeStyle, alpha: paintState.globalAlpha }); },
    }, {
      get(target, key) { return Reflect.get(target, key) ?? noop; },
      set(target, key, value) {
        if (key === 'strokeStyle') paintState.strokeStyle = String(value);
        if (key === 'globalAlpha') paintState.globalAlpha = Number(value);
        return Reflect.set(target, key, value);
      },
    }) as unknown as CanvasRenderingContext2D;
    renderer.render(ctx, f, null, 393, 852, stage, {
      reducedMotion: true, showContactOverlay: false, elapsedSec, ballNameplateGap: enabled,
    });
    return { text, translations, clips, painted };
  };
  const baseline = render(frame, false, 0.1);
  const gap = render(frame, true, 0.2);
  expect(baseline.text).toHaveLength(1);
  expect(gap.text).toEqual([{ ...baseline.text[0]!, y: baseline.text[0]!.y + 17.5 }]);
  expect(gap.translations).toEqual(baseline.translations);
  expect(gap.translations).toContainEqual([current.x, current.y]);
  // The same geometry before the actual serve stroke may not move a stationary nameplate.
  expect(render({ ...frame, strokeIndex: 0 }, true, 0.25).text).toEqual(baseline.text);
  // A legal post-strike floor bounce remains eligible; the observed bounce glyph is not replaced.
  expect(render({ ...frame, observedCourtMark: { kind: 'bounce', x: 3.70, y: 0, z: -5.75, age: 1 } }, true, 0.27).text).toEqual(gap.text);
  expect(render({ ...frame, ball: { ...frame.ball, visible: false } }, true, 0.3).text).toEqual(baseline.text);
  expect(render(frame, false, 0.4).text).toEqual(baseline.text);
  expect(render({ ...frame, ball: { ...frame.ball, opacity: 0 } }, true, 0.5).text).toEqual(baseline.text);

  const contact: MatchRenderFrame = { ...frame, observedCourtMark: { kind: 'contact', x: 3.7029, y: 0.0521, z: -5.7457, age: 2 } };
  const originalContact = render(contact, false, 0.6);
  const protectedContact = render(contact, true, 0.7);
  expect(originalContact.clips).toEqual([]);
  expect(protectedContact.clips).toEqual(['evenodd']);
  expect(protectedContact.translations).toEqual(originalContact.translations);
  expect(protectedContact.painted).toEqual(originalContact.painted);
  expect(protectedContact.painted).toContainEqual({ color: '#fff1b6', alpha: 0.92 });
  expect(render({ ...contact, observedCourtMark: { kind: 'glass', x: 3.7029, y: 0.0521, z: -5.7457, age: 2 } }, true, 0.8).clips).toEqual([]);
});
