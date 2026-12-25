import { describe, expect, it } from 'vitest';
import { CHARGE_TICKS, chargeMobility, chargePace, hasChargeLawMark } from './chargeLaw';
import { courtLawBuilds } from './courtLaw';
import { PracticePoint, RACKET_COORDINATION_V1, replayPoint, type Build } from './simulation';

const build = (charge: boolean): Build => ({ power: 5, agility: 5, control: 5, ...(charge ? { charge: 1 as const } : {}) });
/** Alex receives a serve and holds the aim from the first moment. */
function held(charge: boolean) {
  const point = new PracticePoint('serve', 2, undefined, { alex: build(charge) }, 'near', { server: 'mia', attempt: 1, deuce: true }, RACKET_COORDINATION_V1);
  const track: { charge: number; mobility: number }[] = [];
  while (!point.result && track.length < 60 && point.tick < 900) {
    const alex = point.athletes[0]!;
    point.step(null, { x: .5, y: -1 }, { held: true });
    if ((alex.preparation ?? 0) > 0) track.push({ charge: alex.preparation!, mobility: alex.preparationMobility! });
    if (alex.stroke) break;
  }
  return { point, track };
}

describe('charge law 1', () => {
  it('fills a held stroke half as fast and slows the player evenly from the start', () => {
    const now = held(true).track, before = held(false).track;
    expect(now.length).toBeGreaterThan(20);
    expect(now[9]!.charge).toBeCloseTo(before[9]!.charge / 2, 5);
    expect(now[9]!.mobility).toBeLessThan(1); expect(before[9]!.mobility).toBe(1);
    for (let i = 1; i < now.length; i++) { expect(now[i]!.charge).toBeGreaterThanOrEqual(now[i - 1]!.charge); expect(now[i]!.mobility).toBeLessThanOrEqual(now[i - 1]!.mobility); }
    expect(CHARGE_TICKS).toBe(48); expect(chargeMobility(1)).toBeCloseTo(.66);
  });

  it('gives a fuller stroke a shorter flight', () => {
    expect(chargePace(1, 1)).toBeLessThan(1); expect(chargePace(.6, 1)).toBe(1); expect(chargePace(0, 1)).toBeGreaterThan(1);
  });

  it('replays a set exactly and leaves Auto alone', () => {
    const { point } = held(true);
    while (!point.result) point.step(null, null, { held: false });
    expect(replayPoint(JSON.parse(JSON.stringify(point.replayData()))).replayData()).toEqual(point.replayData());
    const auto = [true, false].map(charge => { const p = new PracticePoint('serve', 7, undefined, { alex: build(charge) }, 'near', { server: 'mia', attempt: 1, deuce: true }, RACKET_COORDINATION_V1); while (!p.result) p.step(null); return p; });
    expect(auto[0]!.events).toEqual(auto[1]!.events);
  });

  it('comes only with the mark', () => {
    const axes = { effective: { power: 20, agility: 20, control: 20 } };
    const setup = { courtLawV1: 1, shotSkillV1: 1, frontierIndex: 0, champion: false, chemistry: 50, styles: { near: 'balanced', far: 'balanced' }, athletes: [axes, axes, axes, axes] } as Parameters<typeof courtLawBuilds>[0];
    expect(courtLawBuilds(setup).alex).not.toHaveProperty('charge');
    const marked = courtLawBuilds({ ...setup, chargeLawV1: 1 });
    expect(marked.alex).toMatchObject({ charge: 1 }); expect(marked.mateo).not.toHaveProperty('charge');
    expect([hasChargeLawMark({ chargeLawV1: 2 }), hasChargeLawMark({})]).toEqual([true, false]);
  });
});
