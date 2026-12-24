import { describe, expect, it } from 'vitest';
import { newGame } from '../../../scripts/economy-pilot/playable';
import { HABITS } from '../careerWorld/scouting';
import { forgivingAim } from '../careerWorld/aimGuide';
import { MemoryAuthority } from '../liveSettlement/authority';
import { preparedLiveSetup } from '../liveSettlement/deltaAdapter';
import { LiveMatchRecorder, verifyLiveRecord } from '../liveSettlement/record';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { courtLawAxis, firstServer, formatPurse, LAW_STYLES, matchFormat, planFit } from './courtLaw';
import { criticalPointLabel, criticalPointStake } from './criticalPointStakes';
import { liveSetStatus } from './goldenPoint';
import { LiveSet } from './liveSet';
import { CONVERGENCE_SCALE } from './sportingSetup';

const near = { winner: 'near', reason: 'winner' } as never, far = { winner: 'far', reason: 'winner' } as never;
const src = (seq: number, frontierIndex: number, champion = false) => ({ courtLawV1: 1 as const, seq, frontierIndex, champion });

describe('Court law 1: length', () => {
  it('grows from three points to a full set and keeps every unmarked match a set', () => {
    expect([src(1, 0), src(3, 0), src(4, 0), src(9, 0, true), src(9, 1), src(12, 1, true), src(15, 2), src(20, 3), src(20, 2, true)].map(matchFormat))
      .toEqual(['points3', 'points3', 'games1', 'games2', 'games2', 'games3', 'games3', 'set', 'set']);
    expect(matchFormat({ seq: 1, frontierIndex: 0, champion: false })).toBe('set');
    expect(matchFormat(src(31, 0))).toBe('set');
    expect(matchFormat({ ...src(9, 1), clubRevisitV1: 1 })).toBe('set');
    expect(firstServer(src(4, 0))).toBe('far'); expect(firstServer(src(5, 0))).toBe('near');
  });
  it('ends on the third point, says match point and keeps the points as the score', () => {
    const set = new LiveSet('near', 'points3');
    set.record(near); set.record(near);
    const stake = criticalPointStake(liveSetStatus(set));
    expect(stake).toMatchObject({ kind: 'set', side: 'near', match: true });
    expect(criticalPointLabel(stake!, en => en)).toBe('Match point');
    set.record(far); expect(set.winner).toBeUndefined(); set.record(near);
    expect(set.winner).toBe('near'); expect(set.games).toEqual({ near: 3, far: 1 });
  });
  it('ends a two-game match at two games, 2:1 included', () => {
    const set = new LiveSet('near', 'games2');
    for (const r of [near, far, near]) for (let i = 0; i < 4; i++) set.record(r);
    expect(set.winner).toBe('near'); expect(set.games).toEqual({ near: 2, far: 1 });
  });
  it('pays Cash by length', () => { expect(formatPurse(1000, 'points3')).toBe(120); expect(formatPurse(1000, 'set')).toBe(1000); expect(formatPurse(1, 'points3')).toBe(1); });
});

describe('Court law 1: strength and plans', () => {
  it('gives the first levels much more than the last ones and never a loss', () => {
    const gain = (e: number) => courtLawAxis(e + 1) - courtLawAxis(e);
    for (let e = 0; e < 60; e++) expect(gain(e)).toBeGreaterThan(gain(e + 1));
    expect(gain(4)).toBeGreaterThan(3 * gain(20));
  });
  it('makes every plan the right one equally often and none of them right for a whole club', () => {
    const answers = FRONTIERS.map(f => [...f.ordinaryRivals, f.champion].map(p => (['attacking', 'balanced', 'defensive'] as const).find(s => planFit(s, LAW_STYLES[p.name]!) === 1)!));
    for (const club of answers) expect(new Set(club).size).toBeGreaterThan(1);
    for (const plan of ['attacking', 'balanced', 'defensive']) expect(answers.flat().filter(a => a === plan)).toHaveLength(4);
  });
  it('shows habits that tell the styles apart', () => {
    for (const [name, style] of Object.entries(LAW_STYLES)) { const net = HABITS[name]![0]; expect(net > 45 ? 'attacking' : net > 37 ? 'balanced' : 'defensive', name).toBe(style); }
  });
});

describe('Court law 1: a frozen match', () => {
  it('is stamped in Career World only, replays from its record and refuses a moved mark', async () => {
    const prepare = async (world: boolean) => { const g = newGame(new MemoryAuthority(), 'rpg3', false, false, 2, true, true, true, world), s = await g.open(7000123);
      const r = await g.writeSnapshot(s, { type: 'prepare', args: [false, 'balanced', undefined, undefined, 'Mia & Leo'], courtSideV1: 'left' } as never); if (r.status !== 'applied') throw Error(r.status); return r.snapshot.save; };
    expect((await prepare(false)).delta.draft).not.toHaveProperty('courtLawV1');
    const save = await prepare(true), setup = preparedLiveSetup(save.delta, save.rpg)!; expect(setup.courtLawV1).toBe(1);
    const rec = new LiveMatchRecorder(setup, CONVERGENCE_SCALE);
    while (!rec.finished) { const p = rec.newPoint(); while (!p.result && rec.withinBudget(p)) p.step(null); rec.complete(p); }
    const record = rec.build(); expect(Math.max(rec.set.games.near, rec.set.games.far)).toBe(3);
    expect(verifyLiveRecord(record).ok).toBe(true);
    const { courtLawV1: _, ...plain } = setup; expect(verifyLiveRecord({ ...record, setup: plain }).ok).toBe(false);
  });
});

describe('Forgiving aim', () => {
  it('leans a straight drag off the middle, keeps up and down, and caps a flat lob', () => {
    const deg = (v: { x: number; z: number }) => Math.atan2(Math.abs(v.x), Math.abs(v.z)) * 180 / Math.PI;
    for (let a = 0; a <= 90; a += 5) for (const z of [-1, 1]) { const { aim } = forgivingAim({ x: Math.sin(a * Math.PI / 180), z: z * Math.max(1e-6, Math.cos(a * Math.PI / 180)) });
      expect(Math.sign(aim.z)).toBe(z); expect(deg(aim)).toBeGreaterThan(11); expect(deg(aim)).toBeLessThan(z > 0 ? 51 : 62); expect(Math.hypot(aim.x, aim.z)).toBeCloseTo(1, 1); }
    expect(forgivingAim({ x: 0, z: -1 }, -1).aim.x).toBeLessThan(0); expect(forgivingAim({ x: 0, z: 0 }).aim).toEqual({ x: 0, z: 0 });
  });
});
