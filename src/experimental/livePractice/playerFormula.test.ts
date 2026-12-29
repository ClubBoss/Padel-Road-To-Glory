import { describe, expect, it } from 'vitest';
import { courtLawBuilds } from './courtLaw';
import { LEAGUE, leaguePair } from './league';
import { courtLawAxis, earnedAxis, makePlayer, ratingOf, rivalFor, strengthOf, TYPES, WEIGHT, winChance, xOfRating, type PlayerType } from './playerFormula';
import { missChance, SHOTS, smashNerve } from './shotSkill';

const kinds = Object.keys(TYPES) as PlayerType[], at = (level: number) => { const v = courtLawAxis(level); return { power: v, agility: v, control: v }; };

describe('one formula for every player', () => {
  it('turns a rating into stats and the stats back into the same rating, for any type', () => {
    for (let i = 0; i < 100; i++) { const rating = 800 + i * 9, p = makePlayer({ name: `Seat ${i}`, rating, type: kinds[i % kinds.length]! });
      expect(Math.abs(ratingOf(strengthOf(p.axes)) - rating)).toBeLessThan(15); for (const v of Object.values(p.axes)) expect(v).toBeGreaterThanOrEqual(0); }
    expect(makePlayer({ name: 'Ana', rating: 1300, type: 'wall' })).toEqual(makePlayer({ name: 'Ana', rating: 1300, type: 'wall' }));
    expect(makePlayer({ name: 'Ana', rating: 1300, type: 'wall' }).axes).not.toEqual(makePlayer({ name: 'Eva', rating: 1300, type: 'wall' }).axes);
  });
  it('reads gaps the way Elo does', () => {
    expect([0, 100, 200, 400].map(g => Math.round(100 * winChance(1300 + g, 1300)))).toEqual([50, 64, 76, 91]);
    expect(rivalFor(1300, .5)).toBe(1300); expect(Math.round(100 * winChance(1300, rivalFor(1300, .75)))).toBe(75);
    expect(xOfRating(ratingOf(42))).toBeCloseTo(42, 1); expect(earnedAxis(courtLawAxis(14))).toBeCloseTo(14, 5);
    expect(WEIGHT.power + WEIGHT.agility + WEIGHT.control).toBeCloseTo(1, 9);
  });
  it('rates every named pair, and the clubs rise', () => {
    const r = Object.keys(LEAGUE).map(name => leaguePair(name)!.rating), club = [0, 1, 2, 3].map(i => r.slice(i * 4, i * 4 + 4));
    expect(r).toHaveLength(19);
    for (const c of club) expect(c[3]).toBeGreaterThan(Math.max(c[0]!, c[1]!, c[2]!));
    for (let i = 1; i < 4; i++) expect(Math.min(...club[i]!)).toBeGreaterThan(Math.min(...club[i - 1]!));
  });
  it('gives a perk only under the mark', () => {
    const setup = { courtLawV1: 1 as const, frontierIndex: 3, champion: false, chemistry: 50, partnerId: 'partner_mateo', partnerMannerV1: 1 as const, rivalName: 'Bruno & Alba', styles: { near: 'balanced' as const, far: 'attacking' as const }, athletes: Array.from({ length: 4 }, () => ({ effective: { power: 14, agility: 14, control: 13 } })) };
    expect(courtLawBuilds(setup).mia).not.toHaveProperty('perk');
    expect(courtLawBuilds({ ...setup, shotSkillV1: 1 }).mia).toMatchObject({ shotSkill: 1, perk: { smash: 1.5 } });
  });
});
describe('one table for every shot', () => {
  it('never lets a shot be certain or hopeless, and skill always helps', () => {
    for (const [id, shot] of Object.entries(SHOTS)) {
      const row = [1, 5, 12, 25, 45, 72].map(l => missChance(shot, at(l), .4));
      for (const m of row) { expect(m).toBeGreaterThan(.01); expect(m).toBeLessThan(.55); }
      for (let i = 1; i < row.length; i++) expect(row[i]!, id).toBeLessThan(row[i - 1]!);
      expect(missChance(shot, at(12), 1)).toBeGreaterThan(missChance(shot, at(12), 0));
      expect(Object.values(shot.mix).reduce((a, b) => a + b)).toBeCloseTo(1, 9);
    }
  });
  it('keeps the harder shot harder, and pays for the risk', () => {
    const miss = (id: keyof typeof SHOTS) => missChance(SHOTS[id], at(8), .3);
    expect(miss('smash')).toBeGreaterThan(miss('bandeja')); expect(miss('bandeja')).toBeGreaterThan(miss('lob'));
    expect(miss('patient_bandeja')).toBeLessThan(miss('bandeja')); expect(miss('flat_drive')).toBeGreaterThan(miss('forehand'));
    expect(SHOTS.smash!.bite).toBeGreaterThan(SHOTS.volley_fh!.bite);
  });
  it('makes a beginner try the smash at the wrong moment more often', () => {
    expect(smashNerve(at(2), 'balanced')).toBeGreaterThan(2 * smashNerve(at(30), 'balanced'));
    expect(smashNerve(at(10), 'attacking')).toBeGreaterThan(smashNerve(at(10), 'defensive'));
  });
});
