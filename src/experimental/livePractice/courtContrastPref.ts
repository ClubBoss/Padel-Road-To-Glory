const HIGH_CONTRAST_KEY = 'padel_rtg_high_contrast_court_v1';

type SimpleStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

function defaultStorage(): SimpleStorage | undefined {
  return typeof localStorage !== 'undefined' ? localStorage : undefined;
}

/** Presentation-only preference for high-contrast ball rim and shape-coded team markers.
 * Never affects match physics, timing, replay, or career saves. */
export function readHighContrastCourt(storage: SimpleStorage | undefined = defaultStorage()): boolean {
  try {
    return Boolean(storage && storage.getItem(HIGH_CONTRAST_KEY) === '1');
  } catch {
    return false;
  }
}

export function writeHighContrastCourt(enabled: boolean, storage: SimpleStorage | undefined = defaultStorage()): void {
  try {
    if (!storage) return;
    if (enabled) storage.setItem(HIGH_CONTRAST_KEY, '1');
    else storage.removeItem(HIGH_CONTRAST_KEY);
  } catch {
    // Storage failures never interrupt court presentation.
  }
}
