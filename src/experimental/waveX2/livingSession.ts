// The extra opt-in never redirects an existing career or shares its settings.
export const LIVING_DB = 'padel_living_career_v1';
export const PRODUCT_INTEGRITY_DB = 'padel_integrity_candidate_v1';
export const LIVING_MUTE_KEY = LIVING_DB + ':mute';

/** Private presentation opt-in; does not determine career or save authority. */
export function clubhouseUxEnabled(path: string, query: URLSearchParams, eligible: boolean) {
  return eligible && path === '/playtest' && query.getAll('ux6').length === 1 && query.get('ux6') === '1';
}

export function isLivingCareer(beta: boolean, query: URLSearchParams) {
  return beta && query.get('living') === '1';
}

export function isProductIntegrity(living: boolean, query: URLSearchParams) {
  return living && query.get('integrity') === '1';
}

export function readLivingMute(fallback: boolean, storage?: Pick<Storage, 'getItem'>, namespace = LIVING_DB) {
  try {
    const value = (storage ?? window.localStorage).getItem(namespace + ':mute');
    return value === null ? fallback : value === '1';
  } catch {
    return fallback;
  }
}

export function writeLivingMute(muted: boolean, storage?: Pick<Storage, 'setItem'>, namespace = LIVING_DB) {
  try { (storage ?? window.localStorage).setItem(namespace + ':mute', muted ? '1' : '0'); } catch { /* Playback is still controllable without storage. */ }
}

// Read acknowledgement is presentation-only, per tab, and survives court remounts.

export function readLivingStorySeen(storage?: Pick<Storage, 'getItem'>, namespace = LIVING_DB): number {
  try {
    const seen = Number((storage ?? window.sessionStorage).getItem(namespace + ':story-seen'));
    return Number.isInteger(seen) && seen >= 0 && seen <= 7 ? seen : 0;
  } catch {
    return 0;
  }
}

export function writeLivingStorySeen(count: number, storage?: Pick<Storage, 'setItem'>, namespace = LIVING_DB) {
  if (!Number.isInteger(count) || count < 0 || count > 7) return;
  try { (storage ?? window.sessionStorage).setItem(namespace + ':story-seen', String(count)); } catch { /* Read without tracking. */ }
}
export const LEGACIES_DB = 'padel_legacies_story_v1';
