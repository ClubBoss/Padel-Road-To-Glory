import { expect, it } from 'vitest';
import { contactCases, matched } from '../../../scripts/wave5b/contact';
import { stageSetup } from './careerSetup';
import { PHYSICAL_COORDINATION_SCALE, setupBuilds } from './sportingSetup';
import { PracticePoint, RACKET_COORDINATION_V1, RACKET_POWER_V1, replayPoint } from './simulation';

const builds = setupBuilds(stageSetup('advanced').setup, PHYSICAL_COORDINATION_SCALE);
const base = RACKET_COORDINATION_V1;
const power = RACKET_POWER_V1;

it('creates a shorter flight from the same legal short aim, with the same recovery and exact pace cap', () => {
  const contact = contactCases[1];
  const ordinary = matched(builds, base, contact, 16);
  const developed = matched(builds, power, contact, 16);
  expect(developed.target).toEqual(ordinary.target);
  expect(developed.launch).toBeGreaterThan(ordinary.launch + 2);
  expect(developed.launch).toBeLessThanOrEqual(34 + 1e-7);
  expect(developed.floor).toBeDefined();
  expect(developed.ms).toBeLessThan(ordinary.ms!);
  expect(developed.recovery).toBe(ordinary.recovery);
});

it('keeps compact, deep, finesse and controlled high balls on their original trajectories', () => {
  for (const contact of [contactCases[0], contactCases[4], contactCases[5], contactCases[6]]) {
    expect(matched(builds, power, contact, 16)).toEqual(matched(builds, base, contact, 16));
  }
  const stretched = matched(builds, power, contactCases[3], 16);
  expect(stretched.launch).toBeLessThan(matched(builds, power, contactCases[1], 16).launch - 5);
  expect(stretched.recovery).toBeGreaterThanOrEqual(matched(builds, power, contactCases[1], 16).recovery);
});

it('preserves an actual coordinated glass recovery and versioned replay of a compact whiff', () => {
  const p = new PracticePoint('glass', 16, undefined, builds, 'near', undefined, power);
  const q = new PracticePoint('glass', 16, undefined, builds, 'near', undefined, base);
  for (let t = 1; t < 240; t++) {
    const wrongWay = t >= 73 && t < 87 ? { x: 1, z: 0 } : null;
    p.step(wrongWay); q.step(wrongWay);
    if (q.events.some(e => e.kind === 'stroke')) {
      expect(p.events).toEqual(q.events);
      break;
    }
  }
  expect(p.events.some(e => e.kind === 'stroke')).toBe(true);
  const tap = new PracticePoint('reach', 16, undefined, builds, 'near', undefined, power);
  while (tap.tick < 73) tap.step(null);
  tap.step(null, null, { held: false, swing: null });
  while (tap.tick < 80) tap.step(null);
  expect(tap.events.some(e => e.kind === 'whiff')).toBe(true);
  const replay = replayPoint(JSON.parse(JSON.stringify(tap.replayData())));
  expect(replay.events).toEqual(tap.events);
  expect(replay.replayData()).toEqual(tap.replayData());
});
