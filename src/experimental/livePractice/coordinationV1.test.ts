import { describe, expect, it } from 'vitest';
import { stageSetup } from './careerSetup';
import { physicalAxisV1, physicalBuildsV1 } from './physicalV1';
import { isCapability, isCoordination, isPreparation, PracticePoint, RACKET_CAPABILITY_V1, RACKET_COORDINATION_V1, replayPoint, type RacketVersion } from './simulation';

// Wave IV.A2: wrong-way glass recovery (14 ticks, intensity 1, seed 16), early hero with stage Agility only.
const builds = (stage: 'early' | 'intermediate' | 'advanced') => {
  const base = physicalBuildsV1(stageSetup('early').setup);
  return { ...base, alex: { ...base.alex!, agility: physicalAxisV1(stageSetup(stage).setup.athletes[0].effective.agility) } };
};
function firstReturn(stage: 'early' | 'intermediate' | 'advanced', version: RacketVersion, delay = 14, intensity = 1) {
  const p = new PracticePoint('glass', 16, undefined, builds(stage), 'near', undefined, version);
  while (!p.result && p.tick < 240 && !p.events.some(e => e.kind === 'stroke')) { const t = p.tick + 1; p.step(t >= 73 && t < 73 + delay ? { x: intensity, z: 0 } : null); }
  const e = p.events.find(x => x.kind === 'stroke');
  return { actor: e?.kind === 'stroke' ? e.actor : undefined, p };
}
describe('Wave IV.A2 coordination v1', () => {
  it('is a capability-compatible preparation version', () => {
    expect(isCoordination(RACKET_COORDINATION_V1)).toBe(true);
    expect(isCoordination(RACKET_CAPABILITY_V1)).toBe(false);
    expect(isCapability(RACKET_COORDINATION_V1) && isPreparation(RACKET_COORDINATION_V1)).toBe(true);
  });
  it('keeps the capability-v1 behaviour byte-identical when not selected (wrong-way seed 16)', () => {
    expect(firstReturn('intermediate', RACKET_CAPABILITY_V1).actor).toBeUndefined();
    expect(firstReturn('advanced', RACKET_CAPABILITY_V1).actor).toBeUndefined();
  });
  it('keeps working the nearest-to-reachable ball instead of abandoning it for the last probe sample', () => {
    expect(firstReturn('intermediate', RACKET_COORDINATION_V1).actor).toBe('alex');
    expect(firstReturn('advanced', RACKET_COORDINATION_V1).actor).toBe('alex');
    expect(['alex', 'mateo']).toContain(firstReturn('early', RACKET_COORDINATION_V1).actor);
  });
  it('replays deterministically from recorded inputs', () => {
    const { p } = firstReturn('advanced', RACKET_COORDINATION_V1);
    const q = replayPoint(JSON.parse(JSON.stringify(p.replayData())));
    expect(q.replayData()).toEqual(p.replayData());
    expect(q.athletes).toEqual(p.athletes);
  });
  it('does not switch the chaser more than before while Auto plays full points', () => {
    const count = (v: RacketVersion) => {
      let n = 0;
      for (let i = 0; i < 12; i++) {
        const p = new PracticePoint('reach', 16 + i * 7919, undefined, physicalBuildsV1(stageSetup('intermediate').setup), 'near', undefined, v);
        while (!p.result && p.tick < 900) p.step(null);
        let last = '';
        for (const e of p.events) { if (e.kind === 'stroke') last = ''; else if (e.kind === 'coverage') { if (last && e.chaser !== last) n++; last = e.chaser; } }
      }
      return n;
    };
    expect(count(RACKET_COORDINATION_V1)).toBeLessThanOrEqual(count(RACKET_CAPABILITY_V1));
  });
});
