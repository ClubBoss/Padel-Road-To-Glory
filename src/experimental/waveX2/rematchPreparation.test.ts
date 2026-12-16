import { describe, expect, it } from 'vitest';
import { createArchiveCareer } from '../v10g/sportFirst';
import { prepareDeltaMatch } from '../w19/deltaEngine';
import { preparationChoice, readPreparationTarget, writePreparationTarget, type PreparationTarget } from './rematchPreparation';
import { matchIntent } from './waveX2Model';


const now = 1_700_000_000_000;
const state = { ...createArchiveCareer(now, 'sport-stable'), matchSeq: 1 };
const target: PreparationTarget = { career: now, seq: 1, frontier: 0, rival: 'Mia & Leo', champion: false };

describe('rematch preparation (presentation only)', () => {
  it('carries the exact eligible pair across preparation changes', () => {
    expect(preparationChoice(state, target)).toEqual({ kind: 'ordinary', name: target.rival });
    expect(preparationChoice({ ...state, xp: 70, clockMs: now + 5000 }, target))
      .toEqual({ kind: 'ordinary', name: target.rival });
  });

  it('honors eligibility and never substitutes stale, unavailable, non-live or cross-career targets', () => {
    expect(preparationChoice(state, { ...target, rival: 'Nonexistent rival' })).toBeUndefined();
    expect(preparationChoice(state, { ...target, champion: true })).toBeUndefined();
    expect(preparationChoice({ ...state, cleared: 1 }, target)).toBeUndefined();
    expect(preparationChoice({ ...state, cleared: 4 }, { ...target, frontier: 4 })).toBeUndefined();
    expect(preparationChoice({ ...state, matchSeq: 2 }, target)).toBeUndefined();
    expect(preparationChoice({ ...state, athlete: { ...state.athlete, createdAtMs: now + 1 } }, target)).toBeUndefined();
    expect(preparationChoice(prepareDeltaMatch(state, false, 'balanced'), target)).toBeUndefined();
  });

  it('restores only known plan values; malformed plans leave valid rival intent intact', () => {
    for (const plan of ['balanced', 'net_pressure', 'patient_defense'] as const) {
      const prep = { ...target, plan };
      expect(readPreparationTarget('one', { getItem: () => JSON.stringify(prep) })).toEqual(prep);
    }
    for (const plan of ['custom', false, ['balanced'], null]) {
      expect(readPreparationTarget('one', { getItem: () => JSON.stringify({ ...target, plan }) })).toEqual(target);
    }
  });

  it('keeps reload and repeated cancellation isolated by namespace, and tolerates malformed or unavailable storage', () => {
    const data = new Map<string, string>();
    const storage = {
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: string) => { data.set(key, value); },
      removeItem: (key: string) => { data.delete(key); },
    };
    writePreparationTarget('one', target, storage);
    expect(readPreparationTarget('two', storage)).toBeUndefined();
    expect(readPreparationTarget('one', storage)).toEqual(target);
    for (let pass = 0; pass < 2; pass++) writePreparationTarget('one', undefined, storage);
    expect(readPreparationTarget('one', storage)).toBeUndefined();
    for (const malformed of ['{', '[]', JSON.stringify({ ...target, champion: 'false' })]) {
      expect(readPreparationTarget('one', { getItem: () => malformed })).toBeUndefined();
    }
    expect(readPreparationTarget('one', { getItem() { throw Error('denied'); } })).toBeUndefined();
    expect(() => writePreparationTarget('one', target, { ...storage, setItem() { throw Error('denied'); } })).not.toThrow();
  });
});

describe('return from development prepares only a tab-local continuation', () => {
  it('keeps the exact eligible Live target, tactic and side through storage and rejects unknown modes', () => {
    const live = { ...target, development: 'live', plan: 'patient_defense', side: 'left' } as const;
    expect(preparationChoice(state, live)).toBeUndefined(); // historical/flag-off
    expect(preparationChoice(state, live, true)).toEqual({ kind: 'ordinary', name: target.rival });
    expect(readPreparationTarget('one', { getItem: () => JSON.stringify(live) })).toEqual(live);
    expect(readPreparationTarget('one', { getItem: () => JSON.stringify({ ...live, development: 'instant' }) })).toBeUndefined();
    expect(readPreparationTarget('one', { getItem: () => JSON.stringify({ ...live, side: 'unknown' }) })).toEqual({
      ...target, development: 'live', plan: 'patient_defense',
    });
  });

  it('preserves supported post-title Quick, not an unqualified event or changed mode', () => {
    const afterTitle = { ...state, cleared: 4 };
    const next = matchIntent(afterTitle);
    expect(next?.live).toBe(false);
    const prep = { ...target, frontier: 4, rival: next!.rivalName, development: 'quick' } as const;
    expect(preparationChoice(afterTitle, prep, true)).toEqual({ kind: 'ordinary', name: prep.rival });
    expect(preparationChoice(afterTitle, { ...prep, champion: true }, true)).toBeUndefined();
    expect(preparationChoice(afterTitle, { ...prep, development: 'live' }, true)).toBeUndefined();
    expect(preparationChoice(afterTitle, { ...prep, seq: 0 }, true)).toBeUndefined();
    expect(preparationChoice(state, { ...target, development: 'quick' }, true)).toBeUndefined();
    expect(preparationChoice(prepareDeltaMatch(state, false, 'balanced'), { ...target, development: 'live' }, true)).toBeUndefined();
  });
});
