import { describe, expect, it } from 'vitest';
import { createArchiveCareer } from '../v10g/sportFirst';
import { initializeFunctionalWorld, recordCareerWorld } from '../v10d/career';
import type { DeltaState } from '../w19/deltaEngine';
import { buildUpPair, ticketRecord } from './stakes';
import { deltaFrontier } from '../w19/deltaEngine';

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
  it('does not infer a first-ever meeting from a missing row in a progressed career', () => {
    const imported = { ...base, matchSeq: 12 };
    expect(ticketRecord(imported, 'Inez & Dani', false)?.text).toBe('No recorded sets yet');
    expect(ticketRecord(imported, 'Inez & Dani', true)?.text).toBe('Пока нет учтённых сетов');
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

describe('buildUpPair', () => {
  const club = deltaFrontier(base);
  const champ = club.champion.name;
  const [a, b] = club.ordinaryRivals;
  const next = { champion: true, rivalName: champ, live: true };
  it('waits for a real title wall: two losses and no win against the champions', () => {
    expect(buildUpPair(base, next, false)).toBeUndefined();
    const once = meet(base, champ, false);
    expect(buildUpPair(once, next, false)).toBeUndefined();
    const won = meet(meet(meet(base, champ, false), champ, false), champ, true);
    expect(buildUpPair(won, next, false)).toBeUndefined();
  });
  it('does not call an unrecorded alternative pair a first meeting', () => {
    const wall = meet(meet(base, champ, false), champ, false);
    expect(buildUpPair(wall, next, false)?.text).toMatch(/no recorded sets yet$/);
    expect(buildUpPair(wall, next, true)?.text).toMatch(/пока нет учтённых сетов$/);
  });
  it('offers the ordinary pair with the best recorded record at the same club', () => {
    let s = meet(meet(base, champ, false), champ, false);
    s = meet(meet(s, a!.name, false), b!.name, true);
    expect(buildUpPair({ ...s, cleared: 0 }, next, false)).toEqual({ name: b!.name, text: `Or a club set · ${b!.name} · you lead 1–0` });
    expect(buildUpPair(s, { ...next, champion: false }, false)).toBeUndefined();
    expect(buildUpPair(s, next, true)?.text).toBe(`Или клубный сет · ${b!.name} · вы ведёте 1–0`);
  });
});
