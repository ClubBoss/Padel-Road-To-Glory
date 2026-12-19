import { describe, expect, it } from 'vitest';
import { stageSetup } from './careerSetup';
import { physicalBuildsV1 } from './physicalV1';
import { PracticePoint, RACKET_D23_HERO_SOFT_ANGLE_V1, RACKET_D23_RPG_V1, RACKET_D23_RPG_V2, type Aim, type Build, type Builds } from './simulation';
import { HERO_TENDENCIES, isHeroTendency } from './d23RivalAdapter';

// DISPOSABLE CONTROLLED COMPARISON FIXTURE.
// Fixed seeds on the existing intermediate career stage setup, two opponent profiles taken from the
// existing rival roster, and the hero's build changed in exactly one option per pair. These are
// engineering measurements of what the kernel does, not earned progression, balance evidence or
// player acceptance.
const builds = physicalBuildsV1(stageSetup('intermediate').setup);
const opponents = {
  netAttackers: [{ near: 'balanced', far: 'attacking' }, { version: 1, far: ['net_attacker', 'power_finisher'] }],
  lobbers: [{ near: 'balanced', far: 'defensive' }, { version: 1, far: ['defensive_retriever', 'lob_specialist'] }],
} as const;
const servers = ['alex', 'mateo', 'mia', 'leo'] as const;
type Progression = NonNullable<Build['progression']>;
const withHero = (progression: Progression): Builds => ({ ...builds, alex: { ...builds.alex!, progression } });

function play(i: number, opponent: keyof typeof opponents, progression: Progression, aim: Aim | null = null, kernel: typeof RACKET_D23_RPG_V1 | typeof RACKET_D23_RPG_V2 = RACKET_D23_RPG_V1) {
  const [styles, policy] = opponents[opponent];
  const p = new PracticePoint('serve', 1000 + i * 7, styles, withHero(progression), 'near',
    { server: servers[i % 4], attempt: 1, deuce: i % 2 === 0 }, kernel, undefined, policy);
  while (!p.result && p.tick < 14000) p.step(null, aim, aim ? { held: true } : undefined);
  return p;
}
const heroStrokes = (p: PracticePoint) => p.events.filter(e => e.kind === 'stroke' && e.actor === 'alex');
const NONE: Progression = { endurance: 0, angle: false };
const NET_RUSH: Progression = { endurance: 0, angle: false, tendency: 'net_attacker' };

describe('Integrated Sporting RPG v1 kernel', () => {
  it('admits only the verified hero tendency, and only on the integrated kernel', () => {
    expect(HERO_TENDENCIES).toEqual(['net_attacker']);
    expect(isHeroTendency('power_finisher')).toBe(false);
    expect(() => new PracticePoint('serve', 1, opponents.lobbers[0], withHero(NET_RUSH), 'near', undefined, RACKET_D23_HERO_SOFT_ANGLE_V1))
      .toThrow('A hero tendency needs the integrated RPG kernel');
  });

  it('is deterministic for the same seed and build', () => {
    for (let i = 0; i < 6; i += 1) expect(play(i, 'netAttackers', NET_RUSH).events).toEqual(play(i, 'netAttackers', NET_RUSH).events);
  });

  it('never rewrites a Manual intent: learned options apply to Auto contacts only', () => {
    const aim = { x: 0.1, y: 0.9 };
    let manual = 0;
    for (let i = 0; i < 40; i += 1) for (const opponent of ['netAttackers', 'lobbers'] as const) {
      for (const e of heroStrokes(play(i, opponent, { endurance: 2, angle: true, tendency: 'net_attacker' }, aim))) {
        if (e.kind !== 'stroke' || !e.requested) continue;
        manual += 1;
        expect(e.tendency).toBeUndefined();
        expect(e.softAngle).toBeUndefined();
      }
    }
    expect(manual).toBeGreaterThan(0);
  });

  it('DISPOSABLE comparison: Net Rush is contextual and not universally superior', () => {
    const N = 240;
    const measure = (opponent: keyof typeof opponents) => {
      let activated = 0, baseWins = 0, rushWins = 0, changed = 0;
      for (let i = 0; i < N; i += 1) {
        const base = play(i, opponent, NONE), rush = play(i, opponent, NET_RUSH);
        if (heroStrokes(rush).some(e => e.kind === 'stroke' && e.tendency === 'net_attacker')) activated += 1;
        if (JSON.stringify(base.events) !== JSON.stringify(rush.events)) changed += 1;
        baseWins += +(base.result?.winner === 'near');
        rushWins += +(rush.result?.winner === 'near');
      }
      return { activated, changed, delta: (rushWins - baseWins) / N };
    };
    const attackers = measure('netAttackers'), lobbers = measure('lobbers');
    // The option only exists where an opponent actually comes forward; a point it never touches is identical.
    expect(attackers.activated).toBeGreaterThan(lobbers.activated * 1.5);
    expect(lobbers.activated).toBeGreaterThan(0);
    expect(attackers.changed).toBe(attackers.activated);
    expect(lobbers.changed).toBe(lobbers.activated);
    // It changes rallies without a guaranteed outcome swing in either context.
    expect(Math.abs(attackers.delta)).toBeLessThan(0.08);
    expect(Math.abs(lobbers.delta)).toBeLessThan(0.08);
  }, 60000);
});

it('plays the learned athlete option and actual rival decisions in the same v2 rally', () => {
  let both = false;
  for (let i = 0; i < 160 && !both; i++) for (const enemy of ['netAttackers', 'lobbers'] as const) {
    const p = play(i, enemy, NET_RUSH, null, RACKET_D23_RPG_V2);
    if (p.events.some(e => e.kind === 'stroke' && e.actor === 'alex' && e.tendency === 'net_attacker') &&
        p.events.some(e => e.kind === 'stroke' && (e.actor === 'mia' || e.actor === 'leo') && e.rivalDecision)) {
      expect(p.result).toBeDefined();
      expect(p.events).toEqual(play(i, enemy, NET_RUSH, null, RACKET_D23_RPG_V2).events);
      expect(play(i, enemy, NET_RUSH).events.some(e => e.kind === 'stroke' && e.rivalDecision)).toBe(false);
      both = true;
    }
  }
  expect(both).toBe(true);
});
