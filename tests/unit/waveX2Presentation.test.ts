import { describe, expect, it } from 'vitest';
import { createArchiveCareer } from '../../src/experimental/v10g/sportFirst';
import { FRONTIERS } from '../../src/experimental/w181/idleBattlerEngine';
import {
  canPlayChampion,
  DELTA_ARENA_RIVALS,
  lockDeltaTactic,
  prepareDeltaMatch,
  settleDeltaMatch,
  type DeltaState,
} from '../../src/experimental/w19/deltaEngine';
import { resolvePairArt } from '../../src/experimental/waveX2/waveX2Assets';
import { earnedCaseForLastSet, nextMatch, pairStyle } from '../../src/experimental/waveX2/waveX2Model';

const NOW = 1_800_000_000_000;
const ALL_PAIRS = [
  ...FRONTIERS.flatMap(f => [...f.ordinaryRivals.map(r => r.name), f.champion.name]),
  ...Object.values(DELTA_ARENA_RIVALS).map(r => r.name),
];

const settle = (s: DeltaState, n = nextMatch(s)) =>
  settleDeltaMatch(lockDeltaTactic(prepareDeltaMatch(s, n.champion, 'balanced', undefined, false, n.ordinaryName), 'balanced'), 'balanced');

describe('Wave X.2 honest presentation', () => {
  it('never shows one painted portrait for two different named pairs', () => {
    const bySrc = new Map<string, string[]>();
    for (const name of ALL_PAIRS) {
      const art = resolvePairArt(name);
      if (art.kind === 'portrait') bySrc.set(art.src, [...(bySrc.get(art.src) ?? []), name]);
    }
    for (const names of bySrc.values()) expect(names).toHaveLength(1);
    expect(bySrc.size).toBe(4);
  });

  it('gives every pair without its own portrait a crest with its own initials', () => {
    const crest = resolvePairArt('Camila & Diego');
    expect(crest).toMatchObject({ kind: 'crest', initials: 'CD' });
    for (const name of ALL_PAIRS) expect(pairStyle(name)).toBeTruthy();
  });

  it('the Home ticket names exactly the rival that one-tap Play prepares', () => {
    let s = createArchiveCareer(NOW, 'sport-stable');
    for (let i = 0; i < 6; i += 1) {
      const n = nextMatch(s);
      const prepared = prepareDeltaMatch(s, n.champion, 'balanced', undefined, false, n.ordinaryName);
      expect(prepared.draft?.rivalName).toBe(n.rivalName);
      expect(prepared.draft?.champion).toBe(canPlayChampion(s));
      s = settle(s, n);
    }
  });

  it('reports the earned case of the set just settled without changing its receipt', () => {
    const seeds = Array.from({ length: 12 }, (_, i) => createArchiveCareer(NOW - i * 1000, 'sport-stable'));
    const won = seeds.map(s => settle(s)).find(s => s.last?.match.winner === 'player_pair');
    expect(won).toBeDefined();
    const earned = earnedCaseForLastSet(won!);
    expect(earned?.kind).toBe('earned');
    expect(earned?.seq).toBe(won!.matchSeq);
    expect(earned).toBe(won!.archive!.cases.at(-1));
    // The next set (whatever its outcome) no longer reports the first-win case.
    expect(earnedCaseForLastSet(settle(won!))?.seq).not.toBe(earned?.seq);
  });
});
