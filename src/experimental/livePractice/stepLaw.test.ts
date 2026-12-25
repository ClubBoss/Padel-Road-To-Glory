import { describe, expect, it } from 'vitest';
import { courtLawBuilds } from './courtLaw';
import { hasStepLawMark } from './stepLaw';
import { PracticePoint, RACKET_COORDINATION_V1, replayPoint, type ActorId, type Build, type Direction } from './simulation';

const build = (step: boolean): Build => ({ power: 5, agility: 5, control: 5, ...(step ? { step: 1 as const } : {}) });
const serve = (step: boolean, server: ActorId, seed = 3) => new PracticePoint('serve', seed, undefined, { alex: build(step) }, server === 'alex' || server === 'mateo' ? 'far' : 'near', { server, attempt: 1, deuce: true }, RACKET_COORDINATION_V1);
const forward: Direction = { x: 0, z: -1 };
function ready(step: boolean, server: ActorId, input: Direction | null): number {
  const point = serve(step, server), from = point.athletes[0]!.z;
  while (point.hits === 0) point.step(input);
  return from - point.athletes[0]!.z;
}

describe('step law 1', () => {
  it('lets the thumb walk the player before the serve, unless the player serves', () => {
    for (const server of ['mia', 'mateo'] as const) { expect(ready(true, server, forward)).toBeGreaterThan(1.5); expect(ready(false, server, forward)).toBe(0); expect(ready(true, server, null)).toBe(0); }
    expect(ready(true, 'alex', forward)).toBe(0);
  });

  it('turns the player back sooner', () => {
    const ticks = (step: boolean) => { const point = new PracticePoint('reach', 7, undefined, { alex: build(step) }); while (point.ready) point.step(null); const me = point.athletes[0]!;
      Object.assign(me, { x: 2, z: 5, vx: 0, vz: 0, stroke: null }); for (let k = 0; k < 20; k++) point.step({ x: -1, z: 0 }); let n = 0; while (me.vx < 0) { point.step({ x: 1, z: 0 }); n++; } return n; };
    expect(ticks(true)).toBeLessThan(ticks(false) * .7);
  });

  it('leaves a point without a thumb alone and replays a led one exactly', () => {
    const play = (step: boolean, seed: number, led: boolean) => { const point = serve(step, 'mia', seed); while (!point.result && point.tick < 7000) point.step(led && point.tick % 60 < 25 ? { x: point.tick % 120 < 60 ? 1 : -1, z: -.5 } : null); return point; };
    for (const seed of [2, 3, 4, 5]) expect(JSON.stringify(play(true, seed, false).events)).toBe(JSON.stringify(play(false, seed, false).events));
    const point = play(true, 3, true);
    expect(replayPoint(JSON.parse(JSON.stringify(point.replayData()))).replayData()).toEqual(point.replayData());
    expect(JSON.stringify(point.events)).not.toBe(JSON.stringify(play(false, 3, true).events));
  });

  it('comes only with the mark and only for the player', () => {
    const axes = { effective: { power: 20, agility: 20, control: 20 } };
    const setup = { courtLawV1: 1, shotSkillV1: 1, chargeLawV1: 1, placeLawV1: 1, frontierIndex: 0, champion: false, chemistry: 50, styles: { near: 'balanced', far: 'balanced' }, athletes: [axes, axes, axes, axes] } as Parameters<typeof courtLawBuilds>[0];
    expect(courtLawBuilds(setup).alex).not.toHaveProperty('step');
    const marked = courtLawBuilds({ ...setup, stepLawV1: 1 });
    expect(marked.alex).toMatchObject({ step: 1 }); expect(marked.mateo).not.toHaveProperty('step'); expect(marked.mia).not.toHaveProperty('step');
    expect([hasStepLawMark({ stepLawV1: 2 }), hasStepLawMark({})]).toEqual([true, false]);
  });
});
