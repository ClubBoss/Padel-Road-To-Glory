import { describe, expect, it } from 'vitest';
import type { LiveMatchRecord } from '../liveSettlement/record';
import { initializeFunctionalWorld, recordCareerWorld } from '../v10d/career';
import { createArchiveCareer } from '../v10g/sportFirst';
import type { DeltaState } from '../w19/deltaEngine';
import type { WaveXRewardInfo } from '../waveX/WaveXCareerView';
import { matchIntent, nextMatch } from '../waveX2/waveX2Model';
import { clubGoalHomeLine, clubGoalOrdinaryTarget, clubGoalResultNote, currentClubGoal, matchesClubGoal, readClubGoalPin, startClubGoalPin, writeClubGoalPin } from './clubGoal';

const base = initializeFunctionalWorld(createArchiveCareer(1000, 'sport-stable'));
const play = (s: DeltaState, rival: string, won: boolean, champion = false) => ({
  ...s, world: recordCareerWorld(s, rival, champion, won),
  matchSeq: s.matchSeq + 1, wins: s.wins + Number(won),
});
function receipt(s: DeltaState, club: number, rival: string, won: boolean, champion = false) {
  const scoreLabel = won ? '4–2' : '2–4';
  const reward = { source: 'live', rival, won, champion, scoreLabel } as WaveXRewardInfo;
  const record = { setup: { frontierIndex: club, seq: s.matchSeq, seed: `1000:delta:${s.matchSeq}`,
    rivalName: rival, champion }, outcome: { winner: won ? 'near' : 'far',
    finalScore: { gamesPlayer: won ? 4 : 2, gamesOpponent: won ? 2 : 4 } } } as unknown as LiveMatchRecord;
  return { reward, record };
}
const ordinary = (name: string) => ({ kind: 'ordinary', name } as const);

describe('following an existing club goal without changing the career', () => {
  it('continues Municipal through a defeat and an earned pair win, ignoring other opponents', () => {
    const pin = startClubGoalPin(base)!;
    expect(currentClubGoal(base, pin, false)?.progress).toEqual({ value: 0, max: 3 });
    expect(matchesClubGoal(matchIntent(base, ordinary('Nora & Sam')), currentClubGoal(base, pin, false))).toBe(false);
    const lost = play(base, 'Mia & Leo', false);
    const loss = receipt(lost, 0, 'Mia & Leo', false);
    expect(clubGoalResultNote(lost, pin, loss.reward, loss.record, false)?.text)
      .toBe('Club goal: Municipal Club · pairs beaten 0/3 · next: Mia & Leo');
    const won = play(lost, 'Mia & Leo', true);
    const win = receipt(won, 0, 'Mia & Leo', true);
    const goal = currentClubGoal(won, pin, false)!;
    expect(goal.progress).toEqual({ value: 1, max: 3 });
    expect(goal.pick).toEqual(ordinary('Nora & Sam'));
    expect(matchesClubGoal(matchIntent(won, goal.pick), goal)).toBe(true);
    expect(clubGoalResultNote(won, pin, win.reward, win.record, false)?.text).toMatch(/1\/3 · next: Nora & Sam$/);
    expect(clubGoalResultNote(lost, pin, { ...loss.reward, scoreLabel: '1–4' }, loss.record, false)).toBeUndefined();
  });
  it('finishes or closes an actual Coastal club goal on the exact title receipt; it never opens past or Arena fixtures', () => {
    const coastal = { ...base, cleared: 2, titles: 2, localWins: 2 };
    const pin = startClubGoalPin(coastal)!;
    expect(currentClubGoal(coastal, pin, false)?.venue).toBe('Coastal Masters');
    const one = play(coastal, 'Marcos & Elena', true);
    const full = play(one, 'Nadia & Victor', true);
    expect(currentClubGoal(full, pin, false)?.pick).toEqual({ kind: 'title' });
    const title = 'Valeria & Tomas';
    const complete = { ...play(full, title, true, true), cleared: 3 };
    const incomplete = { ...play(one, title, true, true), cleared: 3 };
    const won = receipt(complete, 2, title, true, true);
    const wonEarly = receipt(incomplete, 2, title, true, true);
    expect(clubGoalResultNote(complete, pin, won.reward, won.record, false)).toEqual({
      closed: true, text: 'Coastal Masters: goal complete · every pair beaten 3/3',
    });
    expect(clubGoalResultNote(incomplete, pin, wonEarly.reward, wonEarly.record, false)?.text)
      .toBe('Coastal Masters: goal closed with the title · pairs beaten 2/3');
    expect(currentClubGoal(complete, pin, false)).toBeUndefined();
    expect(startClubGoalPin(complete)).toBeUndefined();
    expect(clubGoalResultNote(complete, pin, { ...won.reward, arenaEvent: 'glass' }, won.record, false)).toBeUndefined();
  });
  it('keeps a goal as a tab hint only and rejects stale, different career or protected activities', () => {
    const map = new Map<string, string>();
    const storage = { setItem: (k: string, v: string) => map.set(k, v), getItem: (k: string) => map.get(k) ?? null,
      removeItem: (k: string) => map.delete(k) };
    const pin = startClubGoalPin(base);
    const before = JSON.stringify(base);
    writeClubGoalPin('one', pin, storage);
    expect(readClubGoalPin('one', storage)).toEqual(pin);
    expect(readClubGoalPin('two', storage)).toBeUndefined();
    expect(currentClubGoal({ ...base, athlete: { ...base.athlete, createdAtMs: 1001 } }, pin, false)).toBeUndefined();
    expect(currentClubGoal({ ...base, tour: { active: {} } as NonNullable<DeltaState['tour']> }, pin, false)).toBeUndefined();
    expect(currentClubGoal({ ...base, draft: {} as NonNullable<DeltaState['draft']> }, pin, false)).toBeUndefined();
    writeClubGoalPin('one', undefined, storage);
    expect(readClubGoalPin('one', storage)).toBeUndefined();
    expect(JSON.stringify(base)).toBe(before);
  });
});

it('steers only an eligible Home play after the setback and reports the actual displayed pair', () => {
  const pin = startClubGoalPin(base)!;
  const won = play(base, 'Mia & Leo', true);
  const lost = play(won, 'Nora & Sam', false);
  const goal = currentClubGoal(lost, pin, false);
  const rotatingDefault = nextMatch(lost);
  const goalTarget = clubGoalOrdinaryTarget(lost, goal);
  expect(rotatingDefault.rivalName).toBe('Mia & Leo');
  expect(goalTarget?.pick).toEqual(ordinary('Nora & Sam'));
  expect(goalTarget?.intent.ordinaryName).toBe('Nora & Sam');
  expect(clubGoalHomeLine(goal, goalTarget?.intent, false)).toBe('Club goal · 1/3 pairs beaten · next: Nora & Sam');
  expect(clubGoalHomeLine(goal, rotatingDefault, false)).toBe('Club goal · 1/3 pairs beaten');
  expect(clubGoalHomeLine(goal, undefined, true)).toBe('Цель клуба · обыграно пар 1/3');
  const ready = { ...play(won, 'Nora & Sam', true), localWins: 2 };
  expect(nextMatch(ready).champion).toBe(true);
  expect(clubGoalOrdinaryTarget(ready, currentClubGoal(ready, pin, false))).toBeUndefined();
  expect(clubGoalOrdinaryTarget({...lost,draft:{} as never}, goal)).toBeUndefined();
  expect(clubGoalOrdinaryTarget({...lost,sportResearch:'durable-arena'}, goal)).toBeUndefined();
  expect(clubGoalOrdinaryTarget({...lost,trialPartner:'sofia'}, goal)).toBeUndefined();
  expect(clubGoalOrdinaryTarget(lost, undefined)).toBeUndefined();
});
