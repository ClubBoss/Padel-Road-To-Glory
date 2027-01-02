import { describe, expect, it } from 'vitest';
import { buildCourtImpulses } from '../../adapters/audio/courtImpacts';
import { alphaRacketHaptic, baselineTone, courtImpact, FootstepTracker, racketHaptic, spatialCourtImpact } from './sportingFeedback';
import { advanceBall, type Ball } from './ball';
import { PracticePoint, SCENARIOS, type PracticeEvent } from './simulation';

describe('sporting audio comparison', () => {
  it('maps the same kernel ticks to bounded material cues without changing the point', () => {
    const challenger = new Set<string>();
    const baseline = new Set<string>();
    for (const scenario of SCENARIOS) {
      for (const seed of [8, 16, 112, 239, 347, 587, 837]) {
        const point = new PracticePoint(scenario, seed);
        const steps = new FootstepTracker();
        for (let i = 0; i < 3600 && !point.result; i += 1) {
          point.step(null);
          if (!point.ready && !point.result && steps.step(point.athletes[0]!)) challenger.add('step');
        }
        const events = JSON.stringify(point.events);
        for (const event of point.events) {
          const cue = courtImpact(event);
          const tone = baselineTone(event);
          const haptic = racketHaptic(event);
          if (cue) {
            challenger.add(cue.kind);
            expect(cue.strength).toBeGreaterThanOrEqual(0);
            expect(cue.strength).toBeLessThanOrEqual(1);
          }
          if (tone) baseline.add(tone);
          if (haptic) expect(event).toMatchObject({ kind: 'stroke', actor: 'alex' });
        }
        expect(JSON.stringify(point.events)).toBe(events);
        expect(point.result).toBeDefined();
      }
    }
    expect(challenger).toEqual(new Set(['racket', 'hard_racket', 'soft_racket', 'glass', 'turf', 'net', 'step']));
    expect(baseline).toEqual(new Set(['racket', 'smash', 'lob', 'glass', 'point_win', 'point_loss']));
  });

  it('maps only the serve stroke, keeps mesh silent, and preserves point-tone cues', () => {
    const events: PracticeEvent[] = [
      { kind: 'serve', tick: 1, actor: 'alex', attempt: 1, deuce: true, x: 2, y: 0.42, z: 6, speed: 16 },
      { kind: 'surface', tick: 2, surface: 'mesh', team: 'near', x: 5, y: 2, z: 7 },
      { kind: 'point', tick: 2, winner: 'far', reason: 'own_mesh' },
    ];
    expect(events.map(courtImpact)).toEqual([undefined, undefined, undefined]);
    expect(events.map(baselineTone)).toEqual([undefined, undefined, 'point_loss']);
  });

  it('locates real materials without widening sound beyond the court or adding point and serve-marker effects', () => {
    const glass: PracticeEvent = { kind:'surface',tick:2,surface:'glass',team:'near',x:-5,y:1,z:2,wall:'side_left' };
    expect(spatialCourtImpact(glass)).toEqual({ ...courtImpact(glass), pan:-0.44 });
    expect(spatialCourtImpact({ ...glass, x:99, wall:'side_right' })?.pan).toBe(0.44);
    expect(spatialCourtImpact({ ...glass, x:0 })?.pan).toBe(0);
    expect(spatialCourtImpact({ ...glass, x:NaN })).toEqual(courtImpact(glass));
    expect(spatialCourtImpact({ ...glass, surface:'mesh' })).toBeUndefined();
    expect(spatialCourtImpact({kind:'serve',tick:1,actor:'alex',attempt:1,deuce:true,x:2,y:.42,z:6,speed:16})).toBeUndefined();
    expect(spatialCourtImpact({kind:'point',tick:3,winner:'near',reason:'second_bounce'})).toBeUndefined();
  });

  it('attenuates the far court without changing the material or speed cue', () => {
    const bounce: PracticeEvent = { kind: 'surface', tick: 2, surface: 'floor', team: 'near', x: 2, y: 0, z: 10 };
    const near = spatialCourtImpact(bounce, undefined, true);
    const far = spatialCourtImpact({ ...bounce, team: 'far', z: -10 }, undefined, true);
    expect(near).toMatchObject({ kind: 'turf', strength: 0.65, distanceGain: 1 });
    expect(far).toEqual({ ...near, distanceGain: 0.72 });
    expect(spatialCourtImpact(bounce)?.distanceGain).toBeUndefined();
  });

  it('renders a real service as one softer court contact, never a pre-serve or duplicate cue', () => {
    const serve: PracticeEvent = { kind: 'serve', tick: 10, actor: 'alex', attempt: 1, deuce: true, x: 2, y: .42, z: 6, speed: 24 };
    const stroke: PracticeEvent = { kind: 'stroke', tick: 10, actor: 'alex', action: 'forehand', x: 2, y: .42, z: 6,
      speed: 24, reach: 0, offGlass: false, stretch: 0, incoming: 0 };
    expect(spatialCourtImpact(serve)).toBeUndefined();
    expect(spatialCourtImpact(stroke, serve)).toEqual({ ...courtImpact(stroke), kind: 'soft_racket', pan: expect.closeTo(.176) });
    expect(spatialCourtImpact({ ...stroke, tick: 11 }, serve)?.kind).toBe('hard_racket');
    expect(spatialCourtImpact({ ...stroke, actor: 'mateo' }, serve)?.kind).toBe('hard_racket');
    expect(spatialCourtImpact({ ...stroke, actor: 'mia', x: -2 }, { ...serve, actor: 'mia', attempt: 2 })?.kind).toBe('soft_racket');
    expect(courtImpact(stroke)?.kind).toBe('hard_racket');
  });

  it('gives one understated voice to actual paired service events on both sides and attempts', () => {
    for (const server of ['alex', 'mia'] as const) for (const attempt of [1, 2] as const) {
      const point = new PracticePoint('serve', 8, undefined, {}, 'near', { server, deuce: true, attempt });
      for (let frame = 0; frame < 480 && !point.events.some(event => event.kind === 'serve'); frame++) point.step(null);
      const i = point.events.findIndex(event => event.kind === 'serve');
      expect(i).toBeGreaterThanOrEqual(0);
      const [serve, stroke] = point.events.slice(i, i + 2);
      expect(serve).toMatchObject({ kind: 'serve', actor: server, attempt });
      expect(stroke).toMatchObject({ kind: 'stroke', actor: server, tick: serve.tick });
      expect(spatialCourtImpact(serve)).toBeUndefined();
      expect(spatialCourtImpact(stroke, serve)?.kind).toBe('soft_racket');
      expect(spatialCourtImpact(stroke)?.kind).toBe(courtImpact(stroke)?.kind);
    }
  });

  it('derives a footstep from displacement and clears distance on a stop or reset', () => {
    const tracker = new FootstepTracker();
    const moving = { x: 0, z: 0, vx: 3, vz: 0 };
    expect(tracker.step(moving)).toBeUndefined();
    for (let i = 0; i < 9; i += 1) expect(tracker.step(moving)).toBeUndefined();
    expect(tracker.step({ ...moving, x: 0.61 })).toBeUndefined();
    expect(tracker.step({ ...moving, x: 0.63, vx: 0 })).toBeUndefined();
    expect(tracker.step({ ...moving, x: 1.25 })).toMatchObject({ kind: 'step' });
    tracker.reset();
    expect(tracker.step({ ...moving, x: 2 })).toBeUndefined();
  });

  it('builds a deterministic, zero-edge impulse bank within 96 KB of mono PCM', () => {
    const first = buildCourtImpulses();
    const second = buildCourtImpulses();
    let bytes = 0;
    for (const [kind, pcm] of first) {
      bytes += pcm.byteLength;
      expect(Math.abs(pcm[0]!)).toBe(0);
      expect(Math.abs(pcm[pcm.length - 1]!)).toBe(0);
      expect(pcm.every(sample => Number.isFinite(sample) && Math.abs(sample) <= 1)).toBe(true);
      expect(pcm).toEqual(second.get(kind));
    }
    // 64 KB before the smash got a sound of its own (26 Dec 2026).
    expect(bytes).toBeLessThan(96 * 1024);
  });
});

it('recognizes kernel fence cues on rebound and terminal contacts only under the opted-in audio presentation', () => {
  for (const [x, hitter] of [[-4.6, 'near'], [4.6, 'near']] as const) {
    for (const bounced of [false, true]) {
      const ball: Ball = { x, y: 1.25, z: 3, vx: Math.sign(x) * 12, vy: 0, vz: 0,
        hitter: bounced ? 'far' : hitter, bounced, offGlass: false };
      const emitted: PracticeEvent[] = [];
      const result = advanceBall(ball, .045, contact => emitted.push({ kind: 'surface', tick: 20, ...contact }));
      expect(emitted).toHaveLength(1);
      expect(emitted[0]).toMatchObject({ surface: 'mesh' });
      const event = emitted[0]!;
      expect(spatialCourtImpact(event)).toBeUndefined();
      expect(spatialCourtImpact(event, undefined, true, true, true)).toMatchObject({
        kind: 'mesh', strength: .6, pan: expect.closeTo(.44 * Math.sign(x), 2), distanceGain: expect.any(Number),
      });
      expect(baselineTone(event)).toBeUndefined();
      if (bounced) {
        expect(result).toBeUndefined();
        expect(Math.sign(ball.vx)).toBe(-Math.sign(x));
      } else {
        expect(result).toEqual({ winner: 'far', reason: 'own_mesh' });
        if (!result) throw new Error('Expected terminal fence contact');
        const terminal = { kind: 'point', tick: 20, ...result } as const;
        expect(baselineTone(terminal)).toBe('point_loss');
        expect(spatialCourtImpact(terminal, event, true, true, true)).toBeUndefined();
      }
    }
  }
  const ball:Ball = { x: 4.6, y: 3.7, z: 3, vx: 12, vy: 0, vz: 0, hitter: 'near', bounced:false, offGlass:false };
  const emitted: PracticeEvent[] = [];
  expect(advanceBall(ball, .045, contact => emitted.push({kind:'surface', tick:20, ...contact})))
    .toEqual({winner:'far',reason:'out'});
  expect(emitted[0]).toMatchObject({surface:'out'});
  expect(spatialCourtImpact(emitted[0]!, undefined, true, true, true)).toBeUndefined();
});

it('Alpha haptics are independent of audio, own-contact only and never replayed in a hidden or accelerated frame', () => {
  const serve: PracticeEvent = { kind: 'serve', tick: 10, actor: 'alex', attempt: 1, deuce: true, x: 2, y: .42, z: 6, speed: 24 };
  const hit: PracticeEvent = { kind: 'stroke', tick: 10, actor: 'alex', action: 'forehand', x: 2, y: .42, z: 6,
    speed: 19, reach: 0, offGlass: false, stretch: 0, incoming: 0 };
  const state = { enabled: true, speed: 1, rushing: false, hidden: false };
  expect(alphaRacketHaptic(hit, state)).toBe(10);
  expect(alphaRacketHaptic({ ...hit, speed: 24 }, state)).toEqual([18, 30, 12]);
  expect(alphaRacketHaptic(serve, state)).toBeUndefined();
  for (const actor of ['mateo', 'mia', 'leo'] as const) expect(alphaRacketHaptic({ ...hit, actor }, state)).toBeUndefined();
  for (const blocked of [{ enabled: false }, { speed: 2 }, { speed: 3 }, { rushing: true }, { hidden: true }]) {
    expect(alphaRacketHaptic(hit, { ...state, ...blocked })).toBeUndefined();
  }
});
