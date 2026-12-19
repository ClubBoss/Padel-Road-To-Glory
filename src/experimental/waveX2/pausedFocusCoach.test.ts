import { expect, it } from 'vitest';
import { startCoach, startHomeProgram, toggleHomeProgram } from '../v10c/development';
import { createArchiveCareer } from '../v10g/sportFirst';
import { MemoryAuthority } from '../liveSettlement/authority';
import { CandidateCareer } from '../liveSettlement/candidateCareer';
import { developmentPreparationTarget, preparationChoice, readPreparationTarget, writePreparationTarget } from './rematchPreparation';
import { startReviewedPausedFocusCoach } from './pausedFocusCoach';

const now = 1_796_800_400_000;
const rival = { rivalName: 'Mia & Leo', champion: false };
const setupFor = (state: ReturnType<typeof createArchiveCareer>) =>
  developmentPreparationTarget(state, rival, 'live', 'patient_defense', 'right')!;

it('commits one coach over a parked Focus drill, then keeps the exact paused time and named setup through reopen and completion', async () => {
  const authority = new MemoryAuthority();
  const career = new CandidateCareer(authority);
  const start = await career.open(now);
  expect(await career.write(start, { type: 'develop', change: s => startHomeProgram(s, 'power', true) })).toBe('applied');
  expect(await career.write(await career.open(), { type: 'advance', now: now + 12_000 })).toBe('applied');
  expect(await career.write(await career.open(), { type: 'develop', change: toggleHomeProgram })).toBe('applied');

  const paused = await career.open();
  const before = paused.save.delta;
  const target = setupFor(before);
  let tabStorage: string | null = null;
  const storage = {
    getItem: () => tabStorage,
    setItem: (_key: string, value: string) => { tabStorage = value; },
    removeItem: () => { tabStorage = null; },
  };
  writePreparationTarget('coach', target, storage);
  expect(await career.write(paused, { type: 'develop', change: s =>
    startReviewedPausedFocusCoach(s, before, 'control', target, readPreparationTarget('coach', storage)),
  })).toBe('applied');
  const reopenedCareer = new CandidateCareer(authority);
  const opened = await reopenedCareer.open();
  const unchangedHome = { axis: 'power', remainingMs: 288_000, durationMs: 300_000, effort: 60, paused: true };
  expect(opened.save.delta.development).toMatchObject({
    home: unchangedHome, coach: { axis: 'control', remainingMs: 30_000 }, appointments: 1,
    effort: { power: 0, control: 0 },
  });
  expect(await reopenedCareer.write(opened, { type: 'develop', change: s =>
    startReviewedPausedFocusCoach(s, before, 'control', target, target),
  })).toBe('rejected');
  expect(await reopenedCareer.write(opened, { type: 'advance', now: now + 41_999 })).toBe('applied');
  const almost = await reopenedCareer.open();
  expect(almost.save.delta.development).toMatchObject({
    home: unchangedHome, coach: { remainingMs: 1 }, effort: { power: 0, control: 0 },
  });
  expect(await reopenedCareer.write(almost, { type: 'advance', now: now + 45_000 })).toBe('applied');
  const after = (await new CandidateCareer(authority).open()).save.delta;
  expect(after.development).toMatchObject({
    home: unchangedHome, coach: null, appointments: 1, effort: { power: 0, control: 24 },
  });
  expect(after.athlete.economy).toEqual(before.athlete.economy);
  expect(after.archive).toEqual(before.archive);
  expect(after).toMatchObject({ matchSeq: 0, draft: null, last: null });
  const restored = readPreparationTarget('coach', storage);
  expect(restored).toMatchObject({ rival: 'Mia & Leo', plan: 'patient_defense', side: 'right' });
  expect(preparationChoice(after, restored, true)).toEqual({ kind: 'ordinary', name: 'Mia & Leo' });
  expect(startReviewedPausedFocusCoach(after, before, 'control', target, target)).toBe(after);
});

it('rejects a changed setup, different paused timer, no visit and unavailable or non-Focus programs', () => {
  const initial = createArchiveCareer(now, 'sport-stable');
  const pause = toggleHomeProgram(startHomeProgram(initial, 'power', true));
  const target = setupFor(pause);
  const active = toggleHomeProgram(pause);
  const changedTime = { ...pause, development: { ...pause.development!, home: { ...pause.development!.home!, remainingMs: 210_000 } } };
  const noVisit = { ...pause, development: { ...pause.development!, appointments: 0 } };
  const capped = { ...pause, athlete: { ...pause.athlete, axes: { ...pause.athlete.axes, control: 30 } } };
  const pending = { ...pause, trialPartner: 'partner_sofia' };
  const busyCoach = startCoach(pause, 'agility');
  const short = toggleHomeProgram(startHomeProgram(initial, 'power'));
  for (const current of [active, changedTime, noVisit, capped, pending, busyCoach, short]) {
    expect(startReviewedPausedFocusCoach(current, pause, 'control', target, target)).toBe(current);
  }
  expect(startReviewedPausedFocusCoach(pause, pause, 'power', target, target)).toBe(pause);
  expect(startReviewedPausedFocusCoach(pause, pause, 'control', target, { ...target, side: 'left' })).toBe(pause);
  expect(startReviewedPausedFocusCoach(pause, pause, 'control', target, undefined)).toBe(pause);
});
