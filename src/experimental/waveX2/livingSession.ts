// The extra opt-in never redirects an existing career or shares its settings.
export const LIVING_DB = 'padel_living_career_v1';
export const LIVING_MUTE_KEY = LIVING_DB + ':mute';

export function isLivingCareer(beta: boolean, query: URLSearchParams) {
  return beta && query.get('living') === '1';
}

export function readLivingMute(fallback: boolean, storage?: Pick<Storage, 'getItem'>) {
  try {
    const value = (storage ?? window.localStorage).getItem(LIVING_MUTE_KEY);
    return value === null ? fallback : value === '1';
  } catch {
    return fallback;
  }
}

export function writeLivingMute(muted: boolean, storage?: Pick<Storage, 'setItem'>) {
  try { (storage ?? window.localStorage).setItem(LIVING_MUTE_KEY, muted ? '1' : '0'); } catch { /* Playback is still controllable without storage. */ }
}

// Read acknowledgement is presentation-only, per tab, and survives court remounts.
const STORY_SEEN_KEY = LIVING_DB + ':story-seen';

export function readLivingStorySeen(storage?: Pick<Storage, 'getItem'>): number {
  try {
    const seen = Number((storage ?? window.sessionStorage).getItem(STORY_SEEN_KEY));
    return Number.isInteger(seen) && seen >= 0 && seen <= 7 ? seen : 0;
  } catch {
    return 0;
  }
}

export function writeLivingStorySeen(count: number, storage?: Pick<Storage, 'setItem'>) {
  if (!Number.isInteger(count) || count < 0 || count > 7) return;
  try { (storage ?? window.sessionStorage).setItem(STORY_SEEN_KEY, String(count)); } catch { /* Read without tracking. */ }
}
