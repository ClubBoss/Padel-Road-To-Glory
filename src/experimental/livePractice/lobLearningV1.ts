import type { PrimaryAxes } from '../../core/types';
import type { Aim, RacketInput } from './simulation';

export type LobLearningMode = 'guided' | 'unlock';
// Isolated practice-only storage. Never reads or migrates real career talent data.
export const LOB_LEARNING_KEY = 'padel_wave3_disposable_lob_v1';
export const canDiscoverLob = (permanent: Readonly<PrimaryAxes>) => permanent.control >= 5 && permanent.agility >= 5;
export function readLobLearning(storage: Pick<Storage, 'getItem'>): boolean {
  try { return storage.getItem(LOB_LEARNING_KEY) === 'learned'; } catch { return false; }
}
export function discoverLob(storage: Pick<Storage, 'setItem'>, permanent: Readonly<PrimaryAxes>): boolean {
  if (!canDiscoverLob(permanent)) return false;
  try { storage.setItem(LOB_LEARNING_KEY, 'learned'); return true; } catch { return false; }
}
/** A free, early experiment in intentional technique discovery. Incidental/automatic lobs are unchanged.
 * The decision is gated before the deterministic kernel sees it; replay records the resulting intent.
 */
export function learnedAim(aim: Aim | null, mode: LobLearningMode, learned: boolean, hemisphere = false): Aim | null {
  return aim && mode === 'unlock' && !learned && aim.y >= (hemisphere ? 1 / 256 : 0.45) ? { ...aim, y: hemisphere ? -aim.y : 0 } : aim;
}
export function learnedRacket(input: RacketInput, mode: LobLearningMode, learned: boolean): RacketInput {
  return { held: input.held, ...(input.kept ? { kept: true as const } : {}), ...(input.swing === undefined ? {} : { swing: learnedAim(input.swing, mode, learned) }) };
}
