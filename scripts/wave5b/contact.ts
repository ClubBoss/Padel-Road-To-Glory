// Matched contact evidence. The existing Wave IV probe also invokes the resolver
// directly so that Power, preparation and contact position can vary independently.
import { archiveModel } from '../../src/experimental/bplus/archive';
import { advanceBall, type Contact } from '../../src/experimental/livePractice/ball';
import { stageSetup, STAGE_IDS, mean } from '../wave5/lib';
import { PHYSICAL_COORDINATION_SCALE, PHYSICAL_PROGRESSION_SCALE, setupBuilds } from '../../src/experimental/livePractice/sportingSetup';
import { PracticePoint, RACKET_COORDINATION_V1, RACKET_POWER_V1, type Aim, type Athlete, type PracticeEvent, type RacketVersion } from '../../src/experimental/livePractice/simulation';

type Strike = Extract<PracticeEvent, { kind: 'stroke' }>;
type Stroke = NonNullable<Athlete['stroke']>;
type Resolver = {
  hit: (actor: Athlete, stroke: Stroke) => Pick<Strike, 'target' | 'powerAttack'>;
  aimIntent: Aim | null;
  aimUntil: number;
};
const speed = (p: PracticePoint['ball']) => Math.hypot(p.vx, p.vy, p.vz);
const avg = (a: number[]) => a.length ? +mean(a).toFixed(5) : null;
const route = process.env.MODE === 'holdout' ? 'holdout' : 'discovery';
const offset = route === 'holdout' ? 997 : 16;
export const contactCases = [
  { id: 'compact', action: 'smash', prep: 0, x: .2, z: 3.3, y: 2.2, aim: { x: .1, y: -.28 } },
  { id: 'short', action: 'smash', prep: 1, x: .2, z: 3.3, y: 2.2, aim: { x: .1, y: -.28 } },
  { id: 'short-auto', action: 'smash', prep: 1, x: .2, z: 3.3, y: 2.2, aim: null },
  { id: 'stretched', action: 'smash', prep: 1, x: .91, z: 3.3, y: 2.2, aim: { x: .1, y: -.28 } },
  { id: 'deep', action: 'smash', prep: 1, x: .2, z: 3.3, y: 2.2, aim: { x: .1, y: -.99 } },
  { id: 'bandeja', action: 'bandeja', prep: 1, x: .2, z: 3.3, y: 1.7, aim: { x: .1, y: -.28 } },
  { id: 'finesse', action: 'lob', prep: 1, x: .2, z: 3.3, y: 1.2, aim: { x: .1, y: .45 } },
] as const satisfies readonly { id: string; action: Stroke['action']; prep: number; x: number; z: number; y: number; aim: Aim | null }[];

export function matched(builds: ReturnType<typeof setupBuilds>, version: RacketVersion, c: (typeof contactCases)[number], seed: number) {
  const p = new PracticePoint('reach', seed, undefined, builds, 'near', undefined, version);
  const actor = p.athletes[0]!;
  Object.assign(actor, { x: 0, z: 3.5, vx: c.id === 'stretched' ? 2.1 : 0, vz: 0, travel: 0 });
  // A real targetable open short corner, with both rivals covering deeper space.
  Object.assign(p.athletes[2]!, { x: -2.6, z: -8.5 });
  Object.assign(p.athletes[3]!, { x: 2.6, z: -8.5 });
  Object.assign(p.ball, { x: c.x, y: c.y, z: c.z, vx: 0, vy: -1, vz: c.id === 'stretched' ? 22 : 10, hitter: 'far', bounced: false, offGlass: false });
  const r = p as unknown as Resolver;
  r.aimIntent = c.aim;
  r.aimUntil = Infinity;
  const stroke: Stroke = { action: c.action, start: 0, impact: 0, end: 15, madeContact: false, preparation: c.prep };
  const shot = r.hit(actor, stroke);
  const launch = speed(p.ball), vertical = p.ball.vy;
  let floor: Contact | undefined, t = 0;
  for (; t < 300 && !floor; t++) {
    const end = advanceBall(p.ball, 1 / 240, contact => {
      if (contact.surface === 'floor' && contact.team === 'far') floor = contact;
    });
    if (end && !floor) break;
  }
  const target = shot.target!;
  return { target, launch, vertical, floor, ms: floor ? t * 1000 / 240 : null, recovery: stroke.end,
    available: shot.powerAttack?.availablePace, error: floor ? Math.hypot(floor.x - target.x, floor.z - target.z) : null };
}

if (process.argv[1]?.endsWith('/contact.ts')) {
  for (const stage of STAGE_IDS) for (const scale of [PHYSICAL_COORDINATION_SCALE, PHYSICAL_PROGRESSION_SCALE]) {
    const setup = stageSetup(stage).setup;
    const [hero, ...others] = setup.athletes;
    const rows = [];
    const rackets = { early: '1:racket:common', intermediate: '2:racket:rare', advanced: '3:racket:rare' } as const;
    const model = rackets[stage];
    // Isolate the Power component of existing gear. The browser lets every
    // additive equipment axis flow into the real prepared setup.
    const racketPower = archiveModel(model).bonus.power;
    for (const gain of [0, 1, 5, racketPower]) for (const c of contactCases) for (const version of [RACKET_COORDINATION_V1, RACKET_POWER_V1]) {
      const builds = setupBuilds({ ...setup, athletes: [{ ...hero, effective: { ...hero.effective, power: hero.effective.power + gain } }, ...others] }, scale);
      const shots = Array.from({ length: 64 }, (_, i) => matched(builds, version, c, offset + i * 7919));
      const cap = c.action === 'smash' ? 34 : c.action === 'bandeja' ? 22 : Infinity;
      rows.push({ contact: c.id, gain, ...(gain === racketPower ? { racketPowerOf: model } : {}), version, power: builds.alex!.power, launch: avg(shots.map(s => s.launch)),
        available: avg(shots.flatMap(s => s.available ?? [])), vertical: avg(shots.map(s => s.vertical)), ms: avg(shots.flatMap(s => s.ms ?? [])),
        error: avg(shots.flatMap(s => s.error ?? [])), recovery: avg(shots.map(s => s.recovery)), legal: shots.filter(s => s.floor).length,
        overCap: shots.filter(s => s.launch > cap + 1e-7).length, target: shots[0]!.target });
    }
    console.log(JSON.stringify({ stage, scale, route, rows }));
  }
}
