import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { appliedSoftAngle } from './clubhouseLiveCue';
import { stageSetup } from './careerSetup';
import { physicalBuildsV1 } from './physicalV1';
import { PracticePoint, RACKET_CONVERGENCE_V1, RACKET_SOFT_ANGLE_A1, replayPoint } from './simulation';
import { preferSoftAngleA1, softAngleA1Mode } from './softAngleA1';

describe('isolated Soft Angle A1', () => {
  it('is opt-in for frozen unrewarded practice, not a career or save route', () => {
    const query = (extra = '') => new URLSearchParams('wave3=physical-v1&setup=advanced&softAngleA1=adaptive' + extra);
    expect(softAngleA1Mode('/practice/live', query(), false)).toBe('adaptive');
    expect(softAngleA1Mode('/practice/live/', new URLSearchParams('wave3=physical-v1&setup=early&softAngleA1=ordinary'), false)).toBe('ordinary');
    for (const path of ['/playtest', '/convergence/cup', '/', '/practice/live/extra'])
      expect(softAngleA1Mode(path, query(), false)).toBeUndefined();
    expect(softAngleA1Mode('/practice/live', query(), true)).toBeUndefined();
    expect(softAngleA1Mode('/practice/live', query('&entry=career'), false)).toBeUndefined();
    expect(softAngleA1Mode('/practice/live', query('&savekey=career'), false)).toBeUndefined();
    for (const q of ['setup=career&softAngleA1=adaptive', 'setup=early&softAngleA1=adaptive', 'wave3=physical-v1&setup=early', 'wave3=physical-v1&setup=early&softAngleA1=other'])
      expect(softAngleA1Mode('/practice/live', new URLSearchParams(q), false)).toBeUndefined();
  });

  it('requires actual measurable advantage and defaults to ordinary for ties, invalid flights and Manual', () => {
    expect(preferSoftAngleA1(0.7, 0.5, false)).toBe(true);
    expect(preferSoftAngleA1(0.5, 0.7, false)).toBe(false);
    expect(preferSoftAngleA1(0.7, 0.7, false)).toBe(false);
    expect(preferSoftAngleA1(0.7, 0.65, false)).toBe(false);
    expect(preferSoftAngleA1(undefined, 0.5, false)).toBe(false);
    expect(preferSoftAngleA1(0.7, undefined, false)).toBe(false);
    expect(preferSoftAngleA1(0.7, -Infinity, false)).toBe(false);
    expect(preferSoftAngleA1(0.7, 0.5, true)).toBe(false);
  });

  it('retains the previous convergence replay byte-for-byte, including actual previous Soft Angle', () => {
    const setup = stageSetup('advanced').setup;
    const b = physicalBuildsV1(setup);
    const p = new PracticePoint('coverage', 16, setup.styles, { ...b, alex: { ...b.alex!, progression: { endurance: 0, angle: true } } }, 'near', undefined, RACKET_CONVERGENCE_V1);
    while (!p.result && p.tick < 2000) p.step(null);
    const record = p.replayData();
    expect(p.events.filter(appliedSoftAngle)).toHaveLength(1);
    expect(createHash('sha256').update(JSON.stringify(record)).digest('hex')).toBe('ba72e97de379c71b112514297abc6fc1ca0da23aab3a10c492abe64d7fec0936');
    expect(replayPoint(record).replayData()).toEqual(record);
  });

  it('records the isolated version rather than relabeling old replay', () => {
    const p = new PracticePoint('prep_volley', 16, undefined, undefined, 'near', undefined, RACKET_SOFT_ANGLE_A1);
    while (!p.result && p.tick < 200) p.step(null);
    expect(p.replayData().racketVersion).toBe('racket-soft-angle-a1');
    expect(replayPoint(p.replayData()).replayData()).toEqual(p.replayData());
  });
});

const contact = (seed: number, tick: number, angle: boolean, version = RACKET_SOFT_ANGLE_A1 as typeof RACKET_SOFT_ANGLE_A1 | typeof RACKET_CONVERGENCE_V1,
  input: 'auto' | 'movement' | 'pressure' | 'lob' = 'auto') => {
  const setup = stageSetup('intermediate').setup;
  const builds = physicalBuildsV1(setup);
  const p = new PracticePoint('coverage', seed, setup.styles, { ...builds, alex: { ...builds.alex!, progression: { endurance: 0, angle } } }, 'near', undefined, version);
  while (!p.result && p.tick < tick + 40) {
    if (p.tick >= 501 && p.tick <= 530 && (input === 'pressure' || input === 'lob'))
      p.step(null, { x: .76, y: input === 'pressure' ? -.24 : .8 }, { held: true });
    else p.step(input === 'movement' && p.tick === tick - 1 ? { x: 0, z: 0 } : null);
  }
  const event = p.events.find(e => e.kind === 'stroke' && e.actor === 'alex' && e.tick === tick);
  if (event?.kind !== 'stroke') throw new Error('Fixture did not produce its declared Alex contact');
  return { p, event };
};

describe('actual A1 contact on existing coverage practice', () => {
  it('takes the alternate when useful; announces contact, never a winner or guaranteed bounce', () => {
    const ordinary = contact(65, 520, false);
    const adaptive = contact(65, 520, true);
    expect(adaptive.p.events.filter(e => e.tick < 520)).toEqual(ordinary.p.events.filter(e => e.tick < 520));
    expect(adaptive.event.target?.x).toBe(ordinary.event.target?.x);
    expect(adaptive.event.softAngle?.fromDepth).toBe(3.7);
    expect(adaptive.event.softAngle?.toDepth).toBeCloseTo(3.05, 7);
    expect(adaptive.event.target?.z).toBeCloseTo(-3.05, 7);
    expect(appliedSoftAngle(adaptive.event)).toBe(true);
    expect(appliedSoftAngle(ordinary.event)).toBe(false);
    expect(adaptive.p.events.some(e => e.kind === 'stroke' && e.actor === 'leo' && e.tick > 520)).toBe(true);
    expect(replayPoint(adaptive.p.replayData()).replayData()).toEqual(adaptive.p.replayData());
  });

  it('keeps the ordinary target even at a real contact where legacy would modify it', () => {
    const adaptive = contact(128, 639, true);
    const ordinary = contact(128, 639, false);
    const legacy = contact(128, 639, true, RACKET_CONVERGENCE_V1);
    expect(appliedSoftAngle(legacy.event)).toBe(true);
    expect(appliedSoftAngle(adaptive.event)).toBe(false);
    expect(adaptive.event).toEqual(ordinary.event);
    expect(adaptive.p.events).toEqual(ordinary.p.events);
  });

  it.each(['movement', 'pressure', 'lob'] as const)('leaves the real %s input unchanged', input => {
    const adaptive = contact(65, 520, true, RACKET_SOFT_ANGLE_A1, input);
    const ordinary = contact(65, 520, false, RACKET_SOFT_ANGLE_A1, input);
    expect(adaptive.event).toEqual(ordinary.event);
    expect(appliedSoftAngle(adaptive.event)).toBe(false);
    if (input === 'movement') expect(adaptive.p.events).toContainEqual(expect.objectContaining({ kind: 'authority', tick: 520, authority: 'manual' }));
    if (input === 'pressure') {
      expect(adaptive.event.resolved).toBe('pressure');
      expect(appliedSoftAngle(contact(65, 520, true, RACKET_CONVERGENCE_V1, input).event)).toBe(true);
    }
    if (input === 'lob') expect(adaptive.event.action).toBe('lob');
  });
});
