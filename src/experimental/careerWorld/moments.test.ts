import { beforeAll, describe, expect, it } from 'vitest';
import { playCareer } from '../../../scripts/economy-pilot/playable';
import { BASE_SEED } from '../../../scripts/economy-pilot/trace';
import type { IncSave } from '../incrementalV02/extension';
import type { DeltaState } from '../w19/deltaEngine';
import { validWorld, type SetFact, type WorldBlock } from './model';
import { closedGap, momentOf, momentsOf, rememberMoments, rememberPeaks, validMoments } from './moments';
import { chronicle } from './view';

const fact = (seq: number, won: boolean, rival = 'A & B') => ({ seq, won, rival, gamesFor: won ? 6 : 3, gamesAgainst: won ? 3 : 6 }) as SetFact;
const none = {} as DeltaState, against = (played: number, won: number) => ({ world: { rivals: { 'A & B': { played, won } } } }) as unknown as DeltaState;

describe('sporting moments', () => {
  it('keeps only the longest number of one run and tells a new one only when it is a record', () => {
    let kept: Parameters<typeof rememberMoments>[0] = {}, seq = 0;
    const play = (n: number, won: boolean) => { for (let i = 0; i < n; i++) kept = rememberMoments(kept, fact(++seq, won), none, undefined); };
    play(4, true); expect(kept.moments).toBeUndefined();
    play(3, true); expect(kept.moments).toEqual([['run-7', 7]]);
    play(1, false); play(7, true); expect(kept.moments).toEqual([['run-7', 7]]);
    play(2, true); expect(kept.moments).toEqual([['run-7', 7], ['run-9', 17]]); expect(kept.streak).toEqual([9, 9]);
    expect(validMoments({ ...kept, seq })).toBe(true);
  });
  it('tells the lead over a pair once, at the set that took it, and only after real losses', () => {
    expect(rememberMoments({}, fact(3, true), against(3, 2), undefined).moments).toBeUndefined();
    const led = rememberMoments({}, fact(9, true), against(7, 4), undefined);
    expect(led.moments).toEqual([['lead:A & B', 9]]);
    expect(rememberMoments(led, fact(11, true), against(9, 5), undefined).moments).toEqual([['lead:A & B', 9], ['wins-5:A & B', 11]]);
    expect(rememberMoments({}, fact(9, false), against(7, 4), undefined).moments).toBeUndefined();
  });
  it('dates round numbers of a rivalry and of a pair in the set that reaches them', () => {
    const mate = (played: number) => ({ athlete: { story: { pairHistory: { partner_sofia: { played, wins: 1, sessions: 0 } } } } }) as unknown as DeltaState, us = { ...fact(30, false), partner: 'partner_sofia' };
    const kept = rememberMoments({}, us, mate(25), undefined);
    expect(kept.moments).toEqual([['pair-25:partner_sofia', 30]]); expect(validMoments({ ...kept, seq: 30 })).toBe(true);
    expect(momentOf(kept.moments![0]!)).toMatchObject({ kind: 'pair', partner: 'partner_sofia', title: ['25 sets with Sofia Navarro', 'Sofia Navarro: сетов вместе 25'] });
    expect(rememberMoments({}, us, mate(26), undefined).moments).toBeUndefined(); // a passed number is never written later
  });
  it('reads the closed gap from who won each game', () => {
    expect(closedGap('b/b/b/a/a/a/a/')).toBe(3); expect(closedGap('a/a/a/')).toBe(0);
    const kept = rememberMoments({}, fact(2, true), none, 'b/b/b/b/a/a/a/a/a/');
    expect(kept.moments).toEqual([['gap-4', 2]]);
    expect(rememberMoments(kept, fact(3, true), none, 'b/b/b/a/a/a/a/').moments).toEqual(kept.moments);
    expect(rememberMoments({}, fact(2, false), none, 'b/b/b/b/').moments).toBeUndefined();
  });
  it('never dates a peak it did not see being reached', () => {
    const world = { seq: 40 } as WorldBlock, first = rememberPeaks(world, { power: 2, agility: 0, control: 1 });
    expect(first.moments).toBeUndefined();
    expect(rememberPeaks({ ...first, seq: 41 }, { power: 3, agility: 0, control: 1 }).moments).toEqual([['peak-power-3', 41]]);
    expect(rememberPeaks(first, undefined)).toBe(first);
  });
  it('refuses a damaged record', () => {
    for (const bad of [{ moments: [['run-0', 1]] }, { moments: [['run-5', 9]] }, { moments: [['run-5', 2], ['run-5', 3]] }, { moments: [['gap-3', 3], ['run-5', 2]] }, { streak: [3, 2] }, { peaks: { power: 1 } }, { moments: 4 }])
      expect(validMoments({ seq: 5, ...bad } as never)).toBe(false);
    expect(validMoments({ seq: 5 })).toBe(true);
  });
});

describe('a long career', () => {
  const saves = new Map<number, IncSave>();
  beforeAll(async () => { const want = [100, 300, 500]; await playCareer(BASE_SEED, 'returning', 'rpg3', 500, 'mixed', (s, n) => { if (want.includes(n)) saves.set(n, s); }, want, .6, 'top', undefined, false, 2, true, false,
    { reputation: true, projects: true, clips: true, world: true, unified: true }); }, 90_000);
  it('keeps a valid, small and dated record that every page can show', () => {
    for (const [n, s] of saves) {
      const world = s.inc!.world!, rows = momentsOf(world);
      expect(validWorld(JSON.parse(JSON.stringify(world)), n)).toBe(true);
      expect(rows.length).toBeLessThan(100); expect(rows.some(r => r.kind === 'century')).toBe(true);
      for (const row of rows) expect(row.title[1]).not.toMatch(/undefined|NaN/);
    }
    expect((saves.get(500)!.inc!.world!.moments ?? []).map(momentOf).some(m => m.kind === 'peak')).toBe(true);
  });
  it('has something to tell at least every 25 sets', () => {
    const inc = saves.get(500)!.inc!, seqs = [...new Set(chronicle(inc.world!, inc.career!.log.map(([id, seq]) => [[id, id], seq, false] as const)).map(r => r.seq))].sort((a, b) => a - b);
    expect(Math.max(...seqs.map((q, i) => q - (seqs[i - 1] ?? 0)))).toBeLessThanOrEqual(25);
  });
});
