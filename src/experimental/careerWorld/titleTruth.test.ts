import { describe, expect, it } from 'vitest';
import { createDelta, type DeltaState } from '../w19/deltaEngine';
import type { RankedCupV1 } from '../longTerm/rankedCup';
import type { LiveMatchRecord } from '../liveSettlement/record';
import { freshWorldBlock, rememberSetForm, settleWorld } from './model';

const base = createDelta(1950), seq = 99, rival = 'Santi & Clara';
const before = { matchSeq: seq - 1, cleared: 4, medals: 2 };
const memory = () => freshWorldBlock({ ...base, matchSeq: seq - 1 });
const delta = (patch: Partial<DeltaState> = {}): DeltaState => ({ ...base, cleared: 4, matchSeq: seq, ...patch });
const quick = (champion: boolean, advanced: boolean, event?: string) => ({ champion, advanced, arenaEvent: event,
  match: { events: [], seed: `${base.athlete.createdAtMs}:delta:${seq}`, winner: 'player_pair', opponentName: rival, finalScore: { gamesPlayer: 4, gamesOpponent: 2 } } }) as unknown as DeltaState['last'];
const live = (patch: object = {}) => ({ matchId: 'final', setupDigest: 'set-up', setup: { seq, seed: `${base.athlete.createdAtMs}:delta:${seq}`, rivalName: rival, styles: { near: 'attacking' }, champion: false, ...patch },
  outcome: { winner: 'near', finalScore: { gamesPlayer: 4, gamesOpponent: 2 } } }) as LiveMatchRecord;
const leg = { won: true, seq, matchId: 'final', rivalId: 'pair', setupDigest: 'set-up', gamesFor: 4, gamesAgainst: 2 };
const championCup = { ordinal: 1, legs: [{ ...leg, seq: seq - 1, matchId: 'semi' }, leg] };
const book = (completed: unknown[]) => ({ completed }) as unknown as RankedCupV1;

describe('first title chronology uses only this settlement, never missing history as evidence', () => {
  it('a win after a lost journal cannot re-date any existing club, medal or ranked title', () => {
    const d = delta({ last: quick(false, false), arenaMedals: ['glass', 'precision'] });
    const w = settleWorld({ delta: d, rankedCupV1: book([championCup]) }, memory(), 0, before);
    expect(w.titles).toEqual([]); expect(w.rivals[rival]?.last).toEqual([seq, 1, 4, 2]);
  });
  it('records just the newly cleared club, once, for a Quick receipt or signed Live setup', () => {
    for (const host of [{ delta: delta({ last: quick(true, true) }) },
      { delta: delta(), result: { source: 'live', record: live({ champion: true, frontierIndex: 3 }) } }]) {
      const snap = { ...before, cleared: 3 };
      const w = settleWorld(host, memory(), 0, snap);
      expect(w.titles).toEqual([['club-3', seq, rival, 4, 2]]);
      expect(settleWorld(host, JSON.parse(JSON.stringify(w)), 0, snap)).toEqual(w);
      expect(settleWorld(host, memory(), 0, { ...snap, matchSeq: seq - 2 }).titles).toEqual([]);
    }
  });
  it('a new Arena medal may be recorded but repeat wins cannot acquire a new first-win date', () => {
    const d = delta({ arenaMedals: ['glass', 'precision', 'overhead'], last: quick(true, false, 'overhead') });
    expect(settleWorld({delta: d}, memory(), 0, before).titles).toEqual([['medal-overhead', seq, rival, 4, 2]]);
    expect(settleWorld({delta: d}, memory(), 0, {...before, medals: 3}).titles).toEqual([]);
  });
  it('requires the first completed cup final of that tier, bound to the exact Live match', () => {
    const record = live({ rankedCupEventV1: { format: 'cup-v1', ordinal: 1, leg: 1, rivalId: 'pair' } });
    const settle = (cups: unknown[]) => settleWorld({delta: delta(), result: {source: 'live', record}, rankedCupV1: book(cups)}, memory(), 0, before);
    expect(settle([championCup]).titles).toEqual([['cup-open', seq, rival, 4, 2]]);
    expect(settle([{ ...championCup, legs: [leg, { ...leg, matchId: 'old' }] }]).titles).toEqual([]);
    expect(settle([{ ...championCup, ordinal: 0 }, championCup]).titles).toEqual([]);
    expect(settle([{ ...championCup, legs: [{ ...leg, won: false }, leg] }]).titles).toEqual([]);
  });
  it('only the exact verified Live record carries form or points; Quick never reuses those facts', () => {
    const record = live(); rememberSetForm(record, []);
    const scored = (source: string, r: LiveMatchRecord) => settleWorld({delta: delta({last: quick(false, false)}), result: {source, record: r}}, memory(), 0, before);
    expect(scored('live', record).form).toHaveLength(1);
    expect(scored('live', { ...record }).form).toHaveLength(0);
    expect(scored('canonical', record).form).toHaveLength(0);
    expect(scored('live',record).path).toBeUndefined();
  });
});
