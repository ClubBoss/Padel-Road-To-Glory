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
