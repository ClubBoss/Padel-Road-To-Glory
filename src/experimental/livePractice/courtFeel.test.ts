import { describe, expect, it } from 'vitest';
import type { MatchRenderFrame } from '../integratedMatch/PadelMatchRenderer';
import { continuousCourtPresentationEnabled, ballOnsetContrastEnabled, courtFeel, courtFeelEnabled, courtTone, observedCourtMark, wave1CourtReadabilityEnabled } from './courtFeel';
import { baselineTone, courtImpact, spatialCourtImpact } from './sportingFeedback';
import { PracticePoint, type PracticeEvent } from './simulation';

const frame = {
  ball: { trail: Array.from({ length: 11 }, (_, x) => ({ x })), trailColor: '#a1ead6' },
  impactBurst: { progress: 0.2, strength: 1 }, glass: { active: true },
  aimPreview: { target: { x: -1, z: 4 } },
} as unknown as MatchRenderFrame;
const hard: PracticeEvent = { kind: 'stroke', tick: 3, actor: 'alex', action: 'smash', x: 3, y: 2.2, z: 4,
  reach: 0.45, stretch: 0.5, speed: 25, incoming: 9, offGlass: false };
const glass: PracticeEvent = { kind: 'surface', tick: 5, x: 3, y: 1, z: 10, surface: 'glass', wall: 'rear_near', team: 'near' };

describe('private court feedback', () => {
  it('requires a disposable playtest plus both flags', () => {
    for (const playtest of [true, false, undefined]) for (const beta of [0, 1]) for (const finish of [0, 1]) {
      expect(courtFeelEnabled(playtest, new URLSearchParams({ beta: String(beta), finish: String(finish) })))
        .toBe(Boolean(playtest && beta && finish));
    }
  });
  it('only accents measured pace and stretched glass returns, never a pressure request alone or after a surface', () => {
    const draw = (...events: PracticeEvent[]) => courtFeel(frame, { tick: 6, events }, 'landing', false);
    expect(draw(hard).ball.trailColor).toBe('#ff9957');
    expect(draw(hard, glass).ball.trailColor).toBe('#fff3a6');
    expect(draw({ ...hard, speed: 11, requested: 'pressure', resolved: 'pressure' }).impactBurst?.strength).toBe(0.4);
    expect(draw({ ...hard, speed: 11, offGlass: true, stretch: 0.9 }).ball.trailColor).toBe('#80eaff');
    expect(draw({ ...hard, incoming: 0 }).impactBurst).toBeUndefined();
    expect(draw(hard).aimPreview).toBe(frame.aimPreview);
    expect(courtTone({ ...hard, speed: 11, resolved: 'pressure' })).toBe('racket');
    expect(courtTone(hard)).toBe('smash');
    expect(courtTone(glass)).toBe('glass');
  });
  it('colors only a committed lob and keeps reduced motion neutral', () => {
    const premium = { ...frame, visualMode: 'premium-v1' as const };
    const draw = (action: 'lob' | 'forehand', reduced = false) => courtFeel(premium, {
      tick: 4, events: [{ ...hard, action, speed: 10, requested: 'finesse' }],
    }, 'landing', reduced, true, true);
    expect(draw('lob').ball.trailColor).toBe('#b8f0ff');
    expect(draw('forehand').ball.trailColor).toBe('#fff3a6');
    expect(draw('lob', true).ball.trailColor).toBe('#fff3a6');
  });
  it('accentuates only the actual shortened Soft Angle flight and preserves its contact in reduced motion', () => {
    const premium = { ...frame, visualMode: 'premium-v1' as const };
    const volley: PracticeEvent = { ...hard, action: 'volley_fh', speed: 12, softAngle: { fromDepth: 3.1, toDepth: 2.5 } };
    const draw = (events: PracticeEvent[], reduced = false, continuous = true, guide: 'landing' | 'path' = 'landing') =>
      courtFeel(premium, { tick: 6, events }, guide, reduced, true, continuous);
    expect(draw([volley]).observedCourtMark?.softAngleContact).toBe(true);
    expect(draw([volley]).ball.trailColor).toBe('#a8f1da');
    expect(draw([volley]).ball.trail).toHaveLength(7);
    expect(draw([volley], true).observedCourtMark?.softAngleContact).toBe(true);
    expect(draw([volley], true).ball.trailColor).toBe('#fff3a6');
    expect(draw([volley], false, true, 'path').aimPreview).toBe(premium.aimPreview);
    expect(draw([volley], false, true, 'path').ball).toBe(premium.ball);
    for (const rejected of [draw([hard]), draw([volley, glass]), draw([{ ...volley, actor: 'mateo' }]),
      draw([{ ...volley, softAngle: { fromDepth: 2.5, toDepth: 2.5 } }]), draw([volley], false, false)]) {
      expect(rejected.observedCourtMark?.softAngleContact).toBeUndefined();
      expect(rejected.ball.trailColor).not.toBe('#a8f1da');
    }
  });
  it('aligns visual and material accents with the recorded return and ends them at the next surface', () => {
    const premium = { ...frame, visualMode: 'premium-v1' as const };
    const draw = (events: PracticeEvent[], reduced = false) =>
      courtFeel(premium, { tick: 6, events }, 'off', reduced, true, true, false, true);
    const touch = { ...hard, action: 'lob', speed: 15 } as const;
    const recovery = { ...hard, action: 'glass_recover_fh', offGlass: true, speed: 18 } as const;
    const request = { ...hard, action: 'forehand', requested: 'pressure', speed: 17 } as const;
    expect(draw([hard]).observedCourtMark?.racketAccent).toBe('drive');
    expect(draw([touch]).ball).toMatchObject({ trailColor: '#a8f1da', trail: Array.from({length: 6}, (_, x) => ({x})) });
    expect(spatialCourtImpact(touch, undefined, true, true)?.kind).toBe('soft_racket');
    expect(draw([recovery], true).observedCourtMark?.racketAccent).toBe('recovery');
    expect(draw([recovery], true).ball.trailColor).toBe('#fff3a6');
    expect(spatialCourtImpact(recovery, undefined, true, true)?.kind).toBe('racket');
    expect(draw([request]).observedCourtMark?.racketAccent).toBeUndefined();
    expect(draw([{ ...hard, incoming: 0 }]).observedCourtMark?.racketAccent).toBeUndefined();
    expect(draw([hard, glass]).observedCourtMark?.racketAccent).toBeUndefined();
    expect(draw([hard, glass]).ball.trailColor).toBe('#fff3a6');
  });
  it('leaves the path alone and reduces optional motion', () => {
    const point = { tick: 4, events: [hard] };
    expect(courtFeel(frame, point, 'path', false).ball).toBe(frame.ball);
    const reduced = courtFeel(frame, point, 'landing', true);
    expect(reduced.glass).toBeUndefined();
    expect(reduced.impactBurst).toBeUndefined();
    expect(reduced.ball.trail).toHaveLength(4);
    expect(frame.ball.trail).toHaveLength(11);
  });
  it('enables Wave 1 art only under the full eligible private flag chain', () => {
    const chain = new URLSearchParams('finish=1&beta=1&living=1&integrity=1&legacies=1&convergence=1&closure=1&experience=1&quickwins=1&premium2=1&complete=1&grand=1&floors=1&wave1=1');
    expect(wave1CourtReadabilityEnabled(true, chain)).toBe(true);
    expect(continuousCourtPresentationEnabled(true, chain)).toBe(false);
    chain.set('continuous', '1');
    expect(continuousCourtPresentationEnabled(true, chain)).toBe(true);
    expect(continuousCourtPresentationEnabled(false, chain)).toBe(false);
    chain.delete('continuous');
    expect(wave1CourtReadabilityEnabled(false, chain)).toBe(false);
    for (const flag of chain.keys()) {
      const missing = new URLSearchParams(chain);
      missing.delete(flag);
      expect(wave1CourtReadabilityEnabled(true, missing)).toBe(false);
      missing.set('continuous', '1');
      expect(continuousCourtPresentationEnabled(true, missing)).toBe(false);
    }
  });
  it('keeps only an actual contact, floor or glass mark with or without motion, never a preview', () => {
    const floor: PracticeEvent = { kind:'surface', tick:7, x:2, y:.033, z:-4, surface:'floor', team:'far' };
    const whiff: PracticeEvent = { kind:'whiff', tick:8, actor:'alex', reason:'unreachable' };
    expect(observedCourtMark({tick:4,events:[hard]})).toEqual({kind:'contact', x:3, y:2.2, z:4, age:1});
    expect(observedCourtMark({tick:7,events:[hard,glass,floor]})).toEqual({kind:'bounce',x:2,y:0,z:-4,age:0});
    expect(observedCourtMark({tick:6,events:[hard,glass]})).toMatchObject({kind:'glass',age:1,sidePlane:false});
    expect(observedCourtMark({tick:8,events:[hard,floor,whiff]})).toBeUndefined();
    expect(observedCourtMark({tick:17,events:[hard]})).toBeUndefined();
    expect(observedCourtMark({tick:2,events:[hard]})).toBeUndefined();
    const point = {tick:7,events:[hard,floor]};
    for (const reduced of [true, false]) {
      const latest = courtFeel(frame, point, 'path', reduced, true);
      expect(latest.observedCourtMark).toMatchObject({kind:'bounce'});
      expect(latest.impactBurst).toBeUndefined();
      expect(latest.ball).toBe(frame.ball);
      expect(latest.aimPreview).toBe(frame.aimPreview);
    }
  });
  it('tags only the first four ticks of an observed ordinary groundstroke on the opted-in career route', () => {
    const flag = new URLSearchParams('courtBallOnset1=1');
    expect(ballOnsetContrastEnabled(flag, '/playtest', true)).toBe(true);
    expect(ballOnsetContrastEnabled(flag, '/playtest', false)).toBe(false);
    expect(ballOnsetContrastEnabled(flag, '/practice/live', true)).toBe(false);
    expect(ballOnsetContrastEnabled(new URLSearchParams(), '/playtest', true)).toBe(false);
    const fh = { ...hard, action: 'forehand' as const };
    const whiff: PracticeEvent = { kind: 'whiff', tick: 5, actor: 'alex', reason: 'unreachable' };
    const draw = (tick: number, events: PracticeEvent[], opt = true, continuous = true) =>
      courtFeel(frame, { tick, events }, 'path', false, true, continuous, opt);
    for (const [tick, events] of [[3,[fh]],[6,[{ ...fh, action: 'backhand' }]]] as [number, PracticeEvent[]][]) {
      const presented = draw(tick, events);
      expect(presented.observedCourtMark?.groundOnsetContrast).toBe(true);
      expect(presented.ball).toBe(frame.ball);
      expect(presented.aimPreview).toBe(frame.aimPreview);
    }
    for (const candidate of [draw(7,[fh]), draw(2,[fh]), draw(5,[fh,glass]), draw(5,[fh,whiff]),
      draw(3,[{ ...fh, incoming: 0 }]), draw(3,[{ ...fh, offGlass: true }]), draw(3,[hard]), draw(3,[fh],false),
      draw(3,[fh],true,false)]) expect(candidate.observedCourtMark?.groundOnsetContrast).toBeUndefined();
  });
  it.each(['alex', 'mia'] as const)('scores only double faults in both tone paths: %s serves', server => {
    const faults = new Set<number>();
    for (const attempt of [1, 2] as const) {
      for (let seed = 1; seed < 100 && !faults.has(attempt); seed++) {
        const p = new PracticePoint('serve', seed, undefined, {}, 'near', { server, deuce: true, attempt });
        for (let i = 0; i < 450 && !p.result; i++) p.step(null);
        const point = p.events.find(e => e.kind === 'point');
        if (point?.reason !== 'service_fault') continue;
        const outcome = server === 'alex' ? 'point_loss' : 'point_win';
        expect(courtImpact(point)).toBeUndefined();
        for (const tone of [baselineTone, courtTone]) {
          expect(tone(point, p.serve?.attempt)).toBe(attempt === 1 ? undefined : outcome);
          expect(tone(point)).toBe(outcome);
          expect(tone({ ...point, reason: 'second_bounce' }, 1)).toBe(outcome);
        }
        faults.add(attempt);
      }
    }
    expect(faults.size).toBe(2);
  });
  it('preserves a close-succession glass rebound alongside an immediate racket contact without masking either', () => {
    const offGlassStroke: PracticeEvent = {
      kind: 'stroke', tick: 10, actor: 'alex', action: 'forehand', x: 1, y: 1, z: 8,
      reach: 1.5, speed: 20, incoming: 16, stretch: 0.4, offGlass: true,
    };
    const glassHit: PracticeEvent = {
      kind: 'surface', surface: 'glass', wall: 'rear_near', team: 'near', tick: 5, x: 1.2, y: 1.1, z: 9.8,
    };
    const presented = courtFeel(
      { ...frame, visualMode: 'premium-v1' },
      { tick: 12, events: [glassHit, offGlassStroke] },
      'landing', false, true, true,
    );
    expect(presented.observedCourtMark?.kind).toBe('contact');
    expect(presented.secondaryCourtMark?.kind).toBe('glass');
    expect(presented.secondaryCourtMark?.age).toBe(7);
  });
});

it('keeps a real continuing net tape hit legible without motion or implying a terminal net fault', () => {
  const enhanced = { ...frame, visualMode:'premium-v1' as const };
  const tape: PracticeEvent = {kind:'surface',surface:'net',team:'near',tick:6,x:0,y:0.9,z:0};
  const draw = (events: PracticeEvent[], continuous = true, holding = false) =>
    courtFeel({...enhanced,isHoldingPoint:holding}, {tick:7,events}, 'landing', true, true, continuous);
  expect(draw([hard,tape]).observedCourtMark).toMatchObject({kind:'net', x:0, z:0, age:1});
  expect(draw([hard,tape],false).observedCourtMark).toBeUndefined();
  expect(draw([hard,tape],true,true).observedCourtMark).toBeUndefined();
  expect(draw([hard,{...tape,y:0.7}]).observedCourtMark).toBeUndefined();
  expect(draw([hard,{...tape,y:0.95}]).observedCourtMark).toBeUndefined();
  expect(draw([hard,tape,{kind:'point',tick:6,reason:'net',winner:'far'}]).observedCourtMark).toBeUndefined();
});
