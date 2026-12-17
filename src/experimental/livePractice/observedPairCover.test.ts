import { describe, expect, it } from 'vitest';
import { observedPairCover } from './observedPairCover';
import { PracticePoint, RACKET_COORDINATION_V1, type PracticeEvent } from './simulation';

describe('grounded partner motion cue', () => {
  const cover: PracticeEvent = { kind:'coverage', tick:16, chaser:'alex', cover:'mateo', target:{ x:1, z:4 } };
  const mateo = { id:'mateo' as const, x:0, z:4, vx:2, vz:0 };
  it('uses only present lateral support motion toward a newly logged near-pair role', () => {
    expect(observedPairCover(17, [cover], [mateo])).toBe('mateo');
    for (const mate of [{ ...mateo, vx:0 }, { ...mateo, vx:-2 }, { ...mateo, x:.8 }]) {
      expect(observedPairCover(17, [cover], [mate])).toBeUndefined();
    }
    expect(observedPairCover(28, [cover], [mateo])).toBeUndefined();
    expect(observedPairCover(17, [cover, { ...cover, tick:17, chaser:'mateo', cover:'alex' }], [mateo])).toBeUndefined();
    expect(observedPairCover(17, [cover, { kind:'whiff', tick:17, actor:'alex', reason:'unreachable' }], [mateo])).toBeUndefined();
  });
  it('reaches the cue in an ordinary deterministic coordination point', () => {
    const point = new PracticePoint('reach', 16, undefined, undefined, 'near', undefined, RACKET_COORDINATION_V1);
    let witnessed = false;
    while (!point.result && point.tick < 900) {
      point.step(null);
      if (observedPairCover(point.tick, point.events, point.athletes)) witnessed = true;
    }
    expect(witnessed).toBe(true);
  });
});
