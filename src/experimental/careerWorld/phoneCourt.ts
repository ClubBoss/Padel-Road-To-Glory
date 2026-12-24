import { criticalPointStake } from '../livePractice/criticalPointStakes';

/**
 * What a phone needs from the Live court: a set that fits a short break, a picture the phone can keep up with, and a
 * screen that stays on. Scheduling and drawing only. The set, its ticks and its result are the same as without it.
 */
type Status = NonNullable<Parameters<typeof criticalPointStake>[0]>;
/** Break, golden and set points, the end of a tie-break and every point of a three-point match. All other points are ordinary. */
export const keyPoint = (set: Status | undefined): boolean => Boolean(set && !set.winner &&
  (criticalPointStake(set) || (set.tieBreak && (set.format === 'points3' || set.points.some(p => Number(p) >= 5)))));
/** "Key points only": ordinary points run at three times the 3x speed, key points at 1x with the court in the player's hands. */
export const KEY_RUSH = 3;

const KEY = 'padel_rtg_career_world_key_points_v1';
export function readKeyPoints(storage?: Pick<Storage, 'getItem'>): boolean {
  try { return (storage ?? window.localStorage).getItem(KEY) === '1'; } catch { return false; }
}
export function writeKeyPoints(on: boolean, storage?: Pick<Storage, 'setItem'>): void {
  try { (storage ?? window.localStorage).setItem(KEY, on ? '1' : '0'); } catch { /* The set works without the preference. */ }
}

/** Pixels per CSS pixel the court is drawn at. A phone that cannot keep 40 frames a second gets fewer, never fewer than 1. */
const LEVELS = [2, 1.5, 1.25, 1] as const;
const FRAMES = 40, SLOW_MS = 25, GAP_MS = 400;
export class CourtSharpness {
  private total = 0; private count = 0;
  constructor(private level = 0) {}
  get cap(): number { return LEVELS[this.level]!; }
  /** One frame's time. True when the court should be drawn at the new, lower sharpness from now on. */
  frame(ms: number, dpr: number): boolean {
    if (!(ms > 0) || ms > GAP_MS) { this.total = this.count = 0; return false; } // A pause or a return is not a slow frame.
    this.total += ms;
    if (++this.count < FRAMES) return false;
    const slow = this.total / this.count > SLOW_MS;
    this.total = this.count = 0;
    if (!slow) return false;
    const next = LEVELS.findIndex(l => l < Math.min(this.cap, dpr) - .01);
    if (next < 0) return false;
    this.level = next;
    return true;
  }
}
/** Kept for the visit, so the next set opens at the sharpness this phone can hold. */
export const courtSharpness = new CourtSharpness();

type Lock = { release: () => Promise<void>; addEventListener: (type: 'release', done: () => void) => void };
/** Holds the screen on while a set is being played. Phones without this ability, or that refuse it, just keep their own timer. */
export function screenKeeper(nav: { wakeLock?: { request: (type: 'screen') => Promise<Lock> } } = navigator as never) {
  let wanted = false, lock: Lock | undefined, asked = false;
  return (on: boolean) => {
    if (on === wanted && (!on || asked)) return;
    wanted = on;
    if (!on) { asked = false; void lock?.release().catch(() => undefined); lock = undefined; return; }
    if (!nav.wakeLock) { asked = true; return; }
    asked = true;
    void nav.wakeLock.request('screen').then(got => {
      if (!wanted) { void got.release().catch(() => undefined); return; }
      lock = got;
      got.addEventListener('release', () => { if (lock === got) { lock = undefined; asked = false; } });
    }, () => undefined);
  };
}

let kept = false;
/** Asks the browser once per visit not to clear this career when the phone runs short of space. */
export function keepCareer(storage: Pick<StorageManager, 'persist' | 'persisted'> | undefined = globalThis.navigator?.storage): void {
  if (kept || !storage?.persist) return;
  kept = true;
  void Promise.resolve(storage.persisted?.()).then(done => done || storage.persist()).catch(() => undefined);
}
