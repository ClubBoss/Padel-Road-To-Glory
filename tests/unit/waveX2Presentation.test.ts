import { describe, expect, it } from 'vitest';
import { createArchiveCareer } from '../../src/experimental/v10g/sportFirst';
import { FRONTIERS } from '../../src/experimental/w181/idleBattlerEngine';
import {
  canPlayChampion,
  inviteDeltaTrial,
  startDeltaTour,
  DELTA_ARENA_RIVALS,
  DELTA_ARENA_EVENTS,
  lockDeltaTactic,
  prepareDeltaMatch,
  settleDeltaMatch,
  type DeltaState,
} from '../../src/experimental/w19/deltaEngine';
import { startCoach, startHomeProgram, toggleHomeProgram } from '../../src/experimental/v10c/development';
import { resolvePairArt } from '../../src/experimental/waveX2/waveX2Assets';
import { activePartner, earnedCaseForLastSet, matchIntent, nextMatch, pairStyle, trainingClock } from '../../src/experimental/waveX2/waveX2Model';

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

  it('preserves an explicit ordinary and trial pairing when a title is available', () => {
    const base = { ...createArchiveCareer(NOW, 'sport-stable'), cleared: 1, localWins: 2 };
    const s = inviteDeltaTrial(base, 'partner_sofia');
    const name = FRONTIERS[1]!.ordinaryRivals[0]!.name;
    const ordinary = matchIntent(s, { kind: 'ordinary', name })!;
    expect(ordinary).toMatchObject({ rivalName: name, ordinaryName: name, champion: false, live: true });
    expect(activePartner(s, ordinary.champion).id).toBe('partner_sofia');
    const prepared = prepareDeltaMatch(s, ordinary.champion, 'patient_defense', ordinary.arenaEvent, ordinary.elite, ordinary.ordinaryName);
    expect(prepared.draft).toMatchObject({ rivalName: name, partnerId: 'partner_sofia', plan: 'patient_defense' });
    expect(matchIntent(prepared, { kind: 'title' })?.rivalName).toBe(name);
    const title = matchIntent(s, { kind: 'title' })!;
    expect(title).toMatchObject({ rivalName: FRONTIERS[1]!.champion.name, champion: true, live: true });
    expect(activePartner(s, title.champion).id).toBe('partner_mateo');
  });

  it('rejects unavailable choices and does not project a cup or tour as a Live set', () => {
    const fresh = createArchiveCareer(NOW, 'sport-stable');
    expect(matchIntent(fresh, { kind: 'title' })).toBeNull();
    expect(matchIntent(fresh, { kind: 'ordinary', name: 'Unknown' })).toBeNull();
    expect(matchIntent(fresh, { kind: 'cup', event: 'glass' })).toBeNull();
    const ordinary = FRONTIERS[0]!.ordinaryRivals[0]!.name;
    const arena = { ...fresh, cleared: FRONTIERS.length, localWins: 2, arenaMedals: [...DELTA_ARENA_EVENTS] };
    expect(matchIntent(arena, { kind: 'ordinary', name: ordinary })).toBeNull();
    const tour = startDeltaTour(arena, 'styles');
    expect(tour.tour?.active?.format).toBe('styles');
    expect(matchIntent(tour, { kind: 'cup', event: 'glass' })).toMatchObject({
      champion: true, arenaEvent: 'glass', rivalName: DELTA_ARENA_RIVALS.glass.name, live: false,
    });
  });

  it('uses the current saved clock for active, manual pause and match-held training', () => {
    const en = (text: string) => text;
    const fresh = createArchiveCareer(NOW, 'sport-stable');
    const running = startHomeProgram(fresh, 'power');
    const paused = toggleHomeProgram(running);
    const coach = startCoach(fresh, 'agility');
    const reserve = (s: DeltaState) => prepareDeltaMatch(s, false, 'balanced');
    expect(trainingClock(running, running.development!.home!, en)).toBe('60s');
    expect(trainingClock(paused, paused.development!.home!, en)).toBe('Paused');
    expect(trainingClock(reserve(running), running.development!.home!, en)).toBe('Paused for match');
    expect(trainingClock(reserve(paused), paused.development!.home!, en)).toBe('Paused');
    expect(trainingClock(coach, coach.development!.coach!, en)).toBe('30s');
    expect(trainingClock(reserve(coach), coach.development!.coach!, en)).toBe('Paused for match');
    const concurrent = startCoach(running, 'agility');
    expect(trainingClock(concurrent, concurrent.development!.home!, en)).toBe('Paused for coach');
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
