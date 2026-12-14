import { describe, expect, it } from 'vitest';
import type { MatchRenderFrame } from '../integratedMatch/PadelMatchRenderer';
import { courtFeel, courtFeelEnabled, courtTone } from './courtFeel';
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
  it('leaves the path alone and reduces optional motion', () => {
    const point = { tick: 4, events: [hard] };
    expect(courtFeel(frame, point, 'path', false).ball).toBe(frame.ball);
    const reduced = courtFeel(frame, point, 'landing', true);
    expect(reduced.glass).toBeUndefined();
    expect(reduced.impactBurst).toBeUndefined();
    expect(reduced.ball.trail).toHaveLength(4);
    expect(frame.ball.trail).toHaveLength(11);
  });
  it('does not play a point jingle for first faults in actual seeded play', () => {
    const faults = new Set<number>();
    for (const attempt of [1, 2] as const) {
      for (let seed = 1; seed < 100 && !faults.has(attempt); seed++) {
        const p = new PracticePoint('serve', seed, undefined, {}, 'near', { server: 'alex', deuce: true, attempt });
        for (let i = 0; i < 450 && !p.result; i++) p.step(null);
        const point = p.events.find(e => e.kind === 'point');
        if (point?.reason !== 'service_fault') continue;
        expect(courtTone(point, p.serve?.attempt)).toBe(attempt === 1 ? undefined : 'point_loss');
        faults.add(attempt);
      }
    }
    expect(faults.size).toBe(2);
  });
});
