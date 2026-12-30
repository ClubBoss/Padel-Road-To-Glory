import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { newGame } from '../../../scripts/economy-pilot/playable';
import { BASE_SEED } from '../../../scripts/economy-pilot/trace';
import { MemoryAuthority } from '../liveSettlement/authority';
import type { CandidateAction } from '../liveSettlement/candidateCareer';
import { preparedLiveSetup } from '../liveSettlement/deltaAdapter';
import { CONVERGENCE_SCALE, setupBuilds, type SportingSetup } from '../livePractice/sportingSetup';
import type { OwnLuck, PracticeEvent } from '../livePractice/simulation';
import { missChance, shotRow } from '../livePractice/shotSkill';
import { LiveMatchRecorder, verifyLiveRecord } from '../liveSettlement/record';
import { bringGrown, CourtGrowth, GROWN_ROWS, growthOfSet, GrowthWatch, grownRow, rememberGrown, rememberLuck, validGrown, type GrownRow } from './growthShot';
import { GrowthLine, GrowthNote } from './GrowthNote';

const first = await (async () => {
  const career = newGame(new MemoryAuthority(), 'rpg3', false, false, 2, true, true, true, true), s = await career.open(BASE_SEED);
  const r = await career.writeSnapshot(s, { type: 'prepare', args: [false, 'balanced'], courtSideV1: 'right' } as CandidateAction);
  if (r.status !== 'applied') throw new Error(r.status);
  return preparedLiveSetup(r.snapshot.save.delta, r.snapshot.save.rpg)!;
})();
/** The same set for an athlete who has trained: Control 5 to 12 in four sets. */
const at = (seq: number, control: number, racket = 0): SportingSetup => ({ ...first, seq, kitLawV1: { ...first.kitLawV1!, bare: { ...first.kitLawV1!.bare, control }, points: { power: 0, agility: 0, control: racket } } });
const now = at(9, 12), rows = [grownRow(at(5, 5))!, grownRow(at(7, 11))!];
const build = (s: SportingSetup) => setupBuilds(s, CONVERGENCE_SCALE).alex!;
const chance = (s: SportingSetup) => missChance(shotRow('forehand'), build(s), .4, build(s).perk?.forehand);
const luck = (draw: number, extra: Partial<OwnLuck> = {}): OwnLuck => ({ tick: 100, x: 1, y: 1, z: 6, draw, missed: draw < chance(now), action: 'forehand', stretch: .4, build: build(now), ...extra });

describe('a stroke that growth has won', () => {
  it('names the last athlete who would have missed the ball, and the attribute', () => {
    const watch = GrowthWatch.for(now, rows)!;
    expect(watch.read(luck((chance(now) + chance(at(7, 11))) / 2))).toMatchObject({ ago: 2, source: 'control', from: 11, to: 12 });
    expect(watch.read(luck((chance(at(7, 11)) + chance(at(5, 5))) / 2))).toMatchObject({ ago: 4, source: 'control', from: 5, to: 12 });
  });
  it('is silent about a miss, an easy ball and an athlete who has not changed', () => {
    const watch = GrowthWatch.for(now, rows)!;
    expect(watch.read(luck(chance(now) / 2))).toBeUndefined();
    expect(watch.read(luck(chance(at(5, 5)) + .01))).toBeUndefined();
    expect(GrowthWatch.for(now, [grownRow(at(8, 12))!])).toBeUndefined();
    expect(GrowthWatch.for(now, undefined)).toBeUndefined();
  });
  it('gives the credit to the gear when the gear did it', () => {
    const dressed = at(9, 5, 4), watch = GrowthWatch.for(dressed, rows.slice(0, 1))!;
    expect(watch.read(luck((chance(dressed) + chance(at(5, 5))) / 2, { build: build(dressed), missed: false }))).toMatchObject({ source: 'gear', ago: 4 });
  });
  it('keeps the last sets only and refuses a broken memory', () => {
    let kept: readonly GrownRow[] | undefined;
    for (let seq = 1; seq <= GROWN_ROWS + 5; seq++) kept = rememberGrown(kept, at(seq, 5));
    expect(kept).toHaveLength(GROWN_ROWS); expect(kept![0]![0]).toBe(6);
    expect(rememberGrown(kept, at(GROWN_ROWS + 5, 5))).toEqual(kept);
    expect(validGrown(kept, GROWN_ROWS + 5)).toBe(true); expect(validGrown(kept, 10)).toBe(false);
    for (let seq = GROWN_ROWS + 6; seq <= 400; seq++) kept = rememberGrown(kept, at(seq, 5));
    expect(kept!.map(r => r[0]).slice(0, 13)).toEqual([100, 125, 150, 175, 200, 225, 250, 275, 300, 325, 350, 375, 381]);
    expect(kept!.length).toBeLessThanOrEqual(GROWN_ROWS + 12); expect(validGrown(kept, 400)).toBe(true);
    expect(validGrown([[1, [1, 2], [0, 0, 0], [0, 0, 0]]], 5)).toBe(false); expect(validGrown([rows[1], rows[0]], 9)).toBe(false);
  });
});

describe('on court and on the result', () => {
  const floor = (tick: number, z = -7) => ({ kind: 'surface', tick, surface: 'floor', x: 0, y: 0, z }) as unknown as PracticeEvent;
  const saved = () => luck((chance(at(7, 11)) + chance(at(5, 5))) / 2);
  it('tells one stroke a set, only after a won point, and each step of growth once', () => {
    bringGrown(rows);
    const set = CourtGrowth.for(now)!;
    set.tick(saved()); expect(set.end([floor(150)], true)).toBeUndefined();
    set.tick(saved()); expect(set.end([floor(150, 3)], false)).toBeUndefined();
    set.tick(saved()); expect(set.end([floor(150)], false)).toMatchObject({ ago: 4, end: { z: -7, seconds: 50 / 60 } });
    set.tick(saved()); expect(set.end([floor(150)], false)).toBeUndefined();
    const next = CourtGrowth.for(now)!; next.tick(saved()); expect(next.end([floor(150)], false)).toBeUndefined();
    bringGrown(undefined); expect(CourtGrowth.for(now)).toBeUndefined();
  });
  it('counts the strokes of the set just verified and of no other', () => {
    rememberLuck('this', [saved(), { ...saved(), tick: 200 }, luck(.99)]);
    const growth = growthOfSet({ matchId: 'this', setup: now }, rows)!;
    expect(growth).toMatchObject({ count: 2, ago: 4 });
    expect(growthOfSet({ matchId: 'other', setup: now }, rows)).toBeUndefined();
    expect(renderToStaticMarkup(<GrowthLine growth={growth} />)).toContain('You made 2 shots you would have missed up to 4 sets ago');
    expect(renderToStaticMarkup(<GrowthNote shot={growth.top} />)).toMatch(/4 sets ago you’d have missed that.*Control.*5 → 12/);
  });
  it('the verified set hands over every stroke with its draw and leaves the record as it was', () => {
    const r = new LiveMatchRecorder(first, CONVERGENCE_SCALE); let strokes = 0;
    while (!r.finished) { const p = r.newPoint(); let seen: unknown; while (!p.result && r.withinBudget(p)) { p.step(null, null); if (p.lastOwnLuck && p.lastOwnLuck !== seen) { seen = p.lastOwnLuck; strokes++; } } r.complete(p); }
    const record = r.build(), checked = verifyLiveRecord(record);
    expect(checked.ok).toBe(true); if (!checked.ok) return;
    expect(checked.points.flatMap(p => p.luck)).toHaveLength(strokes);
    expect(JSON.stringify(record)).not.toContain('"draw"');
  });
});
