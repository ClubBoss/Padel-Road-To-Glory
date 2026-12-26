import { useSyncExternalStore } from 'react';
import { readOrdinarySpeed, writeOrdinarySpeed } from '../livePractice/ordinarySpeedPref';

/**
 * How the player wants to play, chosen in Settings or in the menu of a set and kept on this phone. The career save, the rules, the rewards
 * and the match record know nothing of it.
 * - auto: the game plays; a touch takes over at 1x, and the chosen pace comes back a moment after the last thumb is lifted.
 * - assisted: you lead; with the thumb lifted the game helps. This is the court as it was before the choice, so careers go on unchanged.
 * - manual: the athlete stands until the thumb leads, there is no Auto pace, and Quick is not offered where a set can be played on court.
 */
export type ControlMode = 'auto' | 'assisted' | 'manual';
export const CONTROL_MODES: ReadonlyArray<readonly [ControlMode, string, string]> = [
  ['auto', 'Auto', 'The game plays. Touch to take over'],
  ['assisted', 'Assisted', 'You lead. Lift your thumb for help'],
  ['manual', 'Manual', 'Only you move. No Auto, no Quick'],
];
/** Auto: how long after the last touch the chosen pace comes back. */
export const HAND_BACK_MS = 1200;
const KEY = 'padel_rtg_career_world_control_v1';
const told = new Set<() => void>();
export function readControl(storage?: Pick<Storage, 'getItem'>): ControlMode {
  try { const saved = (storage ?? window.localStorage).getItem(KEY); return saved === 'auto' || saved === 'manual' ? saved : 'assisted'; } catch { return 'assisted'; }
}
export function writeControl(mode: ControlMode, storage?: Pick<Storage, 'getItem' | 'setItem'>): void {
  try { (storage ?? window.localStorage).setItem(KEY, mode); } catch { /* The game works without the preference. */ }
  // Auto at 1x would look the same as Assisted. The pace button still changes it.
  if (mode === 'auto' && readOrdinarySpeed(storage) === 1) writeOrdinarySpeed(2, storage);
  told.forEach(tell => tell());
}
const listen = (tell: () => void) => { told.add(tell); return () => { told.delete(tell); }; };
export const useControl = (): ControlMode => useSyncExternalStore(listen, () => readControl(), () => 'assisted');

/** Remembers the pace chosen for Auto and says when to go back to it after a touch. */
export class HandBack<Pace> {
  private pace: Pace | undefined;
  /** Undefined: the wait starts with the next frame. */
  private touched: number | undefined = -Infinity;
  /** The player chose a pace, or 1x (undefined), on purpose. */
  choose(pace: Pace | undefined): void { this.pace = pace; }
  /** After a pause the wait starts over, so the player is not met by a fast court. */
  resumed(): void { this.touched = undefined; }
  /** Once a frame. Returns the pace to go back to, once. */
  frame(now: number, busy: boolean, slowed: boolean): Pace | undefined {
    if (busy || !slowed) { this.touched = now; return undefined; }
    this.touched ??= now;
    return this.pace !== undefined && now - this.touched >= HAND_BACK_MS ? this.pace : undefined;
  }
}
