import { expect, it } from 'vitest';
import { stageSetup } from './careerSetup';
import { physicalBuildsV1 } from './physicalV1';
import { PRACTICE_FEEDS } from './practiceRehearsal';
import { PracticePoint, RACKET_COORDINATION_V1, replayPoint, type Aim, type Direction, type RacketInput } from './simulation';

const setup = stageSetup('intermediate').setup;
const builds = physicalBuildsV1(setup);
const tap: RacketInput = { held: false, swing: null };
const held: RacketInput = { held: true };
const released: RacketInput = { held: false };

function attempt(feed: 'glass' | 'overhead', sample: (tick: number) =>
  { move?: Direction; aim?: Aim; racket?: RacketInput } = () => ({})) {
  // Exact existing unscored rehearsal: fixed Intermediate setup and its default seed.
  const point = new PracticePoint(PRACTICE_FEEDS[feed], undefined, setup.styles, builds, 'near',
    undefined, RACKET_COORDINATION_V1);
  const track: Record<number, { prep?: number; mobility?: number; speed: number; explicit: boolean }> = {};
  while (!point.result && point.tick < 200) {
    const { move, aim, racket } = sample(point.tick + 1);
    point.step(move ?? null, aim, racket);
    if (point.tick === 102 || point.tick === 103 || point.tick === 110) {
      const alex = point.athletes[0]!;
      track[point.tick] = { prep: alex.preparation, mobility: alex.preparationMobility,
        speed: Math.hypot(alex.vx, alex.vz), explicit: alex.stroke?.explicit === true };
    }
  }
  const index = point.events.findIndex(event => event.kind === 'stroke' && event.actor === 'alex');
  const hit = point.events[index];
  if (hit?.kind !== 'stroke') throw new Error('The rehearsal did not produce an Alex contact');
  const next = point.events.slice(index + 1).find(event =>
    event.kind === 'stroke' || event.kind === 'surface' || event.kind === 'point');
  return { point, hit, next, track, before: point.events.slice(0, index) };
}

const sameIncoming = (hit: ReturnType<typeof attempt>['hit']) =>
  [hit.tick, hit.x, hit.y, hit.z, hit.incoming];

it('lets a player tap or place the same rebound, and recover movement by cancelling a pending hold', () => {
  const approach = (tick: number) => tick >= 96 && tick <= 110 ? { x: -.45, z: .3 } : undefined;
  const quick = attempt('glass', tick => ({ move: approach(tick), racket: tick === 111 ? tap : undefined }));
  const aimHeld = (y: number) => attempt('glass', tick => ({ move: approach(tick),
    ...(tick >= 84 && tick <= 118 ? { racket: held, aim: { x: -.8, y } } : {}) }));
  const placed = aimHeld(.7);
  const glassPressure = aimHeld(-.7);
  const cancelled = attempt('glass', tick => ({ move: approach(tick),
    racket: tick >= 84 && tick <= 102 ? held : tick === 111 ? tap : released }));

  for (const branch of [quick, placed, glassPressure, cancelled]) {
    expect(branch.before.filter(event => event.kind === 'surface')).toMatchObject([
      { tick: 105, team: 'near', surface: 'floor' }, { tick: 111, team: 'near', surface: 'glass', wall: 'rear_near' },
    ]);
    expect(branch.hit).toMatchObject({ tick: 116, action: 'glass_recover_fh', offGlass: true });
    expect(sameIncoming(branch.hit)).toEqual(sameIncoming(quick.hit));
  }
  expect(quick.hit.preparation).toBe(0);
  expect(placed.hit).toMatchObject({ preparation: 1, requested: 'finesse', resolved: 'finesse' });
  // A pressure gesture must not misrepresent this forced glass recovery as an attack.
  expect(glassPressure.hit).toMatchObject({ preparation: 1, requested: 'pressure', resolved: 'placed' });
  expect(glassPressure.next).toMatchObject({ kind: 'stroke', actor: 'mia' });
  // Contact and the actual opponent reply, not a promised trajectory or prediction.
  expect(quick.next).toMatchObject({ kind: 'stroke', actor: 'leo', tick: 183 });
  expect(placed.next).toMatchObject({ kind: 'stroke', actor: 'mia', tick: 192 });
  expect(cancelled.track[102]!.mobility).toBeLessThan(1);
  expect(cancelled.track[103]).toMatchObject({ prep: 0, mobility: 1, explicit: false });
  expect(cancelled.track[110]!.speed).toBeGreaterThan(placed.track[110]!.speed + .6);
  expect(placed.hit.reach - cancelled.hit.reach).toBeGreaterThan(.08);
  expect(cancelled.hit.preparation).toBe(0);
  expect(cancelled.next).toMatchObject({ kind: 'stroke', actor: 'leo', tick: 183 });
});

it('makes an already reachable overhead land earlier when held, with the same neutral input and without changing the Auto shot', () => {
  const auto = attempt('overhead');
  const quick = attempt('overhead', tick => ({ racket: tick === 119 ? tap : undefined }));
  const prepared = attempt('overhead', tick => ({ racket: tick >= 84 && tick <= 124 ? held : undefined }));
  expect(sameIncoming(prepared.hit)).toEqual(sameIncoming(quick.hit));
  expect(prepared.hit.reach).toBe(quick.hit.reach);
  expect(quick.hit).toMatchObject({ tick: 124, action: 'smash', offGlass: false, preparation: 0 });
  expect(prepared.hit).toMatchObject({ action: 'smash', preparation: 1 });
  expect(prepared.hit.requested).toBeUndefined();
  expect(quick.hit.requested).toBeUndefined();
  expect(prepared.hit.speed - quick.hit.speed).toBeGreaterThan(5);
  expect(prepared.hit.recoveryTicks).toBe(20);
  expect(quick.hit.recoveryTicks).toBe(18);
  // These are first actual court events with all four athletes still active.
  expect(quick.next).toMatchObject({ kind: 'surface', surface: 'floor', team: 'far', tick: 152 });
  expect(prepared.next).toMatchObject({ kind: 'surface', surface: 'floor', team: 'far', tick: 146 });
  expect(prepared.hit).toEqual(auto.hit);
  expect(prepared.next).toEqual(auto.next);
  expect(replayPoint(prepared.point.replayData()).events).toEqual(prepared.point.events);
});
