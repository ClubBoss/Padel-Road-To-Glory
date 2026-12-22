import { describe, expect, it } from 'vitest';
import { computeCourtStageRect } from './courtProjection';
import { DEFAULT_RIVAL_EQUIPMENT } from './contract';
import { PadelMatchRenderer, type MatchRenderFrame } from './PadelMatchRenderer';
import { PointClosure, PracticePoint } from '../livePractice/simulation';
import { LocomotionTracker, resolveAll } from '../livePractice/locomotion';
import { practiceFrame } from '../livePractice/practiceFrame';
import type { ActionSequence, IdentityActionBank, PadelSpritePack, ProcessedSprite } from './spriteAtlas';

function mockSprite(): ProcessedSprite {
  return {
    canvas: {} as HTMLCanvasElement,
    width: 64,
    height: 96,
    anchorX: 32,
    anchorY: 88,
    handX: 44,
    handY: 18,
    racketAngle: -0.15,
    racketOrientation: 'upright',
    racketBehind: false,
    drawGripOverlay: false,
    heightScale: 1,
    sweetSpotOffsetX: 0,
    sweetSpotOffsetY: -22,
  };
}

function mockPack(): PadelSpritePack {
  const sp = mockSprite();
  const racket: ProcessedSprite = {
    canvas: {} as HTMLCanvasElement,
    width: 32,
    height: 64,
    anchorX: 16,
    anchorY: 56,
    handX: 16,
    handY: 56,
    racketAngle: 0,
    racketOrientation: 'upright',
    racketBehind: false,
    drawGripOverlay: false,
    heightScale: 1,
    sweetSpotOffsetX: 0,
    sweetSpotOffsetY: -34,
  };
  const seq: ActionSequence = {
    frames: [sp],
    status: 'registered',
    contactProgress: 0.48,
    wristArcRad: 0.2,
  };
  const bank: IdentityActionBank = {
    ready: seq,
    run_left: seq,
    run_right: seq,
    forehand: seq,
    backhand: seq,
    volley_fh: seq,
    volley_bh: seq,
    smash: seq,
    bandeja: seq,
    serve: seq,
    glass_recover_fh: seq,
    glass_recover_bh: seq,
    celebrate: seq,
    defeat: seq,
    glass_watch: seq,
    lob: seq,
    split_step: seq,
  };
  const racketSet = { upright: racket, angled: racket };
  const overgrips = new Proxy({}, { get: () => racketSet }) as Record<string, typeof racketSet>;
  const rackets = new Proxy({}, { get: () => overgrips }) as PadelSpritePack['rackets'];
  const wristbands = new Proxy({}, { get: () => bank }) as Partial<Record<string, IdentityActionBank>>;
  const alexByJersey = new Proxy({}, { get: () => wristbands }) as PadelSpritePack['alexByJersey'];
  return {
    courtImage: { naturalWidth: 0, naturalHeight: 0 } as HTMLImageElement,
    alexByJersey,
    alexFrontHero: sp,
    mateo: bank,
    mia: bank,
    leo: bank,
    nora: bank,
    sam: bank,
    rackets,
    coverage: [],
    ready: true,
  };
}

function renderWithMockCanvas(frame: MatchRenderFrame, pack = mockPack(), reducedMotion = false) {
  const renderer = new PadelMatchRenderer();
  const clips: string[] = [];
  const images: CanvasImageSource[] = [];
  const fills: { color: string; alpha: number; radius: number }[] = [];
  let lastRadius = 0;
  const paintState = { fillStyle: '', strokeStyle: '', globalAlpha: 1 };
  const noop = () => {};
  const ctx = new Proxy({
    drawImage: (image: CanvasImageSource) => { images.push(image); },
    measureText: (text: string) => ({ width: text.length * 6 }),
    createRadialGradient: () => ({ addColorStop: noop }),
    createLinearGradient: () => ({ addColorStop: noop }),
    arc: (_x: number, _y: number, r: number) => { lastRadius = r; },
    fill: () => {
      fills.push({ color: paintState.fillStyle, alpha: paintState.globalAlpha, radius: lastRadius });
    },
    clip: (rule?: string) => { clips.push(rule ?? 'nonzero'); },
  }, {
    get(target, key) { return Reflect.get(target, key) ?? noop; },
    set(target, key, value) {
      if (key === 'fillStyle') paintState.fillStyle = String(value);
      if (key === 'strokeStyle') paintState.strokeStyle = String(value);
      if (key === 'globalAlpha') paintState.globalAlpha = Number(value);
      return Reflect.set(target, key, value);
    },
  }) as unknown as CanvasRenderingContext2D;

  const width = 320;
  const height = 568;
  const stage = computeCourtStageRect(width, height, 'Cplus');
  const telemetry = renderer.render(ctx, frame, pack, width, height, stage, {
    locale: 'en',
    reducedMotion,
    showContactOverlay: false,
    elapsedSec: 4.1,
    ballNameplateGap: false,
    ballNameplateCutout: false,
  });

  return { clips, fills, telemetry, images };
}

describe('F2 near-contact ball-vs-racket readability (canonical optics, no held cutout)', () => {
  const makeSmashFrame = (actorZ: number, ballZ: number, ordinaryCourtFx: boolean): MatchRenderFrame => ({
    source: 'live-practice',
    coordinateMode: 'world-3d',
    framing: 'Cplus',
    phase: 0.48,
    pointIndex: 0,
    strokeIndex: 4,
    shot: 'smash',
    activeActorId: 'alex',
    isHoldingPoint: false,
    visualMode: 'premium-v1',
    continuousPresentation: true,
    wave1Readability: true,
    ...(ordinaryCourtFx ? { ordinaryCourtFx: true as const, ordinaryContactReadability: true as const } : {}),
    contact: {
      actorId: 'alex', shot: 'smash', status: 'approximate', isStrikeEvent: true,
      nativeImpactTimestampRecorded: true, exactImpactMeasured: true, measurementOrigin: 'live-kernel-tick',
      contactPhase: 0.46, kernelContact: { tick: 245, renderTick: 245, x: 0.52, y: 1.92, z: ballZ },
    },
    actors: [{
      id: 'alex',
      identity: 'alex',
      identitySupported: true,
      isHero: true,
      displayName: 'Alex',
      team: 'near',
      handedness: 'right',
      position: { mode: 'world-3d', x: 0.4, z: actorZ, jumpY: 0 },
      action: 'smash',
      actionProgress: 0.48,
      stridePhase: 0,
      strike: { x: 0.52, y: 1.92, z: ballZ, ticksToImpact: 0, madeContact: true },
      equipment: DEFAULT_RIVAL_EQUIPMENT,
    }],
    ball: {
      position: { mode: 'world-3d', x: 0.52, y: 1.92, z: ballZ },
      visible: true,
      trail: [],
      trailColor: '#ffad73',
      squash: 0.9,
    },
    observedCourtMark: {
      kind: 'contact',
      x: 0.52,
      y: 1.92,
      z: ballZ,
      age: 0,
      racketAccent: 'drive',
    },
  });

  it('keeps near-smash ball crisp through the racket face and clipped clear of contact ink on ordinaryCourtFx without changing legacy frames', () => {
    // Case A: ball further net-side than stepped near feet (ballKey < l.depth -> ghostOver path)
    const legacyGhost = renderWithMockCanvas(makeSmashFrame(3.75, 2.8, false));
    const clubhouseGhost = renderWithMockCanvas(makeSmashFrame(3.75, 2.8, true));

    expect(legacyGhost.telemetry?.separationStagePx ?? 999).toBeLessThan(12);
    expect(legacyGhost.clips.includes('evenodd')).toBe(false);
    expect(legacyGhost.fills.some(f => f.color === '#e6f43c' && f.alpha === 0.5)).toBe(true);

    expect(clubhouseGhost.clips).toContain('evenodd');
    expect(clubhouseGhost.fills.some(f => f.color === '#151c27' && f.alpha === 0.92)).toBe(true);
    expect(clubhouseGhost.fills.some(f => f.color === '#e6f43c' && f.alpha === 0.96)).toBe(true);

    // Case B: ball between near body and racket face (ballKey > l.depth && ballKey < l.racketDepth -> between path)
    const legacyBetween = renderWithMockCanvas(makeSmashFrame(2.5, 3.16, false));
    const clubhouseBetween = renderWithMockCanvas(makeSmashFrame(2.5, 3.16, true));

    expect(legacyBetween.fills.some(f => f.color === '#151c27' && f.alpha === 0.92)).toBe(false);
    expect(clubhouseBetween.clips).toContain('evenodd');
    expect(clubhouseBetween.fills.some(f => f.color === '#151c27' && f.alpha === 0.92)).toBe(true);
    expect(clubhouseBetween.fills.some(f => f.color === '#e6f43c' && f.alpha === 0.96)).toBe(true);
  });

  it('keeps title venue frames on the existing depth path despite shared venue FX', () => {
    const frame = makeSmashFrame(2.5, 3.16, true);
    const { ordinaryContactReadability: _ordinary, ...title } = frame;
    const seen = renderWithMockCanvas(title);
    expect(seen.clips).not.toContain('evenodd');
    expect(seen.fills.some(f => f.color === '#e6f43c' && f.alpha === 0.96)).toBe(false);
    const old = renderWithMockCanvas(makeSmashFrame(3.75, 2.8, false));
    const { ordinaryContactReadability: _other, ...titleGhost } = makeSmashFrame(3.75, 2.8, true);
    expect(renderWithMockCanvas(titleGhost).fills.filter(f => f.color === '#e6f43c')).toEqual(old.fills.filter(f => f.color === '#e6f43c'));
  });

  it('does not brighten the neighboring partner racket when the other actor made contact', () => {
    const frame = makeSmashFrame(2.5, 3.16, true);
    const other = { ...frame.actors[0]!, id: 'mateo', identity: 'mateo' as const, isHero: false, displayName: 'Mateo',
      position: { mode: 'world-3d' as const, x: 4, z: 8, jumpY: 0 }, action: 'ready' as const, strike: undefined };
    const actual = { ...frame, activeActorId: other.id, contact: { ...frame.contact!, actorId: other.id },
      actors: [...frame.actors, other] };
    const seen = renderWithMockCanvas(actual);
    expect(seen.clips).toContain('evenodd'); // real contact ink may clear the ball
    expect(seen.fills.some(f => f.color === '#e6f43c' && f.alpha === 0.96)).toBe(false);
  });

  it('checks recorded contact age, provenance and the exact observed strike', () => {
    const frame = makeSmashFrame(2.5, 3.16, true);
    const contact = frame.contact!;
    const mark = frame.observedCourtMark!;
    const kernel = contact.kernelContact!;
    const altered: MatchRenderFrame[] = [
      { ...frame, contact: undefined },
      { ...frame, contact: { ...contact, actorId: 'mateo' } },
      { ...frame, contact: { ...contact, shot: 'serve' } },
      { ...frame, contact: { ...contact, nativeImpactTimestampRecorded: false } },
      { ...frame, contact: { ...contact, measurementOrigin: 'presentation-derived' } },
      { ...frame, contact: { ...contact, kernelContact: { ...kernel, renderTick: 244 } }, observedCourtMark: { ...mark, age: -1 } },
      { ...frame, contact: { ...contact, kernelContact: { ...kernel, renderTick: 248 } }, observedCourtMark: { ...mark, age: 3 } },
      { ...frame, observedCourtMark: { ...mark, x: 0.5 } },
      { ...frame, isHoldingPoint: true },
    ];
    for (const bad of altered) {
      const seen = renderWithMockCanvas(bad);
      expect(seen.clips).not.toContain('evenodd');
      expect(seen.fills.some(f => f.color === '#e6f43c' && f.alpha === 0.96)).toBe(false);
    }
    const validTwoTickFollowthrough = { ...frame, contact: { ...contact, isStrikeEvent: false, exactImpactMeasured: false,
      kernelContact: { ...kernel, renderTick: 247 } }, observedCourtMark: { ...mark, age: 2 } };
    const seen = renderWithMockCanvas(validTwoTickFollowthrough);
    expect(seen.clips).toContain('evenodd');
    expect(seen.fills.some(f => f.color === '#e6f43c' && f.alpha === 0.96)).toBe(true);
  });
});


describe('settled ordinary Live reaction artwork', () => {
  it('renders the approved terminal victory pose, not the opening glass-recovery pose, and uses neutral art when a rival reaction is approximate', () => {
    const pack = mockPack();
    // Production Alex bank has two registered frames: bgGlassScoop, frontCelebrate.
    // Distinct fixture canvases let the real renderer prove which frame it paints.
    const glassScoop = mockSprite(), frontCelebrate = mockSprite(), ready = mockSprite(), pretendStroke = mockSprite();
    const hero = pack.alexByJersey.starter.navy!;
    // mockPack shares common sequences, so give each actor its own immutable bank.
    const heroBank = { ...hero, ready: {...hero.ready, frames:[ready]}, celebrate: {...hero.celebrate, frames:[glassScoop,frontCelebrate]} };
    const rivalBank = { ...pack.mia, ready: {...pack.mia.ready, frames:[ready]},
      celebrate: {...pack.mia.celebrate, frames:[pretendStroke], status:'approximate' as const},
      defeat: {...pack.mia.defeat, frames:[pretendStroke], status:'approximate' as const} };
    const wristbands = new Proxy({}, {get:()=>heroBank});
    const fixture = {...pack, alexByJersey: new Proxy({}, {get:()=>wristbands}) as PadelSpritePack['alexByJersey'], mia:rivalBank, leo:rivalBank};
    const point = new PracticePoint('reach', 3);
    while (!point.result && point.tick < 3600) point.step(null);
    expect(point.result?.winner).toBe('near');
    const replay = JSON.stringify(point.replayData());
    const closure = new PointClosure(point);
    while (!closure.done) closure.step();
    const shown = closure.view();
    const motion = resolveAll(new LocomotionTracker(true,true,true), shown);
    const base = practiceFrame(shown, 1, fixture, [], 'en', motion, [], 'landing', undefined,
      'premium-v1', false, false, true, true, true, true);
    const frame: MatchRenderFrame = {...base, continuousPresentation:true, ordinaryCourtFx:true, ordinaryContactReadability:true};
    expect(frame.actors[0]?.action).toBe('celebrate');
    for (const reduced of [false,true]) {
      const rendered = renderWithMockCanvas(frame, fixture, reduced);
      expect(rendered.images).toContain(frontCelebrate.canvas);
      expect(rendered.images).not.toContain(glassScoop.canvas);
      expect(rendered.images).toContain(ready.canvas);
      expect(rendered.images).not.toContain(pretendStroke.canvas);
    }
    // Legacy/protected presentation keeps the prior selection.
    const legacy = renderWithMockCanvas({...frame, ordinaryContactReadability:undefined}, fixture);
    expect(legacy.images).toContain(glassScoop.canvas);
    expect(legacy.images).toContain(pretendStroke.canvas);
    expect(JSON.stringify(point.replayData())).toBe(replay);
    // A separate fixed scored loss proves that no art announces victory for Alex.
    const loss = new PracticePoint('reach',7);
    while (!loss.result && loss.tick < 600) loss.step(null);
    expect(loss.result?.winner).toBe('far');
    const lossReplay = JSON.stringify(loss.replayData());
    const lossClosure = new PointClosure(loss);
    while (!lossClosure.done) lossClosure.step();
    const lossView = lossClosure.view();
    const lossFrame = practiceFrame(lossView,2,fixture,[],'en',
      resolveAll(new LocomotionTracker(true,true,true), lossView),[],'landing',undefined,
      'premium-v1',false,false,true,true,true,true);
    const defeated = renderWithMockCanvas({...lossFrame, continuousPresentation:true, ordinaryCourtFx:true,
      ordinaryContactReadability:true}, fixture);
    expect(lossFrame.actors[0]?.action).toBe('defeat');
    expect(defeated.images).not.toContain(frontCelebrate.canvas);
    expect(defeated.images).not.toContain(pretendStroke.canvas);
    expect(JSON.stringify(loss.replayData())).toBe(lossReplay);
  });
});
