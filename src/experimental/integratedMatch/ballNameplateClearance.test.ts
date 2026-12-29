import { expect, it } from 'vitest';
import { computeCourtStageRect, projectCourtToStage } from './courtProjection';
import { ballClearNameplateY as resolve, visibleNameplateStage, PadelMatchRenderer, type MatchRenderFrame } from './PadelMatchRenderer';
import { DEFAULT_RIVAL_EQUIPMENT } from './contract';
import { ballNameplateGapEnabled, courtFirstStage } from '../livePractice/LivePractice';

type Plate = { left: number; right: number; top: number; bottom: number };
const stage = { x: -13.755, y: 155.6357301608682, width: 420.51, height: 540.7285396782636 };
const current = projectCourtToStage(3.7029, 0.0521, -5.7457, stage, 'Cplus');
const farLeo: Plate = { left: 293, right: 320, top: 377, bottom: 391 };

it('keeps nameplate bounds in the visible camera crop without changing the court stage', () => {
  for (const width of [320, 390]) {
    const original = {x:-14,y:40,width:width+28,height:700};
    const camera = {zoom:1.35,x:-width*.175,y:-85};
    const before = {...original};
    const visible = visibleNameplateStage(original,width,844,camera);
    expect(visible.x*camera.zoom+camera.x).toBeCloseTo(0);
    expect((visible.x+visible.width)*camera.zoom+camera.x).toBeCloseTo(width);
    expect(original).toEqual(before);
  }
});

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
  const render = (f: MatchRenderFrame, enabled: boolean, elapsedSec: number, reducedMotion = true, useCutout = false, view = { width: 393, height: 852, stage }, nameplateStage?: typeof stage) => {
    const text: Array<{ label: string; x: number; y: number }> = [];
    const highlighted: string[] = [];
    const translations: number[][] = [];
    const clips: string[] = [];
    const ellipses: number[][] = [];
    const painted: Array<{ color: string; alpha: number }> = [];
    const fills: Array<{ color: string; radius: number }> = [];
    let radius = 0;
    const paintState = { strokeStyle: '', fillStyle: '', globalAlpha: 1 };
    const ctx = new Proxy({
      ...paintState,
      measureText: () => ({ width: 16 }),
      fillText: (label: string, x: number, y: number) => { text.push({ label, x, y }); if (paintState.fillStyle === '#101c27') highlighted.push(label); },
      translate: (x: number, y: number) => { translations.push([x, y]); },
      createRadialGradient: () => ({ addColorStop: noop }),
      createLinearGradient: () => ({ addColorStop: noop }),
      clip: (mode: string) => { clips.push(mode); },
      ellipse: (x: number, y: number, rx: number, ry: number) => { ellipses.push([x,y,rx,ry]); },
      stroke: () => { painted.push({ color: paintState.strokeStyle, alpha: paintState.globalAlpha }); },
      arc: (_x: number, _y: number, r: number) => { radius = r; },
      fill: () => { fills.push({ color: paintState.fillStyle, radius }); },
    }, {
      get(target, key) { return Reflect.get(target, key) ?? noop; },
      set(target, key, value) {
        if (key === 'strokeStyle') paintState.strokeStyle = String(value);
        if (key === 'fillStyle') paintState.fillStyle = String(value);
        if (key === 'globalAlpha') paintState.globalAlpha = Number(value);
        return Reflect.set(target, key, value);
      },
    }) as unknown as CanvasRenderingContext2D;
    renderer.render(ctx, f, null, view.width, view.height, view.stage, {
      reducedMotion, showContactOverlay: false, elapsedSec, ballNameplateGap: enabled, ballNameplateCutout: useCutout, nameplateStage,
    });
    return { text, translations, clips, ellipses, painted, fills, highlighted };
  };
  const doubles = (['leo', 'mia', 'alex', 'mateo'] as const).map((id, i) => ({
    ...frame.actors[0]!, id, identity: id, displayName: id, isHero: id === 'alex',
    team: i < 2 ? 'far' as const : 'near' as const,
    position: { mode: 'world-3d' as const, x: i % 2 ? -4.1155 : 4.1155, z: i < 2 ? -6.8294 : 6, jumpY: 0 },
  }));
  for (const reduced of [true, false]) {
    const neutral = render({ ...frame, actors: doubles }, true, 0.01, reduced);
    for (const [i, id] of ['leo', 'alex', 'mia', 'mateo'].entries()) {
      const marked = render({ ...frame, actors: doubles, lastHitterId: id }, true, 0.02 + i / 60, reduced);
      expect(marked.text).toEqual(neutral.text);
      expect(marked.translations).toEqual(neutral.translations);
      expect(marked.highlighted).toEqual([id === 'alex' ? 'alex · YOU' : id]);
    }
  }
  const ordinary: MatchRenderFrame = { ...frame, ordinaryContactReadability: true };
  for (const reduced of [true, false]) {
    const anchored = render(frame, false, 0.073, reduced);
    const exposed = render(ordinary, false, 0.074, reduced);
    expect(exposed.clips).toEqual(['evenodd']);
    expect(exposed.text).toEqual(anchored.text);
    expect(exposed.translations).toEqual(anchored.translations);
    for (const gated of [{ ...ordinary, strokeIndex: 0 }, { ...ordinary, isHoldingPoint: true }, { ...ordinary, ball: { ...ordinary.ball, visible: false } }]) {
      expect(render(gated, false, 0.075, reduced).clips).not.toContain('evenodd');
    }
  }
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
  expect(originalContact.painted).toContainEqual({ color: '#fff1b6', alpha: 0.92 });
  expect(protectedContact.painted).toEqual(originalContact.painted.map(stroke =>
    stroke.color === '#fff1b6' ? { ...stroke, color: '#ffc295' } : stroke));
  // Draw a high-contrast inner rim within the existing shell at actual onset
  // only. This records paint geometry, not a readability or gameplay claim.
  const onset = { ...contact, observedCourtMark: { ...contact.observedCourtMark!, groundOnsetContrast: true } };
  for (const reduced of [true, false]) {
    const before = render(contact, false, 0.71, reduced);
    const after = render(onset, false, 0.72, reduced);
    expect(after.translations).toEqual(before.translations);
    expect(after.text).toEqual(before.text);
    expect(after.fills.filter(fill => fill.color !== '#efff6e')).toEqual(before.fills);
    const outer = before.fills.find(fill => fill.color === '#151c27')!;
    const core = before.fills.find(fill => fill.color === '#e6f43c')!;
    const cue = after.fills.find(fill => fill.color === '#efff6e')!;
    expect(cue.radius).toBeGreaterThan(core.radius);
    expect(cue.radius).toBeLessThan(outer.radius);
    expect(after.clips).toEqual(['evenodd']);
    const hidden = render({ ...onset, ball: { ...onset.ball, opacity: 0 } }, false, .73, reduced);
    expect(hidden.fills.some(fill => fill.color === '#efff6e')).toBe(false);
    const end = render({ ...onset, isHoldingPoint: true }, false, .74, reduced);
    expect(end.fills.some(fill => fill.color === '#efff6e')).toBe(false);
  }
  const glass = { ...contact, observedCourtMark: { kind: 'glass' as const, x: 3.7029, y: 0.0521, z: -5.7457, age: 2 } };
  const oldGlass = { ...glass, continuousPresentation: false };
  expect(render(oldGlass, false, 0.8).clips).toEqual([]);
  for (const reducedMotion of [true, false]) {
    const rebound = render(glass, false, 0.8, reducedMotion);
    expect(rebound.clips).toEqual(['evenodd']);
    expect(rebound.painted).toContainEqual({color: '#b9effc', alpha: reducedMotion ? 0.92 : 0.96});
    expect(rebound.translations).toContainEqual([current.x, current.y]);
    expect(render({ ...glass, ball: { ...glass.ball, visible: false } }, false, 0.8, reducedMotion).clips).toEqual([]);
    expect(render({ ...glass, observedCourtMark: { ...glass.observedCourtMark, x: -4, z: 9 } }, false, 0.8, reducedMotion).clips).toEqual([]);
  }
  expect(render(glass, true, 0.81).painted).toEqual(render(glass, false, 0.82).painted);
  // b87 raw #31: authentic early departure, beside the light net tape;
  // preserved coordinate; command evidence only, not a replay or a visual grade.
  const flight = { ...frame, readingDepth: true, ball: { ...frame.ball,
    position: { mode: 'world-3d' as const, x: -0.971565469491918, y: 1.2318157297394623, z: 0.3366538741769567 } } };
  const oldHead = render(flight, false, 1, false);
  const head = render(flight, true, 1.1, false);
  const fillColor = (result: ReturnType<typeof render>, color: string) => result.fills.filter(fill => fill.color === color);
  expect(head.translations).toEqual(oldHead.translations);
  expect(fillColor(head, '#e6f43c')).toEqual(fillColor(oldHead, '#e6f43c'));
  expect(fillColor(head, '#e6f43c')).toHaveLength(1);
  const oldRim = fillColor(oldHead, '#151c27')[0]!;
  const rim = fillColor(head, '#151c27')[0]!;
  expect(rim.radius - oldRim.radius).toBeCloseTo(0.45);
  expect(fillColor(oldHead, 'rgba(238, 250, 92, 0.26)')).toHaveLength(1);
  expect(fillColor(head, 'rgba(238, 250, 92, 0.26)')).toHaveLength(0);
  expect(render({ ...flight, strokeIndex: 0 }, true, 1.2, false).fills).toEqual(oldHead.fills);
  expect(render({ ...flight, isHoldingPoint: true }, true, 1.3, false).fills).toEqual(oldHead.fills);
  const reduced = render(flight, true, 1.4);
  expect(fillColor(reduced, '#e6f43c')).toEqual(fillColor(head, '#e6f43c'));
  expect(fillColor(reduced, 'rgba(238, 250, 92, 0.26)')).toHaveLength(0);

  // Exact observed Mia contact and progressive departing head from 2f7bd3e raw #27/28/29.
  // In both display settings the enlarged rim still leaves a valid clipping gap.
  const x = -3.618664769606423, y = 0.24228055482078215, z = -6.955835926737211;
  for (const [age, bx, by, bz, squash] of [
    [0, x, y, z, 0.8],
    [2, -3.638062785458361, 0.4807566830045369, -6.595858293108917, 0.9],
    [5, -3.6671598092362685, 0.8180333752801691, -6.055891842666477, 1],
  ] as const) {
    const actual = { ...flight, observedCourtMark: { kind: 'contact' as const, x, y, z, age },
      ball: { ...flight.ball, position: { mode: 'world-3d' as const, x: bx, y: by, z: bz }, squash } };
    for (const setting of [true, false]) {
      const drawn = render(actual, true, 2 + age / 60, setting);
      expect(drawn.clips).toEqual(['evenodd']);
      expect(drawn.painted).toContainEqual({ color: '#ffc295', alpha: setting ? 0.92 : Math.min(0.96, 1.10 - age * 0.038) });
    }
  }
  const bounce = { ...contact, observedCourtMark: { kind: 'bounce' as const, x: 3.70, y: 0, z: -5.75, age: 1 } };
  expect(render(bounce, true, 2.9).painted).toEqual(render(bounce, false, 2.91).painted);

  // A held terminal frame may zoom/pan to the winning pair, putting a
  // losing player's projected tag outside the canvas although their foot is
  // still on court. Same actor/ball/frame, only display bounds differ.
  for (const width of [320,390]) {
    const height=844, stage=courtFirstStage(width,height,computeCourtStageRect(width,height,'Cplus'));
    const camera={zoom:1.42,x:-width*.12,y:-40};
    const terminal={...frame,isHoldingPoint:true,actors:[{...frame.actors[0]!,id:'mateo',displayName:'Mateo Vega',team:'near' as const,
      position:{mode:'world-3d' as const,x:4.8,z:7,jumpY:0}}]};
    const view={width,height,stage};
    const prior=render(terminal,false,4,true,false,view);
    const fixed=render(terminal,false,4,true,false,view,visibleNameplateStage(stage,width,height,camera));
    const screen=(x:number)=>x*camera.zoom+camera.x;
    expect(screen(prior.text[0]!.x)+8*camera.zoom).toBeGreaterThan(width);
    expect(screen(fixed.text[0]!.x)+8*camera.zoom).toBeLessThan(width);
    expect(fixed.text[0]!.label).toBe('Mateo Vega');
    expect(fixed.translations).toEqual(prior.translations);
  }

  // Exact retained native RU320 T02-2, tick 420. Command-level only; mock font
  // metrics do not assert pixel readability or reconstruct a match.
  const width = 320, height = 568;
  const viewport = courtFirstStage(width, height, computeCourtStageRect(width, height, 'Cplus'));
  const mid = { ...frame, actors: [{ ...frame.actors[0]!, id: 'mia', displayName: 'Mia',
    position: { mode: 'world-3d' as const, x: -2.3512966108720086, jumpY: 0, z: -4.667896934481992 } }],
    ball: { ...frame.ball, position: { mode: 'world-3d' as const, x: -2.4761972075993657,
      y: 1.393577839350947, z: -0.6969613108224786 } } };
  const shot = projectCourtToStage(mid.ball.position.x, mid.ball.position.y, mid.ball.position.z, viewport, 'Cplus');
  const view = { width, height, stage: viewport };
  const flagOff = render(mid, false, 3, true, false, view);
  const oldOptional = render(mid, true, 3.1, true, false, view);
  const fallback = render(mid, false, 3.2, true, true, view);
  expect(oldOptional.text).toEqual(flagOff.text); // existing below row cannot clear this shot
  expect(oldOptional.clips).toEqual([]);
  expect(fallback.text).toEqual(flagOff.text);
  expect(fallback.translations).toEqual(flagOff.translations);
  expect(fallback.fills).toEqual(flagOff.fills);
  expect(fallback.clips).toEqual(['evenodd']);
  expect(fallback.ellipses).toEqual([...flagOff.ellipses, [shot.x, shot.y, 6.5, 6.5]]);
  for (const hidden of [{ ...mid, isHoldingPoint: true }, { ...mid, ball: { ...mid.ball, visible: false } },
    { ...mid, strokeIndex: 0 }]) {
    expect(render(hidden, false, 3.3, true, true, view).clips).toEqual([]);
  }
});
