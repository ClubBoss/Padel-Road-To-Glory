import type { PlaybackSpeed } from './playbackSpeed';

const KEY = 'padel_rtg_collection_b_ordinary_auto_speed_v1';
type SpeedStorage = Pick<Storage, 'getItem' | 'setItem'>;

/** Isolated presentation preference, independent of the saved sporting record. */
export function readOrdinarySpeed(storage?: SpeedStorage): PlaybackSpeed {
  try {
    const raw = (storage ?? window.localStorage).getItem(KEY);
    return raw === '2' ? 2 : raw === '3' ? 3 : 1;
  } catch { return 1; }
}
export function writeOrdinarySpeed(speed: PlaybackSpeed, storage?: SpeedStorage): void {
  try { (storage ?? window.localStorage).setItem(KEY, String(speed)); }
  catch { /* The sporting session must work even without preference storage. */ }
}
