import { expect, it } from 'vitest';
import { allocate, applyRpg, availableSp, creditSet, freshRpg } from '../../lib/legacies/progression';
import { stageSetup } from './careerSetup';
import { physicalBuildsV1 } from './physicalV1';
import { PracticePoint, RACKET_COORDINATION_V1, replayPoint, type Aim } from './simulation';

const base = stageSetup('early').setup;
// One SP is attainable after the first settled set, including a loss.
// Disposable plan comparison only; these fixtures grant no live ownership or reward.
const budget = creditSet(freshRpg(), { id: 'representative-first-set', won: false });
function make(axis: 'power' | 'control', feed: 'glass' | 'prep_attack') {
  const development = allocate(budget, axis);
  expect(availableSp(budget)).toBe(1);
  expect(availableSp(development)).toBe(0);
  const setup = applyRpg(base, development);
  return new PracticePoint(feed, undefined, setup.styles, physicalBuildsV1(setup),
    'near', undefined, RACKET_COORDINATION_V1);
}
function readFirst(point: PracticePoint) {
  const i = point.events.findIndex(event => event.kind === 'stroke' && event.actor === 'alex');
  const hit = point.events[i];
  if (hit?.kind !== 'stroke') throw new Error('No actual Alex stroke');
  const response = point.events.slice(i + 1).find(event => event.kind === 'stroke' || event.kind === 'surface' || event.kind === 'point');
  return { hit, response };
}
function glass(axis: 'power' | 'control', aim: Aim, readWhilePlaying = false) {
  const point = make(axis, 'glass');
  while (point.tick < 210 && !point.result) {
    const t = point.tick + 1;
    const move = t >= 96 && t <= 110 ? { x: -.45, z: .3 } : null;
    point.step(move, aim, { held: t >= 84 && t < 124 });
    if (readWhilePlaying && t < 116) expect(point.lastRehearsalAimRisk()).toBeUndefined();
  }
  return { point, ...readFirst(point) };
}

it('reads the actual aimed contact envelope, not a forecast or actual landing; wider aim overlaps a wall even on a legal return', () => {
  const middle = glass('power', { x: 0, y: .7 }, true);
  const edge = glass('power', { x: -1, y: 1 }, true);
  const control = glass('control', { x: -1, y: 1 }, true);
  expect(edge.hit).toMatchObject({ tick: 116, action: 'glass_recover_fh', requested: 'finesse', resolved: 'finesse' });
  expect(edge.response).toMatchObject({ kind: 'stroke', actor: 'mia' }); // remained legal
  const safe = middle.point.lastRehearsalAimRisk();
  expect(safe).toMatchObject({ tick: 116, aim: middle.hit.target, overlapsSideWall: false, overlapsRearWall: false });
  const outer = edge.point.lastRehearsalAimRisk();
  expect(outer).toMatchObject({ tick: 116, aim: edge.hit.target, overlapsSideWall: true, overlapsRearWall: true });
  const steadier = control.point.lastRehearsalAimRisk()!;
  expect(steadier.aim).toEqual(outer!.aim);
  expect(steadier.lateralHalfSpan).toBeLessThan(outer!.lateralHalfSpan);
  expect(steadier.depthHalfSpan).toBeLessThan(outer!.depthHalfSpan);
  // The same movement, touch and seed with and without successive reads consume
  // the same execution draws and produce the same full public deterministic record.
  expect(edge.point.replayData()).toEqual(glass('power', { x: -1, y: 1 }).point.replayData());
  expect(replayPoint(edge.point.replayData()).events).toEqual(edge.point.events);
  expect(edge.point.replayData()).not.toHaveProperty('rehearsalAimRisk');
});

it('at one earned-point budget, preparation helps both builds without a distinct Power preparation advantage', () => {
  const overhead = (axis: 'power' | 'control', held: boolean) => {
    const point = make(axis, 'prep_attack');
    while (point.tick < 160 && !point.result) {
      const t = point.tick + 1;
      point.step(null, null, held && t >= 84 && t < 124 ? { held: true }
        : !held && t === 119 ? { held: false, swing: null } : undefined);
    }
    expect(point.lastRehearsalAimRisk()).toBeUndefined();
    return readFirst(point);
  };
  const powerQuick = overhead('power', false), powerHeld = overhead('power', true);
  const controlQuick = overhead('control', false), controlHeld = overhead('control', true);
  for (const run of [powerQuick, powerHeld, controlQuick, controlHeld]) {
    expect(run.hit).toMatchObject({ action: 'smash', tick: 124, x: powerQuick.hit.x, z: powerQuick.hit.z,
      y: powerQuick.hit.y, reach: powerQuick.hit.reach, incoming: powerQuick.hit.incoming });
    expect(run.response).toMatchObject({ kind: 'surface', surface: 'floor', team: 'far' });
  }
  const gain = (quick: ReturnType<typeof readFirst>, full: ReturnType<typeof readFirst>) => full.hit.speed - quick.hit.speed;
  expect(gain(powerQuick, powerHeld)).toBeGreaterThan(4.5);
  expect(gain(controlQuick, controlHeld)).toBeGreaterThan(4.5);
  expect(gain(powerQuick, powerHeld) - gain(controlQuick, controlHeld)).toBeLessThan(.1);
  expect(powerHeld.response?.tick).toBe(controlHeld.response?.tick);
});
