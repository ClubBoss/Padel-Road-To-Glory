import { describe, expect, it } from 'vitest';
import { applyRpg, availableSp, freshRpg, type RpgState } from '../../lib/legacies/progression';
import { CONTROL_RACKET_V1, POWER_RACKET_V1, racketVariantDelta } from '../bplus/racketChoiceV1';
import { stageSetup } from './careerSetup';
import { PracticePoint, RACKET_D23_RPG_V2, RACKET_D23_RPG_V4, type Build } from './simulation';
import { CONVERGENCE_SCALE, setupBuilds, validHeroMasterySetup, type SportingSetup } from './sportingSetup';
import type { OpponentPolicyV1 } from './opponentPolicyV1';

// DISPOSABLE CONTROLLED COMPARISON FIXTURE.
// Hand-written late-career RPG states with the same 8-point budget (the current level cap), applied to the
// existing intermediate stage setup with fixed seeds and three pairs from the existing rival roster. These are
// engineering measurements of the v4 kernel, not earned progression, balance evidence or player acceptance.
const base = stageSetup('intermediate').setup;
const opponents = {
  netAttackers: { version: 1, far: ['net_attacker', 'power_finisher'] },
  lobbers: { version: 1, far: ['defensive_retriever', 'lob_specialist'] },
  controlPlayers: { version: 1, far: ['control_player', 'all_rounder'] },
} as unknown as Record<string, OpponentPolicyV1>;
const late = (ranks: Partial<RpgState['ranks']>, angle = false, rush = false): RpgState => ({
  ...freshRpg(), xp: 160, sets: 30, ranks: { power: 0, agility: 0, control: 0, endurance: 0, ...ranks },
  learnedAngle: angle, activeAngle: angle, ...(rush ? { learnedNetRush: true as const, activeNetRush: true as const } : {}),
});
const BUILDS = {
  allRound: late({ power: 3, agility: 3, control: 2 }),
  waterSpecialist: late({ power: 1, control: 6 }, true),
  airSpecialist: late({ power: 1, agility: 6 }, false, true),
  waterAirHybrid: late({ control: 3, agility: 3 }, true, true),
  earthWater: late({ control: 3, endurance: 4 }, true),
};
const servers = ['alex', 'mateo', 'mia', 'leo'] as const;
// The rival pair's existing kernel style, as the career maps it from the rival style contract.
const styleOf = (policy: OpponentPolicyV1) => ({ near: 'balanced' as const,
  far: policy === opponents.netAttackers ? 'attacking' as const : policy === opponents.lobbers ? 'defensive' as const : 'balanced' as const });
function prepared(rpg: RpgState, policy: OpponentPolicyV1, racket?: typeof CONTROL_RACKET_V1 | typeof POWER_RACKET_V1): SportingSetup {
  let s = applyRpg({ ...base, heroMasteryV1: 5, opponentPolicyV1: policy }, rpg, true, true);
  if (racket) {
    const d = racketVariantDelta(racket), [h, ...rest] = s.athletes;
    s = { ...s, athletes: [{ ...h, effective: { power: h.effective.power + d.power / 100, agility: h.effective.agility + d.agility / 100,
      control: h.effective.control + d.control / 100 } }, ...rest] as unknown as SportingSetup['athletes'] };
  }
  return s;
}
function play(setup: SportingSetup, i: number, kernel: typeof RACKET_D23_RPG_V4 | typeof RACKET_D23_RPG_V2 = RACKET_D23_RPG_V4, progression?: Build['progression']) {
  const b = setupBuilds(setup, CONVERGENCE_SCALE);
  const builds = progression ? { ...b, alex: { ...b.alex!, progression } } : b;
  const p = new PracticePoint('serve', 5000 + i * 11, styleOf(setup.opponentPolicyV1!), builds, 'near',
    { server: servers[i % 4], attempt: 1, deuce: i % 2 === 0 }, kernel, undefined, setup.opponentPolicyV1);
  while (!p.result && p.tick < 14000) p.step(null, null);
  return p;
}
const techniquePoint = (p: PracticePoint) => p.events.some(e => e.kind === 'stroke' && e.actor === 'alex' && Boolean(e.tendency || e.softAngle));

describe('Integrated RPG v4: mastery tiers and equal-budget builds', () => {
  it('spends the same 8-point budget in every fixture and freezes the expected tiers', () => {
    for (const rpg of Object.values(BUILDS)) expect(availableSp(rpg)).toBe(0);
    const tiers = Object.fromEntries(Object.entries(BUILDS).map(([k, rpg]) => [k, prepared(rpg, opponents.netAttackers!).progression?.mastery]));
    expect(tiers).toEqual({ allRound: undefined, waterSpecialist: { angle: 3 }, airSpecialist: { rush: 3 },
      waterAirHybrid: { angle: 2, rush: 2 }, earthWater: { angle: 2 } });
    // A tier never rides on the v2 mark.
    expect(validHeroMasterySetup({ ...prepared(BUILDS.waterSpecialist, opponents.lobbers!), heroMasteryV1: 3 }, CONVERGENCE_SCALE)).toBe(false);
  });

  it('tier 1 without Endurance is exactly the v2 kernel', () => {
    const rpg = late({ control: 1, agility: 1 }, true, true);
    const setup = prepared(rpg, opponents.netAttackers!);
    expect(setup.progression?.mastery).toBeUndefined();
    let fired = 0;
    for (let i = 0; i < 80; i += 1) {
      const v4 = play(setup, i), v2 = play(setup, i, RACKET_D23_RPG_V2);
      expect(v4.events).toEqual(v2.events);
      fired += +techniquePoint(v4);
    }
    expect(fired).toBeGreaterThan(0);
  }, 60000);

  it('higher tiers widen where a technique plays, and only on Auto contacts', () => {
    const N = 300;
    const rate = (progression: Build['progression']) => {
      const setup = prepared(late({ control: 1, agility: 1 }), opponents.netAttackers!);
      let n = 0, tier = 0;
      for (let i = 0; i < N; i += 1) {
        const p = play(setup, i, RACKET_D23_RPG_V4, progression);
        n += +techniquePoint(p);
        tier += +p.events.some(e => e.kind === 'stroke' && e.masteryWindow === 'tier');
      }
      return { n, tier };
    };
    const a1 = rate({ endurance: 0, angle: true }), a2 = rate({ endurance: 0, angle: true, mastery: { angle: 2 } }),
      a3 = rate({ endurance: 0, angle: true, mastery: { angle: 3 } });
    expect(a1.tier).toBe(0);
    expect(a2.n).toBeGreaterThan(a1.n * 3);
    expect(a3.n).toBeGreaterThan(a2.n);
    const r1 = rate({ endurance: 0, angle: false, tendency: 'net_attacker' }),
      r3 = rate({ endurance: 0, angle: false, tendency: 'net_attacker', mastery: { rush: 3 } });
    expect(r3.n).toBeGreaterThan(r1.n);
    expect(r3.tier).toBeGreaterThan(0);
    // A Manual intent is never rewritten, at any tier.
    const setup = prepared(BUILDS.waterAirHybrid, opponents.netAttackers!);
    const b = setupBuilds(setup, CONVERGENCE_SCALE);
    let manual = 0;
    for (let i = 0; i < 40; i += 1) {
      const p = new PracticePoint('serve', 5000 + i * 11, styleOf(setup.opponentPolicyV1!), b, 'near',
        { server: servers[i % 4], attempt: 1, deuce: i % 2 === 0 }, RACKET_D23_RPG_V4, undefined, setup.opponentPolicyV1);
      while (!p.result && p.tick < 14000) p.step(null, { x: 0.1, y: 0.9 }, { held: true });
      for (const e of p.events) if (e.kind === 'stroke' && e.actor === 'alex' && e.requested) {
        manual += 1; expect(e.tendency).toBeUndefined(); expect(e.softAngle).toBeUndefined(); expect(e.masteryWindow).toBeUndefined();
      }
    }
    expect(manual).toBeGreaterThan(0);
  }, 120000);

  it('DISPOSABLE comparison: equal-budget builds play differently and none is a win button', () => {
    const N = 400;
    const table: Record<string, Record<string, { win: number; technique: number }>> = {};
    for (const [o, policy] of Object.entries(opponents)) {
      table[o] = {};
      for (const [name, rpg] of Object.entries(BUILDS)) {
        const setup = prepared(rpg, policy);
        let win = 0, technique = 0;
        for (let i = 0; i < N; i += 1) { const p = play(setup, i); win += +(p.result?.winner === 'near'); technique += +techniquePoint(p); }
        table[o]![name] = { win: win / N, technique: technique / N };
      }
    }
    for (const row of Object.values(table)) {
      const wins = Object.values(row).map(c => c.win);
      expect(Math.max(...wins) - Math.min(...wins)).toBeLessThan(0.1);
      // The hybrid carries two techniques, so it plays one on more points than a one-technique specialist.
      expect(row.waterAirHybrid!.technique).toBeGreaterThan(row.waterSpecialist!.technique * 1.5);
      expect(row.allRound!.technique).toBe(0);
    }
  }, 300000);

  it('the racket model changes the same Water build in the same points', () => {
    const setups = [undefined, CONTROL_RACKET_V1, POWER_RACKET_V1].map(m => prepared(BUILDS.waterSpecialist, opponents.netAttackers!, m));
    let differs = 0;
    for (let i = 0; i < 60; i += 1) {
      const [s, c, p] = setups.map(s => JSON.stringify(play(s, i).events));
      differs += +(s !== c) + +(s !== p);
    }
    expect(differs).toBeGreaterThan(60);
  }, 60000);
});
