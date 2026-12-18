import { describe, expect, it } from 'vitest';
import { practiceFrame } from './practiceFrame';
import { LocomotionTracker, resolveAll } from './locomotion';
import { PracticePoint } from './simulation';
import type { PadelSpritePack } from '../integratedMatch/spriteAtlas';

const stubBank = new Proxy({}, {
  get: () => ({ frames: [], status: 'registered', contactProgress: 0.46, wristArcRad: 0.1 }),
});
const stubPack = {
  ready: true,
  alexByJersey: { starter: { navy: stubBank } },
  mateo: stubBank,
  mia: stubBank,
  leo: stubBank,
  nora: stubBank,
  sam: stubBank,
} as unknown as PadelSpritePack;

describe('Stage 3 settled-point athletic celebration & defeat poses', () => {
  it('assigns celebrate to winning pair and defeat to losing pair after a real scored rally point', () => {
    const point = new PracticePoint('reach');
    for (let i = 0; i < 600 && !point.result; i++) point.step(null);
    expect(point.result).toBeDefined();
    expect(point.result!.reason).not.toBe('service_fault');
    for (const a of point.athletes) a.stroke = null;
    const tracker = new LocomotionTracker(true, true, true);

    const frame = practiceFrame(point, 1, stubPack, [], 'en', resolveAll(tracker, point), [], 'landing', undefined, 'premium-v1');
    const winner = point.result!.winner;
    for (const actor of frame.actors) {
      expect(actor.action).toBe(actor.team === winner ? 'celebrate' : 'defeat');
    }
  });

  it('does not trigger celebration poses on a service fault', () => {
    const point = new PracticePoint('reach');
    for (let i = 0; i < 90 && point.ready; i++) point.step(null);
    for (const a of point.athletes) a.stroke = null;
    point.result = { winner: 'far', reason: 'service_fault' };
    const tracker = new LocomotionTracker(true, true, true);

    const frame = practiceFrame(point, 1, stubPack, [], 'en', resolveAll(tracker, point), [], 'landing', undefined, 'premium-v1');
    expect(frame.actors.every((a) => a.action !== 'celebrate' && a.action !== 'defeat')).toBe(true);
  });
});
