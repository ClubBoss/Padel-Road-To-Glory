import { describe, expect, it } from 'vitest';
import { buildApplause, CROWD_SAMPLE_RATE } from '../../adapters/audio/crowdSound';
import { PHONE_CUES } from '../../adapters/audio/soundFx';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { DELTA_ARENA_EVENTS, DELTA_ARENA_RIVALS } from '../w19/deltaEngine';
import { crowdReaction } from './courtSpectacle';
import { titleArt, titleAtStake, type StakeSetup } from './titleStake';

const final = (i: number): StakeSetup => ({ champion: true, frontierIndex: i, rivalName: FRONTIERS[i]!.champion.name });
const cup = (format: string, leg: number): StakeSetup => ({ champion: false, frontierIndex: 3, rivalName: 'Any', rankedCupEventV1: { format, leg } });
const own = (cleared: number, ids: readonly string[] = [], last = true) => ({ cleared, ids, last });

describe('the title a set is played for', () => {
  it('is the club of the career, once, and only in the set that decides it', () => {
    expect(titleAtStake(final(0), own(0))).toBe('club-0');
    expect(titleAtStake(final(3), own(3))).toBe('club-3');
    expect(titleAtStake(final(0), own(1))).toBeUndefined();
    expect(titleAtStake(final(3), own(4))).toBeUndefined();
    expect(titleAtStake(final(0), own(0, [], false))).toBeUndefined();
    expect(titleAtStake({ ...final(0), champion: false }, own(0))).toBeUndefined();
    expect(titleAtStake({ ...final(0), clubRevisitV1: 1 }, own(0))).toBeUndefined();
    expect(titleAtStake(final(0), undefined)).toBeUndefined();
  });
  it('is a medal of the Arena or a ranked cup the first time only', () => {
    for (const event of DELTA_ARENA_EVENTS) {
      const set = { champion: true, frontierIndex: 3, rivalName: DELTA_ARENA_RIVALS[event].name };
      expect(titleAtStake(set, own(4))).toBe(`medal-${event}`);
      expect(titleAtStake(set, own(4, [`medal-${event}`]))).toBeUndefined();
    }
    expect(titleAtStake(cup('cup-v1', 1), own(4))).toBe('cup-open');
    expect(titleAtStake(cup('cup-world-v1', 1), own(4, ['cup-open']))).toBe('cup-world');
    expect(titleAtStake(cup('cup-v1', 0), own(4))).toBeUndefined();
    expect(titleAtStake(cup('cup-v1', 1), own(4, ['cup-open']))).toBeUndefined();
  });
  it('has a picture for every title', () => {
    for (const id of ['club-0', 'club-1', 'club-2', 'club-3', ...DELTA_ARENA_EVENTS.map(e => `medal-${e}`), 'cup-open', 'cup-regional', 'cup-national', 'cup-world']) expect(titleArt(id), id).toMatch(/\.(webp|png)$/);
  });
  it('is louder and longer than any other win, and never answers a loss', () => {
    const won = { winner: 'near', fault: false, key: false, game: false, set: true, hits: 4 } as const;
    expect(crowdReaction(won)).toBe('big');
    expect(crowdReaction({ ...won, title: '/t.webp' })).toBe('roar');
    const roar = buildApplause('roar');
    expect(roar.length / CROWD_SAMPLE_RATE).toBeGreaterThan(5);
    expect(roar.every(v => Math.abs(v) <= 1)).toBe(true);
    const end = (k: 'set_win' | 'title_win') => Math.max(...PHONE_CUES[k].map(n => n[1] + n[2]));
    expect(end('title_win')).toBeGreaterThan(end('set_win') * 2);
  });
});
