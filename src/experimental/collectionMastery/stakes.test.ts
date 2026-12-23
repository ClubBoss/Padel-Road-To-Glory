import { describe, expect, it } from 'vitest';
import { createArchiveCareer } from '../v10g/sportFirst';
import { initializeFunctionalWorld, recordCareerWorld } from '../v10d/career';
import type { DeltaState } from '../w19/deltaEngine';
import { ticketRecord } from './stakes';

const base = initializeFunctionalWorld(createArchiveCareer(1700000000000, 'sport-stable'));
const meet = (s: DeltaState, rival: string, won: boolean): DeltaState => ({ ...s, world: recordCareerWorld(s, rival, false, won), matchSeq: s.matchSeq + 1 });
const lastSet = (s: DeltaState, rival: string, won: boolean, p: number, o: number): DeltaState => ({ ...s, last: { ...(s.last ?? {}),
  match: { opponentName: rival, seed: `${s.athlete.createdAtMs}:delta:${s.matchSeq}`, winner: won ? 'player_pair' : 'opponent_pair',
    finalScore: { gamesPlayer: p, gamesOpponent: o } } } as unknown as DeltaState['last'] });

describe('ticketRecord', () => {
  it('names a first meeting and nothing for no rival', () => {
    expect(ticketRecord(base, undefined, false)).toBeUndefined();
    expect(ticketRecord(base, 'Inez & Dani', false)).toEqual({ tone: 'first', text: 'First meeting' });
  });
  it('carries the recorded head-to-head and the very last set against them', () => {
    let s: DeltaState = meet(base, 'Inez & Dani', false);
    s = lastSet(s, 'Inez & Dani', false, 0, 4);
    expect(ticketRecord(s, 'Inez & Dani', false)).toEqual({ tone: 'trail', text: 'They lead 1–0 · first win still ahead · last set lost 0–4' });
    expect(ticketRecord(s, 'Inez & Dani', true)?.text).toBe('Они ведут 1–0 · первая победа впереди · прошлый сет: поражение 0–4');
    s = meet(s, 'Inez & Dani', true);
    expect(ticketRecord(s, 'Inez & Dani', false)).toEqual({ tone: 'level', text: 'Level 1–1' });
    s = meet(meet(s, 'Inez & Dani', true), 'Other Pair', false);
    expect(ticketRecord(s, 'Inez & Dani', false)).toEqual({ tone: 'lead', text: 'You lead 2–1' });
  });
});
