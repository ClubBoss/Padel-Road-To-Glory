import { describe, expect, it } from 'vitest';
import { courtLawBuilds } from './courtLaw';
import { hasPlaceLawMark, OPEN_ROOM, passingRoom, placeBite } from './placeLaw';
import { PracticePoint, RACKET_COORDINATION_V1, replayPoint, type Aim, type Build } from './simulation';

const build = (place: boolean): Build => ({ power: 5, agility: 5, control: 5, ...(place ? { place: 1 as const } : {}) });
function play(place: boolean, seed: number, aim: Aim | null) {
  const point = new PracticePoint('serve', seed, undefined, { alex: build(place) }, 'near', { server: 'mia', attempt: 1, deuce: true }, RACKET_COORDINATION_V1);
  while (!point.result && point.tick < 7000) point.step(null, aim, { held: Boolean(aim) && point.ball.hitter === 'far' });
  return point;
}

describe('place law 1', () => {
  it('measures the room between the line of a drive and the nearest rival it passes', () => {
    const from = { x: 0, z: 6 }, rivals = [{ x: -2, z: -3 }, { x: 2, z: -3 }];
    expect(passingRoom(from, { x: 0, z: -8 }, rivals)).toBeCloseTo(2);
    expect(passingRoom(from, { x: 3.1, z: -8 }, rivals)).toBeLessThan(.1);
    // The ball lands in front of a rival who stands deep: the landing place counts.
    expect(passingRoom(from, { x: 3, z: -4 }, [{ x: 0, z: -9 }])).toBeCloseTo(3);
  });

  it('rewards room, answers a ball at a body, and has two ends', () => {
    expect(placeBite(0)).toBeLessThan(0); expect(placeBite(OPEN_ROOM)).toBeGreaterThan(5);
    for (let room = 0; room < 3; room += .1) expect(placeBite(room + .1)).toBeGreaterThanOrEqual(placeBite(room));
    expect(placeBite(9)).toBe(placeBite(3));
  });

  it('leaves Auto and lobs alone, changes aimed drives, and replays exactly', () => {
    const events = (place: boolean, seed: number, aim: Aim | null) => JSON.stringify(play(place, seed, aim).events), seeds = [2, 3, 4, 5, 6, 7, 8, 9];
    for (const seed of seeds) { expect(events(true, seed, null)).toBe(events(false, seed, null)); expect(events(true, seed, { x: .5, y: 1 })).toBe(events(false, seed, { x: .5, y: 1 })); }
    expect(seeds.some(seed => events(true, seed, { x: .5, y: -1 }) !== events(false, seed, { x: .5, y: -1 }))).toBe(true);
    const point = play(true, 3, { x: .5, y: -1 });
    expect(replayPoint(JSON.parse(JSON.stringify(point.replayData()))).replayData()).toEqual(point.replayData());
  });

  it('comes only with the mark', () => {
    const axes = { effective: { power: 20, agility: 20, control: 20 } };
    const setup = { courtLawV1: 1, shotSkillV1: 1, chargeLawV1: 1, frontierIndex: 0, champion: false, chemistry: 50, styles: { near: 'balanced', far: 'balanced' }, athletes: [axes, axes, axes, axes] } as Parameters<typeof courtLawBuilds>[0];
    expect(courtLawBuilds(setup).alex).not.toHaveProperty('place');
    const marked = courtLawBuilds({ ...setup, placeLawV1: 1 });
    expect(marked.alex).toMatchObject({ place: 1 }); expect(marked.mateo).not.toHaveProperty('place'); expect(marked.mia).not.toHaveProperty('place');
    expect([hasPlaceLawMark({ placeLawV1: 2 }), hasPlaceLawMark({})]).toEqual([true, false]);
  });
});
