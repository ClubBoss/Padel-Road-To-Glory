import { expect, it } from 'vitest';
import { allocate, applyRpg, availableSp, creditSet, freshRpg } from '../../lib/legacies/progression';
import { stageSetup } from './careerSetup';
import { physicalBuildsV1 } from './physicalV1';
import { PracticePoint, RACKET_A633_LAB_V1, RACKET_A633_LAB_V2, RACKET_COORDINATION_V1, replayPoint, type Aim } from './simulation';

const base = stageSetup('early').setup;
// An equivalent illustrative three-point budget available even after four
// ordinary losses. These technical fixtures mint no entitlement or save.
const budget = ['first', 'second', 'third', 'fourth'].reduce((state,id) => creditSet(state,{ id, won:false }),freshRpg());
const setupFor = (axis: 'power' | 'control') => {
  const spent = [0, 1, 2].reduce(state => allocate(state, axis), budget);
  expect(availableSp(budget)).toBe(3);
  expect(availableSp(spent)).toBe(0);
  return applyRpg(base, spent);
};
function shot(feed: 'glass' | 'prep_attack', axis: 'power' | 'control', aim?: Aim, version = RACKET_A633_LAB_V1 as
  typeof RACKET_A633_LAB_V1 | typeof RACKET_A633_LAB_V2 | typeof RACKET_COORDINATION_V1) {
  const setup = setupFor(axis);
  const point = new PracticePoint(feed, 16, setup.styles, physicalBuildsV1(setup), 'near', undefined, version);
  while (point.tick < 210 && !point.result) {
    const tick = point.tick + 1;
    const move = feed === 'glass' && tick >= 96 && tick <= 110 ? { x: -.45, z: .3 } : null;
    // For the overhead, let go before a timed re-prepare. Otherwise Auto's
    // early preload leaves both builds at full preparation on this gentle feed.
    const held = feed === 'glass' ? tick >= 84 && tick <= 124
      : (tick >= 84 && tick < 99) || (tick >= 103 && tick <= 124);
    point.step(move, aim, { held });
  }
  const index = point.events.findIndex(e => e.kind === 'stroke' && e.actor === 'alex');
  const hit = point.events[index];
  if (hit?.kind !== 'stroke') throw new Error('The fixed feed did not give Alex a contact');
  const next = point.events.slice(index + 1).find(e => e.kind === 'point' || e.kind === 'surface' || e.kind === 'stroke');
  return { point, hit, next };
}

it.each([RACKET_A633_LAB_V1, RACKET_A633_LAB_V2])('%s remains replayable only for the two unsaved feeds', version => {
  expect(() => new PracticePoint('serve', 16, undefined, undefined, 'near',
    { server: 'mia', deuce: true, attempt: 1 }, version)).toThrow('A633');
  expect(() => new PracticePoint('reach', 16, undefined, undefined, 'near', undefined, version)).toThrow('A633');
  const { point } = shot('glass', 'control', { x: -.8, y: .7 }, version);
  const replay = replayPoint(point.replayData());
  expect(replay.replayData()).toEqual(point.replayData());
  expect(replay.lastRehearsalAimRisk()).toEqual(point.lastRehearsalAimRisk());
});

it.each([RACKET_A633_LAB_V1, RACKET_A633_LAB_V2])('%s keeps the existing Power preparation advantage on the same overhead', version => {
  const power = shot('prep_attack','power',undefined,version);
  const control = shot('prep_attack','control',undefined,version);
  for (const run of [power, control]) {
    expect(run.hit).toMatchObject({ action: 'smash', tick: 124, x: power.hit.x, y: power.hit.y,
      z: power.hit.z, incoming: power.hit.incoming });
    expect(run.next).toMatchObject({ kind: 'surface', surface: 'floor', team: 'far' });
  }
  expect(power.hit.preparation! - control.hit.preparation!).toBeGreaterThan(.02);
  expect(power.hit.speed).toBeGreaterThan(control.hit.speed);
});

it('adds actual lateral execution dispersion for an edge angle, with less added risk under equal Control', () => {
  const center = shot('glass','power',{x:0,y:.7});
  const edgePower = shot('glass','power',{x:-1,y:.7});
  const edgeControl = shot('glass','control',{x:-1,y:.7});
  const previous = shot('glass','power',{x:-1,y:.7}, RACKET_COORDINATION_V1);
  for (const run of [center, edgePower, edgeControl, previous]) {
    expect(run.hit).toMatchObject({ tick: 116, action: 'glass_recover_fh', offGlass: true,
      requested: 'finesse', resolved: 'finesse' });
    expect(run.next).toMatchObject({ kind: 'stroke', actor: expect.stringMatching(/mia|leo/) });
  }
  const read = (run: ReturnType<typeof shot>) => run.point.lastRehearsalAimRisk()!;
  expect(read(edgePower).lateralHalfSpan).toBeGreaterThan(read(center).lateralHalfSpan * 1.1);
  expect(read(edgePower).lateralHalfSpan).toBeGreaterThan(read(previous).lateralHalfSpan * 1.1);
  expect(read(edgePower).lateralHalfSpan).toBeGreaterThan(read(edgeControl).lateralHalfSpan);
  expect(read(edgePower).aim).toEqual(read(edgeControl).aim);
  expect(read(edgePower).aim).not.toEqual(read(center).aim);
});

it('resolves the angle from the real glass contact, not the same absolute width on either side', () => {
  const aligned = shot('glass', 'power', { x: -1, y: .7 }, RACKET_A633_LAB_V2);
  const cross = shot('glass', 'power', { x: 1, y: .7 }, RACKET_A633_LAB_V2);
  const oldAligned = shot('glass', 'power', { x: -1, y: .7 }, RACKET_A633_LAB_V1);
  const steadier = shot('glass', 'control', { x: 1, y: .7 }, RACKET_A633_LAB_V2);
  const risk = (run: ReturnType<typeof shot>) => run.point.lastRehearsalAimRisk()!;
  for (const run of [aligned, cross, oldAligned, steadier]) {
    expect(run.hit).toMatchObject({ tick: 116, x: aligned.hit.x, z: aligned.hit.z, y: aligned.hit.y,
      action: 'glass_recover_fh', offGlass: true, requested: 'finesse', resolved: 'finesse', preparation: 1 });
    expect(run.next).toMatchObject({ kind: 'stroke', actor: expect.stringMatching(/mia|leo/) });
  }
  expect(risk(aligned).aim).toEqual({x:-4.1,z:-7.27});
  expect(risk(cross).aim).toEqual({x:4.1,z:-7.27});
  expect(risk(cross).lateralHalfSpan).toBeGreaterThan(risk(aligned).lateralHalfSpan * 1.1);
  expect(risk(aligned).lateralHalfSpan).toBeLessThan(risk(oldAligned).lateralHalfSpan);
  expect(risk(steadier).lateralHalfSpan).toBeLessThan(risk(cross).lateralHalfSpan);
  expect(cross.point.replayData().racketVersion).toBe(RACKET_A633_LAB_V2);
  expect(replayPoint(cross.point.replayData()).replayData()).toEqual(cross.point.replayData());
  expect(replayPoint(oldAligned.point.replayData()).replayData()).toEqual(oldAligned.point.replayData());
});
