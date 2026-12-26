import { describe, expect, it } from 'vitest';
import { impactVoice } from '../../adapters/audio/courtSound';
import type { CourtImpact } from '../../adapters/audio/courtImpacts';
import type { PracticeEvent } from '../livePractice/simulation';
import { spatialCourtImpact } from '../livePractice/sportingFeedback';
import { carried, rallyRise, TRAIL, weighImpact, weightOf } from './hitWeight';

const stroke = (speed: number, action = 'forehand', incoming = 8) => ({ kind: 'stroke', tick: 1, actor: 'alex', action, x: 0, y: 1, z: 9, speed, incoming, resolved: speed > 20 ? 'pressure' : 'auto' } as unknown as PracticeEvent);
const wall = (surface: 'floor' | 'glass' | 'net') => ({ kind: 'surface', tick: 2, x: 0, y: 1, z: 9, surface, team: 'near', ...(surface === 'glass' ? { wall: 'rear_near' } : {}) } as unknown as PracticeEvent);
const heard = (events: PracticeEvent[], i = events.length - 1): CourtImpact => weighImpact(spatialCourtImpact(events[i]!, events[i - 1], true, true, true), events, i)!;

describe('the weight of a hit', () => {
  it('has four steps, and only a fast overhead is a smash', () => {
    expect([weightOf(12, 'lob'), weightOf(18, 'forehand'), weightOf(25, 'smash'), weightOf(32, 'smash'), weightOf(30, 'forehand')]).toEqual(['soft', 'plain', 'strong', 'smash', 'strong']);
    expect(TRAIL.soft < TRAIL.plain && TRAIL.plain < TRAIL.strong && TRAIL.strong < TRAIL.smash).toBe(true);
  });

  it('sounds louder with every step, and a smash is a sound of its own', () => {
    const loud = [stroke(12, 'lob'), stroke(18), stroke(25), stroke(32, 'smash')].map(e => impactVoice(heard([e]), true).gain);
    for (let i = 1; i < loud.length; i++) expect(loud[i]! / loud[i - 1]!).toBeGreaterThan(1.25);
    expect(heard([stroke(32, 'smash')]).kind).toBe('smash');
    expect(heard([stroke(32, 'smash', 0)]).kind).not.toBe('smash');
  });

  it('lets glass and floor answer the ball that hit them, weaker after every touch', () => {
    const hard = [stroke(32, 'smash'), wall('floor'), wall('glass')], light = [stroke(12, 'lob'), wall('floor'), wall('glass')];
    expect(carried(hard, 1)).toBe(32); expect(carried(hard, 2)).toBeLessThan(32); expect(carried([wall('glass')], 0)).toBe(0);
    expect(impactVoice(heard(hard), true).gain / impactVoice(heard(light), true).gain).toBeGreaterThan(1.7);
  });

  it('never repeats a stroke exactly, and leaves every other route as it was', () => {
    const c = heard([stroke(18)]);
    expect(impactVoice(c, true, 0).rate).not.toBe(impactVoice(c, true, 1).rate);
    expect(impactVoice({ kind: 'racket', strength: .5 }, false, 3)).toEqual({ rate: .88 + .5 * .22, gain: .075 * (.55 + .5 * .45) });
  });

  it('raises the hall three times in a long rally', () => {
    expect([11, 12, 13, 18, 24, 30].map(rallyRise)).toEqual([0, 1, 0, 2, 3, 0]);
  });
});
