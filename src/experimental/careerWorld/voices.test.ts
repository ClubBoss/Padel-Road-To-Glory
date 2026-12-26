import { describe, expect, it } from 'vitest';
import { playCareer } from '../../../scripts/economy-pilot/playable';
import { BASE_SEED } from '../../../scripts/economy-pilot/trace';
import { incExtension, type IncSave } from '../incrementalV02/extension';
import { validInc } from '../incrementalV02/state';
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
  it('keeps a lead in games larger than the number of the set', () => {
    for (const said of [[1, 'slipped', 2, 1], [1, 'comeback', 5, 1], [2, 'slipped', 4, 2]] as const) expect(validSaid(said, said[0])).toBe(true);
    for (const bad of [[1, 'slipped', 100, 1], [1, 'comeback', -1, 1], [1, 'streak', 2, 1]]) expect(validSaid(bad, 1)).toBe(false);
  });
  it('leaves Home open after a first set lost from a lead', async () => {
    const ext = incExtension('phase2-200', 2, 'rpg3', true, true, true);
    let slipped = 0;
    // Real careers in which such a word falls after set 1 or 2. Every mark also saves the career and opens it again.
    for (const seed of [5, 15, 16, 19, 31]) await playCareer(BASE_SEED + seed, 'returning', 'rpg3', 2, 'mixed', (s, n) => {
      const said = s.inc!.world!.said;
      if (!said || said[0] !== n || said[2] <= n) return;
      slipped++;
      expect(validInc(s.inc, s.delta, 2)).toBe(true);
      expect(ext.act!(s, { op: 'world-drill', drill: ['power', 0] })).not.toBeNull();
      expect((ext.reconcile(s) as IncSave).inc!.world).toEqual(s.inc!.world);
    }, [1, 2], .6, 'collector', undefined, false, 2, true, false, { reputation: true, world: true, unified: true });
    expect(slipped).toBeGreaterThan(0);
  }, 60_000);
});
