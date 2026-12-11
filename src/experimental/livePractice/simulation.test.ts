import { describe, expect, it } from 'vitest';
import { COURT_WORLD } from '../integratedMatch/courtProjection';
import { advanceBall, type Ball, type Contact } from './ball';
import { PracticePoint, replayPoint, SCENARIOS, STEP, type Direction, type Scenario } from './simulation';

function run(scenario: Scenario, intent: (tick: number) => Direction | null = () => null) {
  const point = new PracticePoint(scenario);
  while (!point.result && point.tick < 1200) point.step(intent(point.tick + 1));
  expect(point.result).toBeDefined();
  return point;
}

describe('live practice', () => {
  it('changes the legal return and point winner with actual positioning', () => {
    const auto = run('reach');
    const away = run('reach', tick => tick >= 78 && tick <= 150 ? { x: 1, z: 0 } : null);
    const toward = run('reach', tick => tick >= 78 && tick <= 105 ? { x: -1, z: 0 } : null);
    expect(auto.events.find(e => e.kind === 'stroke')).toMatchObject({ actor: 'alex' });
    expect(toward.events.find(e => e.kind === 'stroke')).toMatchObject({ actor: 'alex' });
    expect(away.hits).toBe(0);
    expect(auto.result?.winner).toBe('near');
    expect(away.result).toEqual({ winner: 'far', reason: 'second_bounce' });
    expect(away.events.filter(e => e.kind === 'point')).toHaveLength(1);
    const terminal = away.tick;
    away.step(null);
    expect(away.tick).toBe(terminal);
  });

  it('requires a first bounce before rear glass and an athlete inside the real return window', () => {
    const point = run('glass');
    const away = run('glass', tick => tick >= 78 && tick <= 150 ? { x: 1, z: 0 } : null);
    for (const attempt of [point, away]) {
      const floors = attempt.events.filter(e => e.kind === 'surface' && e.surface === 'floor');
      const rear = attempt.events.find(e => e.kind === 'surface' && e.wall === 'rear_near');
      expect(floors[0]).toMatchObject({ team: 'near', y: 0 });
      expect(rear?.tick).toBeGreaterThan(floors[0].tick);
    }
    expect(point.events.find(e => e.kind === 'stroke')).toMatchObject({ actor: 'alex', offGlass: true });
    expect(away.hits).toBe(0);
  });

  it('hands authority back on the next tick with velocity and stroke commitment intact', () => {
    const point = new PracticePoint('reach');
    while (point.tick < 96) point.step(null);
    point.step({ x: -1, z: 0 });
    const before = { ...point.athletes[0] };
    expect(before.stroke).not.toBeNull();
    point.step(null);
    const after = point.athletes[0];
    expect(point.events.find(e => e.kind === 'authority' && e.authority === 'auto')).toMatchObject({
      tick: 98, x: before.x, z: before.z, vx: before.vx, vz: before.vz,
    });
    expect(after.stroke).toBe(before.stroke);
    expect(Math.hypot(after.vx - before.vx, after.vz - before.vz)).toBeLessThanOrEqual(20 * STEP + 1e-8);
    expect(Math.hypot(after.x - before.x, after.z - before.z)).toBeLessThanOrEqual(5.65 * STEP);
  });

  it('plans different coverage and lets autonomous Mateo take the recovery', () => {
    const untouched = run('coverage');
    const displaced = run('coverage', tick => tick >= 72 && tick <= 123 ? { x: -1, z: 0 } : null);
    expect(untouched.events.find(e => e.kind === 'stroke')).toMatchObject({ actor: 'alex' });
    expect(displaced.events.find(e => e.kind === 'stroke')).toMatchObject({ actor: 'mateo', offGlass: true });
    expect(displaced.events.find(e => e.kind === 'coverage' && e.chaser === 'mateo')).toMatchObject({ cover: 'alex' });
  });

  it.each(SCENARIOS)('replays identical tick input and state in %s', scenario => {
    const original = new PracticePoint(scenario);
    while (original.tick < 600 && !original.result) {
      original.step(original.tick >= 83 && original.tick < 112 ? { x: 0.47, z: -0.32 } : null);
    }
    const recorded = JSON.parse(JSON.stringify(original.replayData()));
    const reproduced = replayPoint(recorded);
    expect(reproduced.replayData()).toEqual(original.replayData());
    expect(reproduced.ball).toEqual(original.ball);
    expect(reproduced.athletes).toEqual(original.athletes);
    expect(reproduced.result).toEqual(original.result);
  });

  it('resolves the earlier surface when floor and glass occur in the same tick', () => {
    const ball: Ball = { x: 0, y: 0.038, z: 9.85, vx: 0, vy: -3, vz: 10,
      hitter: 'far', bounced: false, offGlass: false };
    const contacts: Contact[] = [];
    expect(advanceBall(ball, STEP, e => contacts.push(e))).toBeUndefined();
    expect(contacts.map(e => e.surface)).toEqual(['floor', 'glass']);
    expect(ball.offGlass).toBe(true);
    expect(ball.vz).toBeLessThan(0);
    expect(ball.z).toBeLessThan(COURT_WORLD.HALF_L - COURT_WORLD.BALL_RADIUS);

    const tooHigh = { ...ball, y: 0.14, z: 9.85, vy: -3, vz: 10, bounced: false, offGlass: false };
    contacts.length = 0;
    expect(advanceBall(tooHigh, STEP, e => contacts.push(e))).toEqual({ winner: 'near', reason: 'direct_wall' });
    expect(contacts.map(e => e.surface)).toEqual(['glass']);
  });

  it('awards an own-floor or net fault to the opponent', () => {
    const ownFloor: Ball = { x: 0, y: 0.038, z: -0.8, vx: 0, vy: -3, vz: 10,
      hitter: 'far', bounced: false, offGlass: false };
    expect(advanceBall(ownFloor, STEP)).toEqual({ winner: 'near', reason: 'own_floor' });
    const net = { ...ownFloor, y: 0.53, z: -0.12, vy: 0 };
    expect(advanceBall(net, STEP)).toEqual({ winner: 'near', reason: 'net' });
  });
});
