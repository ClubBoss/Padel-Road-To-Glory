import { describe, expect, it } from 'vitest';
import type { RivalMemory, SetFact } from './model';
import { lostLead, remember, speak, validSaid, voiceFor, voiceIds, type Before } from './voices';

const fact = (more: Partial<SetFact> = {}): SetFact => ({ seq: 40, live: false, rival: 'Nora & Sam', won: true, gamesFor: 4, gamesAgainst: 2, champion: false, ranked: false, veteran: false, ...more });
const rival = (run: number): RivalMemory => ({ first: [1, 1, 4, 2], last: [30, run > 0 ? 1 : 0, 4, 2], run, plans: {}, best: [1, 1, 4, 0] });
const before = (more: Partial<Before> = {}): Before => ({ rival: rival(1), slump: 0, run: 0, ...more }), quiet = { met: 3, gap: 0, lead: 0 };
const loss = { won: false, gamesFor: 2, gamesAgainst: 4 };

describe('one voice after a set', () => {
  it('keeps silent after an ordinary set', () => {
    expect(voiceFor(fact(), before(), quiet)).toBeUndefined();
    expect(voiceFor(fact(loss), before(), quiet)).toBeUndefined();
  });
  it('speaks of what really happened, with its real number', () => {
    expect(voiceFor(fact(), before({ rival: rival(-4) }), quiet)).toEqual(['revenge', 4]);
    expect(voiceFor(fact(), before({ slump: 5 }), quiet)).toEqual(['relief', 5]);
    expect(voiceFor(fact(), before(), { ...quiet, gap: 3 })).toEqual(['comeback', 3]);
    expect(voiceFor(fact(), before({ run: 9 }), quiet)).toEqual(['streak', 10]);
    expect(voiceFor(fact({ gamesAgainst: 0 }), before({ rival: undefined }), quiet)).toEqual(['perfect', 0]);
    expect(voiceFor(fact(loss), before({ run: 7 }), quiet)).toEqual(['stopped', 7]);
    expect(voiceFor(fact(loss), before({ slump: 2 }), quiet)).toEqual(['slump', 3]);
    expect(voiceFor(fact(loss), before({ slump: 6 }), quiet)).toEqual(['hold', 7]);
    expect(voiceFor(fact(loss), before({ rival: rival(-2) }), quiet)).toEqual(['tease', 3]);
    expect(voiceFor(fact(loss), before(), { ...quiet, lead: 2 })).toEqual(['slipped', 2]);
  });
  it('lets the partner speak first of a new title and of a round number together', () => {
    expect(voiceFor(fact(), before({ run: 9 }), { ...quiet, crown: true, together: 25 })).toEqual(['crown', 0]);
    expect(voiceFor(fact(loss), before(), { ...quiet, together: 50 })).toEqual(['round', 50]);
    expect([9, 10, 11, 24, 25].map(together => voiceFor(fact(), before(), { ...quiet, together })?.[1])).toEqual([undefined, 10, undefined, undefined, 25]);
  });
  it('does not repeat the same plain remark after two sets in a row', () => {
    const tight = { ...loss, gamesFor: 3 };
    expect(voiceFor(fact(tight), before(), quiet)).toEqual(['inches', 0]);
    expect(voiceFor(fact(tight), before({ said: [39, 'inches', 0, 3] }), quiet)).toBeUndefined();
  });
  it('has a real sentence for every voice, partner and variant, and never names a plan', () => {
    for (const id of voiceIds) for (const who of ['partner_mateo', 'partner_sofia', 'partner_lucas', undefined]) for (let seq = 1; seq <= 12; seq++) {
      const text = speak(remember(seq, [id, 7]), who);
      expect(text).toMatch(/^[A-Z0-9“].*[.?!]$/);
      expect(text).not.toMatch(/undefined|Aggression|Defence|Standard|attack|defend/i);
    }
  });
  it('reads a lost lead and refuses damaged words', () => {
    expect([lostLead('aa/ab/bbb/bb/b/b/'.replace('ab/', 'aa/')), lostLead('b/b/')]).toEqual([2, 0]);
    expect(validSaid([4, 'edge', 0, 1], 4)).toBe(true);
    for (const bad of [[5, 'edge', 0, 1], [4, 'song', 0, 1], [4, 'edge', -1, 1], [4, 'edge', 0, 12], [4, 'edge', 0]]) expect(validSaid(bad, 4)).toBe(false);
  });
});
