import { describe, expect, it } from 'vitest';
import { createArchiveCareer } from '../v10g/sportFirst';
import { advanceDevelopment, DEVELOPMENT_CAP, HOME_MS, startHomeProgram } from '../v10c/development';
import { matchIntent } from './waveX2Model';
import { crownTrainingPreparation, preparationChoice, readPreparationTarget, writePreparationTarget } from './rematchPreparation';

const now = 1_700_000_000_000;
const base = createArchiveCareer(now, 'sport-stable');
const crown = { ...base, cleared: 4, titles: 4, localWins: 0, matchSeq: 21 };
const bruno = { kind: 'ordinary', name: 'Bruno & Alba' } as const;
const quick = matchIntent(crown, bruno);
const target = { career: now, seq: 21, frontier: 4, rival: 'Bruno & Alba', champion: false,
  development: 'quick', plan: 'patient_defense' };
const choose = (state = crown, intent = quick) => crownTrainingPreparation(state, intent, 'patient_defense');

describe('optional post-Crown ordinary development handoff', () => {
  it('keeps the explicitly selected ordinary rival and plan without starting a set, training, or purchase', () => {
    const snapshot = JSON.stringify(crown);
    expect(choose()).toEqual(target);
    expect(JSON.stringify(crown)).toBe(snapshot);
  });
  it('returns to the exact unstarted setup after an existing free drill and reload', () => {
    let value: string | null = null;
    const saved = choose();
    writePreparationTarget('crown', saved, { setItem: (_, item) => { value = item; }, removeItem: () => { value = null; } });
    const restored = readPreparationTarget('crown', { getItem: () => value });
    const completed = advanceDevelopment(startHomeProgram(crown, 'control'), HOME_MS, false);
    expect(completed.development?.effort.control).toBe(12);
    expect(completed.matchSeq).toBe(21);
    expect(completed.draft).toBeNull();
    expect(completed.athlete.economy.cashCents).toBe(crown.athlete.economy.cashCents);
    expect(preparationChoice(completed, restored, true)).toEqual(bruno);
    expect(preparationChoice({ ...crown, matchSeq: 22 }, restored, true)).toBeUndefined();
  });
  it('rejects title, tours, protected formats, missing or stale choices, and occupied training', () => {
    expect(quick).not.toBeNull();
    for (const s of [base, { ...crown, sportResearch: 'durable-arena' } as const, startHomeProgram(crown, 'control'), { ...crown, tour: { active: {} } as NonNullable<typeof crown.tour> },
      { ...crown, draft: {} as NonNullable<typeof crown.draft> }]) {
      expect(choose(s)).toBeUndefined();
    }
    expect(choose(crown, null)).toBeUndefined();
    for (const intent of [{ ...quick!, ordinaryName: 'Mia & Leo' }, { ...quick!, champion: true }, { ...quick!, live: true },
      { ...quick!, arenaEvent: 'glass' as const }, { ...quick!, elite: true }]) {
      expect(choose(crown, intent)).toBeUndefined();
    }
  });
  it('does not offer training when all existing primary axes are fully trained', () => {
    const axis = DEVELOPMENT_CAP;
    const capped = { ...crown, athlete: { ...crown.athlete, axes: { power: axis, agility: axis, control: axis } } };
    expect(choose(capped)).toBeUndefined();
  });
});
