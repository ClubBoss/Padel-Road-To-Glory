import { describe, expect, it } from 'vitest';
import { advanceBall, driveTo, driveToCapped, type Ball } from './ball';
import { stageSetup, STAGE_IDS } from './careerSetup';
import { physicalAxisV1, physicalBuildsV1 } from './physicalV1';
import { PracticePoint, RACKET_CAPABILITY_V1, RACKET_PREP_C, replayPoint, type Aim, type Athlete, type Builds, type RacketVersion } from './simulation';

const magnitude = (b: Ball) => Math.hypot(b.vx, b.vy, b.vz);
const incoming = (): Ball => ({ x: .2, y: 2.2, z: 3.3, vx: 0, vy: -1, vz: 10, hitter: 'far', bounced: false, offGlass: false });
type Shot = { action: 'smash' | 'bandeja'; start: number; impact: number; end: number; madeContact: boolean; preparation: number };
type Access = { aimIntent: Aim; aimUntil: number; hit: (actor: Athlete, stroke: Shot) => { target: { x: number; z: number } }; directedTarget: (actor: Athlete, ball: Ball, action: Shot['action'], aim: Aim) => { arc: number; target: { x: number; z: number } } };
function matched(builds: Builds, version: RacketVersion, seed: number, action: Shot['action'] = 'smash') {
  const p = new PracticePoint('reach', seed, undefined, builds, 'near', undefined, version);
  const a = p.athletes[0]!;
  Object.assign(a, { x: 0, z: 3.5, vx: 0, vz: 0, travel: 0 });
  Object.assign(p.ball, incoming(), { y: action === 'smash' ? 2.2 : 1.7 });
  const access = p as unknown as Access;
  const aim = { x: .1, y: -.9 };
  access.aimIntent = aim;
  access.aimUntil = Infinity;
  const plan = access.directedTarget(a, p.ball, action, aim);
  const nominal = { ...p.ball };
  expect(driveToCapped(nominal, plan.target.x, plan.target.z, plan.arc, a.team, action === 'smash' ? 34 : 22)).toBe(true);
  const stroke: Shot = { action, start: 0, impact: 0, end: 15, madeContact: false, preparation: 1 };
  const shot = access.hit(a, stroke);
  return { p, nominal: magnitude(nominal), pace: magnitude(p.ball), target: shot.target };
}
describe('Wave IV.A exact attainable pace', () => {
  it('preserves a slower feasible trajectory exactly', () => {
    const a = incoming(), b = incoming();
    driveTo(a, .41, -7.615, .385, 'near');
    expect(driveToCapped(b, .41, -7.615, .385, 'near', 34)).toBe(true);
    expect(a).toEqual(b);
  });
  it('uses the continuous cap boundary rather than a 40ms step, keeping the destination', () => {
    const a = incoming(), b = incoming(), c = incoming();
    driveTo(a, .41, -7.615, .32355, 'near');
    expect(magnitude(a)).toBeGreaterThan(34);
    expect(driveToCapped(b, .41, -7.615, .32355, 'near', 34)).toBe(true);
    expect(driveToCapped(c, .41, -7.615, .30, 'near', 34)).toBe(true);
    expect(magnitude(b)).toBeCloseTo(34, 8);
    expect(magnitude(c)).toBeCloseTo(34, 8);
    let floor: { x: number; z: number } | undefined;
    for (let i = 0; i < 120 && !floor; i++) {
      const result = advanceBall(b, 1 / 60, e => { if (e.surface === 'floor') floor = e; });
      if (result) break;
    }
    expect(floor).toBeDefined();
    expect(floor!.x).toBeCloseTo(.41, 5);
    expect(floor!.z).toBeCloseTo(-7.615, 5);
  });
  it('nominal full-prep options never shrink as only Power rises at fixed valid contact', () => {
    const base = physicalBuildsV1(stageSetup('early').setup);
    let last = 0;
    for (let earned = 0; earned <= 50; earned += .25) {
      const builds = { ...base, alex: { ...base.alex!, power: physicalAxisV1(earned) } };
      const r = matched(builds, RACKET_CAPABILITY_V1, 16);
      expect(r.nominal + 1e-8).toBeGreaterThanOrEqual(last);
      expect(r.pace).toBeLessThanOrEqual(34 + 1e-8);
      last = r.nominal;
    }
  });
  it('real stage full-prep smash means are ordered; actual post-scatter capped families respect limits', () => {
    let last = 0;
    for (const stage of STAGE_IDS) {
      const builds = physicalBuildsV1(stageSetup(stage).setup);
      let total = 0;
      for (let i = 0; i < 32; i++) {
        const smash = matched(builds, RACKET_CAPABILITY_V1, 16 + i * 7919);
        const bandeja = matched(builds, RACKET_CAPABILITY_V1, 16 + i * 7919, 'bandeja');
        expect(smash.pace).toBeLessThanOrEqual(34 + 1e-8);
        expect(bandeja.pace).toBeLessThanOrEqual(22 + 1e-8);
        total += smash.pace;
      }
      expect(total / 32).toBeGreaterThan(last);
      last = total / 32;
    }
  });
  it('new version keeps held movement penalty, one-shot commitment, explicit whiff and replay', () => {
    const make = (v: RacketVersion) => new PracticePoint('glass', 16, undefined, undefined, 'near', undefined, v);
    const c = make(RACKET_PREP_C), d = make(RACKET_CAPABILITY_V1);
    for (const p of [c, d]) {
      while (p.tick < 72) p.step(null);
      for (let i = 0; i < 24; i++) p.step({ x: 1, z: 0 }, null, { held: true });
      expect(p.athletes[0]!.preparationMobility).toBeCloseTo(.72);
      p.step(null, null, { held: false });
      expect(p.athletes[0]!.preparationMobility).toBe(1);
    }
    expect(d.athletes).toEqual(c.athletes);
    expect(d.ball).toEqual(c.ball);
    const p = new PracticePoint('reach', 16, undefined, undefined, 'near', undefined, RACKET_CAPABILITY_V1);
    while (p.tick < 73) p.step(null);
    p.step(null, null, { held: false, swing: null });
    while (p.tick < 80) p.step(null);
    expect(p.events.some(e => e.kind === 'whiff')).toBe(true);
    const q = replayPoint(JSON.parse(JSON.stringify(p.replayData())));
    expect(q.replayData()).toEqual(p.replayData());
    expect(q.athletes).toEqual(p.athletes);
  });
});
