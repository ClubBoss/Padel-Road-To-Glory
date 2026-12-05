import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import {
  DEFAULT_UI_PREFS,
  loadUiPrefs,
  saveUiPrefs,
  UI_PREFS_STORAGE_KEY,
} from '../../src/adapters/storage/uiPrefs';
import { SAVE_SCHEMA_VERSION } from '../../src/core/types';
import { createInitialAthleteState } from '../../src/core/engine';
import {
  getCareerStage,
  getHumanReadinessSummary,
} from '../../src/core/progression/careerPresentation';
import {
  getCircuitRivalLadder,
  getRivalProfile,
} from '../../src/core/match/rivalProfiles';
import { tierOpponent } from '../../src/core/match/competitionLadder';
import { LOCAL_FIXTURES } from '../../src/core/match/localLeague';

describe('W17 UI Preferences (separate from SAVE_SCHEMA_VERSION)', () => {
  const store = new Map<string, string>();
  const mockLocalStorage = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, String(value));
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
    clear: () => {
      store.clear();
    },
  };

  beforeEach(() => {
    store.clear();
    (globalThis as unknown as { window?: { localStorage: typeof mockLocalStorage } }).window = {
      localStorage: mockLocalStorage,
    };
  });

  afterEach(() => {
    delete (globalThis as unknown as { window?: unknown }).window;
  });

  it('keeps SAVE_SCHEMA_VERSION locked at 3 and defaults playback speed to candidate 2x', () => {
    expect(SAVE_SCHEMA_VERSION).toBe(3);
    expect(DEFAULT_UI_PREFS.playbackSpeed).toBe(2);
    expect(loadUiPrefs()).toEqual(DEFAULT_UI_PREFS);
  });

  it('persists speed and matchMode cleanly in a dedicated localStorage key', () => {
    const saved = saveUiPrefs({ playbackSpeed: 4, matchMode: 'auto' });
    expect(saved).toEqual({ playbackSpeed: 4, matchMode: 'auto' });
    expect(mockLocalStorage.getItem(UI_PREFS_STORAGE_KEY)).toBeTruthy();
    expect(loadUiPrefs()).toEqual({ playbackSpeed: 4, matchMode: 'auto' });

    const partial = saveUiPrefs({ playbackSpeed: 1 });
    expect(partial).toEqual({ playbackSpeed: 1, matchMode: 'auto' });
  });

  it('falls back gracefully on corrupt or invalid localStorage values', () => {
    mockLocalStorage.setItem(UI_PREFS_STORAGE_KEY, '{not valid json');
    expect(loadUiPrefs()).toEqual(DEFAULT_UI_PREFS);

    mockLocalStorage.setItem(
      UI_PREFS_STORAGE_KEY,
      JSON.stringify({ playbackSpeed: 99, matchMode: 'invalid' }),
    );
    expect(loadUiPrefs()).toEqual(DEFAULT_UI_PREFS);
  });
});

describe('W17 Rival Visual Identities across all 3 tiers (9 circuit pairs)', () => {
  it('assigns unique monograms, duo palettes, valid courtSprites, and slot-2 headline showcase flags', () => {
    const monograms = new Set<string>();
    const validSprites = new Set([
      'elena',
      'mateo',
      'sofia',
      'lucas',
      'rival_a',
      'rival_b',
      'mara',
      'rafi',
    ]);

    for (const tier of ['local', 'regional', 'champion'] as const) {
      for (let slot = 0; slot < 3; slot++) {
        const rivalName =
          tier === 'local'
            ? LOCAL_FIXTURES[slot]!.rival
            : tierOpponent(tier, slot)!.rival;
        const profile = getRivalProfile(rivalName, LOCAL_FIXTURES[slot]!.axes);
        expect(profile.visual.monogram).toMatch(/^[A-Z]{2}$/);
        monograms.add(profile.visual.monogram);
        expect(profile.visual.kitPrimary).toMatch(/^#[0-9a-fA-F]{6}$/);
        expect(profile.visual.kitSecondary).toMatch(/^#[0-9a-fA-F]{6}$/);
        expect(profile.visual.courtSprites).toHaveLength(2);
        expect(validSprites.has(profile.visual.courtSprites[0])).toBe(true);
        expect(validSprites.has(profile.visual.courtSprites[1])).toBe(true);
        expect(profile.visual.duo).toHaveLength(2);
        expect(profile.isHeadline).toBe(slot === 2);
      }
    }

    expect(monograms.size).toBe(9);
  });

  it('surfaces rival visual profiles through getCircuitRivalLadder', () => {
    const fresh = createInitialAthleteState('cafe_runner', 1_765_000_000_000, 'Alex');
    const ladder = getCircuitRivalLadder(fresh);
    expect(ladder).toHaveLength(3);
    expect(ladder[0]?.status).toBe('next');
    expect(ladder[2]?.profile.isHeadline).toBe(true);
    expect(ladder[2]?.profile.visual.monogram).toBe('ID');
  });
});

describe('W17 Career Stage & Human Readiness Presentation', () => {
  it('progresses cleanly across all 5 career stages', () => {
    const base = createInitialAthleteState('cafe_runner', 1_765_000_000_000, 'Alex');
    expect(getCareerStage(base).index).toBe(1);
    expect(getCareerStage(base).label).toBe('Unknown Amateur');

    const local = { ...base, league: { ...base.league, totalPlayed: 3, totalWins: 1 } };
    expect(getCareerStage(local).index).toBe(2);
    expect(getCareerStage(local).label).toBe('Local Contender');

    const regional = {
      ...base,
      league: { ...base.league, totalPlayed: 6, totalWins: 4 },
    };
    expect(getCareerStage(regional).index).toBe(3);
    expect(getCareerStage(regional).label).toBe('Regional Competitor');

    const pro = {
      ...base,
      careerLevel: 7,
      league: { ...base.league, totalPlayed: 12, totalWins: 8 },
    };
    expect(getCareerStage(pro).index).toBe(4);
    expect(getCareerStage(pro).label).toBe('Established Pro');

    const champ = {
      ...base,
      league: { ...base.league, totalPlayed: 18, totalWins: 12 },
    };
    expect(getCareerStage(champ).index).toBe(5);
    expect(getCareerStage(champ).label).toBe('Tour Champion');
  });

  it('maps readiness values to calm human states without raw internal enums', () => {
    expect(
      getHumanReadinessSummary({ energy: 85, nutrition: 80, fatigue: 15, morale: 78 }).level,
    ).toBe('Fresh');
    expect(
      getHumanReadinessSummary({ energy: 58, nutrition: 60, fatigue: 42, morale: 65 }).level,
    ).toBe('Steady');
    expect(
      getHumanReadinessSummary({ energy: 32, nutrition: 40, fatigue: 62, morale: 52 }).level,
    ).toBe('Tired');
    expect(
      getHumanReadinessSummary({ energy: 18, nutrition: 15, fatigue: 80, morale: 40 }).level,
    ).toBe('Needs Recovery');
  });
});
