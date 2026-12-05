/**
 * Backward-compatible UI preference persistence stored separately from the
 * versioned career save envelope (preserves SAVE_SCHEMA_VERSION = 3 invariance).
 */

export type PlaybackSpeed = 1 | 2 | 4;
export type PreferredMatchMode = 'changeover' | 'auto';

export interface UiPlaybackPreferences {
  readonly playbackSpeed: PlaybackSpeed;
  readonly matchMode: PreferredMatchMode;
}

export const UI_PREFS_STORAGE_KEY = 'padel_road_to_glory_ui_prefs_v1';

// Candidate default: 2x keeps rallies brisk yet readable; subject to human playtest validation.
export const DEFAULT_UI_PREFS: UiPlaybackPreferences = {
  playbackSpeed: 2,
  matchMode: 'changeover',
};

function isValidSpeed(value: unknown): value is PlaybackSpeed {
  return value === 1 || value === 2 || value === 4;
}

function isValidMode(value: unknown): value is PreferredMatchMode {
  return value === 'changeover' || value === 'auto';
}

export function loadUiPrefs(storage?: Pick<Storage, 'getItem'>): UiPlaybackPreferences {
  try {
    const store = storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
    if (!store) return DEFAULT_UI_PREFS;
    const raw = store.getItem(UI_PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_UI_PREFS;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    return {
      playbackSpeed: isValidSpeed(parsed.playbackSpeed)
        ? parsed.playbackSpeed
        : DEFAULT_UI_PREFS.playbackSpeed,
      matchMode: isValidMode(parsed.matchMode)
        ? parsed.matchMode
        : DEFAULT_UI_PREFS.matchMode,
    };
  } catch {
    return DEFAULT_UI_PREFS;
  }
}

export function saveUiPrefs(
  patch: Partial<UiPlaybackPreferences>,
  storage?: Pick<Storage, 'getItem' | 'setItem'>,
): UiPlaybackPreferences {
  const current = loadUiPrefs(storage);
  const next: UiPlaybackPreferences = {
    playbackSpeed: isValidSpeed(patch.playbackSpeed) ? patch.playbackSpeed : current.playbackSpeed,
    matchMode: isValidMode(patch.matchMode) ? patch.matchMode : current.matchMode,
  };
  try {
    const store = storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
    store?.setItem(UI_PREFS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Storage quota or private browsing fallback — keep in-memory preference working cleanly.
  }
  return next;
}
