import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ActionSequence, ProcessedSprite } from './spriteAtlas';
import { meetingPoses, chooseMeeting, mirrored, racketSide, turnedForStroke, wristRange } from './strokePoses';

const sprite = (handX: number) => ({ canvas: { width: 100, height: 200 }, width: 100, height: 200, anchorX: 40, anchorY: 200, handX, handY: 80, racketAngle: .5 }) as unknown as ProcessedSprite;
const sequence = (...frames: ProcessedSprite[]) => ({ frames, contactProgress: .5 }) as unknown as ActionSequence;

describe('painted poses that meet the ball', () => {
  beforeEach(() => vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => ({ translate() {}, scale() {}, drawImage() {} }) }) }));
  afterEach(() => vi.unstubAllGlobals());

  it('mirrors the figure together with its hand and racket, once per painting', () => {
    const right = sprite(90), left = mirrored(right);
    expect([racketSide(right), racketSide(left)]).toEqual([1, -1]);
    expect(left.handX - left.anchorX).toBe(-(right.handX - right.anchorX));
    expect(left.racketAngle).toBe(-.5);
    expect(mirrored(right)).toBe(left);
  });

  it('offers every ground stroke on both sides and prefers the recorded one', () => {
    const own = sprite(90), other = sprite(70), poses = meetingPoses({ forehand: sequence(own), backhand: sequence(other) }, 'forehand', false);
    expect(poses).toHaveLength(4);
    expect(poses[0]).toEqual({ sprite: own, mirrored: false, own: true, cost: 0 });
    expect(Math.min(...poses.slice(1).map(p => p.cost))).toBeGreaterThan(0);
  });

  it('meets an overhead with a raised arm unless that is far from the ball', () => {
    const raised = sprite(90), poses = meetingPoses({ smash: sequence(raised), forehand: sequence(sprite(70)) }, 'smash', true);
    const cost = (own: boolean) => Math.min(...poses.filter(p => (p.sprite === raised) === own).map(p => p.cost));
    expect(poses.filter(p => p.cost >= 12)).toHaveLength(2);
    expect(cost(true)).toBe(0);
  });

  it('turns to the side the ball comes to', () => {
    const side = sprite(90), ready = sprite(80);
    expect(racketSide(turnedForStroke(side, ready, true, 1))).toBe(1);
    expect(racketSide(turnedForStroke(side, ready, true, -1))).toBe(-1);
  });

  it('walks to the ball instead of folding the wrist', () => {
    const own = sprite(90), poses = meetingPoses({ forehand: sequence(own) }, 'forehand', false), sweet = { x: 0, y: -40 };
    const meet = (x: number, y: number) => chooseMeeting(poses, { ball: { x, y }, metre: { x: 60, z: 30 }, maxStep: 1, size: () => 1, sweet })!;
    expect(wristRange(own).max - wristRange(own).min).toBeLessThan(2.5);
    expect(meet(160, -120).stepX).toBeGreaterThan(.5);
    expect(meet(-160, -120).mirrored).toBe(true);
    expect(meet(60, -40).bend).toBeGreaterThan(0);
    expect(Math.hypot(meet(900, 0).stepX, meet(900, 0).stepZ)).toBeCloseTo(1);
  });
});
