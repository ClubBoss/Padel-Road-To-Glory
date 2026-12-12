import { describe, expect, it } from 'vitest';
import { PracticePoint, RACKET_CAPABILITY_V1, RACKET_DOUBLES_V1, reachOf, replayPoint, type RacketVersion } from './simulation';
import { stageSetup, STAGE_IDS } from './careerSetup';
import { physicalBuildsV1, physicalAxisV1 } from './physicalV1';

const base = physicalBuildsV1(stageSetup('early').setup);
function glass(stage: typeof STAGE_IDS[number], version: RacketVersion, delay = 14, intensity = 1) {
  const builds = { ...base, alex: { ...base.alex!, agility: physicalAxisV1(stageSetup(stage).setup.athletes[0].effective.agility) } };
  const p = new PracticePoint('glass', 16, undefined, builds, 'near', undefined, version);
  while (!p.result && p.tick < 240 && !p.events.some(e => e.kind === 'stroke')) {
    const t = p.tick + 1;
    p.step(t >= 73 && t < 73 + delay ? { x: intensity, z: 0 } : null);
  }
  return p;
}
describe('Wave IV.A2 deep-glass coordination experiment', () => {
  it('reproduces the immutable baseline failure and corrects the documented seed', () => {
    const early = glass('early', RACKET_CAPABILITY_V1);
    expect(early.events.find(e => e.kind === 'stroke')).toMatchObject({ actor: 'mateo', tick: 152 });
    for (const stage of ['intermediate', 'advanced'] as const) {
      const old = glass(stage, RACKET_CAPABILITY_V1);
      expect(old.result).toEqual({ winner: 'far', reason: 'second_bounce' });
      expect(old.events.some(e => e.kind === 'stroke')).toBe(false);
    }
    for (const stage of STAGE_IDS) {
      const p = glass(stage, RACKET_DOUBLES_V1);
      const contact = p.events.find(e => e.kind === 'stroke');
      expect(contact).toMatchObject({ actor: 'mateo', tick: 140, offGlass: true });
      if (contact?.kind === 'stroke') expect(contact.reach).toBeLessThanOrEqual(reachOf(p.athletes[1]!));
      expect(p.events.find(e => e.kind === 'coverage' && e.chaser === 'mateo')?.tick).toBe(84);
      expect(p.athletes[1]!.build).toEqual(base.mateo);
      expect(p.events.filter(e => e.kind === 'authority').map(e => e.kind === 'authority' && e.authority)).toEqual(['manual', 'auto']);
      const replay = replayPoint(JSON.parse(JSON.stringify(p.replayData())));
      expect(replay.replayData()).toEqual(p.replayData());
      expect(replay.athletes).toEqual(p.athletes);
      expect(replay.ball).toEqual(p.ball);
    }
  });
  it('records a known remaining boundary regression instead of guaranteeing recovery', () => {
    const p = glass('early', RACKET_DOUBLES_V1, 8, .5);
    expect(p.result).toEqual({ winner: 'far', reason: 'second_bounce' });
    expect(glass('early', RACKET_CAPABILITY_V1, 8, .5).hits).toBe(1);
    // All actual contacts, if any, still pass the existing physical check.
    for (const e of p.events) if (e.kind === 'stroke') {
      const actor = p.athletes.find(a => a.id === e.actor)!;
      expect(e.reach).toBeLessThanOrEqual(reachOf(actor));
    }
    expect(replayPoint(p.replayData()).replayData()).toEqual(p.replayData());
  });
  it('preserves tap whiff, held preparation, cancellation and replay', () => {
    const p = new PracticePoint('reach', 16, undefined, base, 'near', undefined, RACKET_DOUBLES_V1);
    while (p.tick < 73) p.step(null);
    p.step(null, null, { held: false, swing: null });
    while (p.tick < 80) p.step(null);
    expect(p.events.some(e => e.kind === 'whiff')).toBe(true);
    const q = new PracticePoint('glass', 16, undefined, base, 'near', undefined, RACKET_DOUBLES_V1);
    while (q.tick < 72) q.step(null);
    for (let i = 0; i < 24; i++) q.step({ x: 1, z: 0 }, null, { held: true });
    expect(q.athletes[0]!.preparationMobility).toBeCloseTo(.72);
    q.step(null, null, { held: false });
    expect(q.athletes[0]!.preparationMobility).toBe(1);
    expect(replayPoint(q.replayData()).replayData()).toEqual(q.replayData());
  });
  it('uses the same rules for both receiving teams and preserves legal physical contacts', () => {
    const mirrored = { alex: base.leo!, mateo: base.mia!, mia: base.mateo!, leo: base.alex! };
    for (const receiver of ['near', 'far'] as const) {
      const p = new PracticePoint('glass', 16, undefined, receiver === 'near' ? base : mirrored, receiver, undefined, RACKET_DOUBLES_V1);
      while (!p.result && p.tick < 900) p.step(null);
      expect(p.hits).toBeGreaterThan(0);
      for (const e of p.events) if (e.kind === 'stroke') expect(e.reach).toBeLessThanOrEqual(reachOf(p.athletes.find(a => a.id === e.actor)!));
      expect(replayPoint(p.replayData()).replayData()).toEqual(p.replayData());
    }
  });
});
