import type { Team } from '../livePractice/ball';
import { LIVE_OBJECTIVE_VERSION as READER_VERSION, type LiveObjectiveCounts } from '../livePractice/liveObjectives';

/**
 * Cup objective adapter. The READER is owned by PR79 (`livePractice/liveObjectives.ts`, `readLiveObjectives`); this module
 * owns only the cup policy on top of its counts: thresholds, the set-win requirement and availability. There is exactly
 * one place that reads kernel events. Legacy objective versions 1-3 and `causalExchange` are untouched and never used.
 *
 * Thresholds are the existing experimental ones (3, 3, 4 with at most 2 unforced errors) and stay unvalidated.
 */
export type LiveCup = 'glass' | 'overhead' | 'precision';
export const LIVE_TARGET: Record<LiveCup, number> = { glass: 3, overhead: 3, precision: 4 };
export const PRECISION_ERROR_LIMIT = 2;

/**
 * The kernel plays `smash` but no `vibora`, so Overhead is a smash-only objective: genuine terminal smash winners by either
 * partner in distinct won points, set win required. It is always reported with `support: 'smash-only'`. The accepted default can be
 * switched off by policy.
 */
export interface LivePolicy { readonly overheadSmashOnlyAccepted: boolean }
/** Owner decision for the isolated live candidate: smash-only Overhead is accepted (no vibora is fabricated or built for it). Threshold 3 is an experimental comparator. */
export const DEFAULT_POLICY: LivePolicy = { overheadSmashOnlyAccepted: true };

/** What the replay of a settled Arena set says about its cup: the measured objective, and whether this very set earned the mastery. */
export type SettledCup = Readonly<{ event: LiveCup; elite: boolean; mastered: boolean; eliminated?: true; measured: Extract<LiveObjectiveResult, { status: 'available' }> }>;
export type LiveObjectiveResult =
  | { readonly readerVersion: typeof READER_VERSION; readonly cup: LiveCup; readonly status: 'available'; readonly value: number; readonly target: number;
      readonly errors?: number; readonly errorLimit?: number; readonly support?: 'smash-only'; readonly achieved: boolean }
  | { readonly readerVersion: typeof READER_VERSION; readonly cup: LiveCup; readonly status: 'unavailable'; readonly reason: string };

/** Each qualifying point is counted once (the reader counts per point); both partners count; the set must be won by the near pair. */
export function liveCupObjective(cup: LiveCup, counts: LiveObjectiveCounts, setWinner: Team, policy: LivePolicy = DEFAULT_POLICY): LiveObjectiveResult {
  const unavailable = (reason: string): LiveObjectiveResult => ({ readerVersion: counts.version, cup, status: 'unavailable', reason });
  if (counts.version !== READER_VERSION) return unavailable('unknown_reader_version');
  const won = setWinner === 'near';
  if (cup === 'glass') return { readerVersion: counts.version, cup, status: 'available', value: counts.glass, target: LIVE_TARGET.glass, achieved: won && counts.glass >= LIVE_TARGET.glass };
  if (cup === 'overhead') {
    if (!policy.overheadSmashOnlyAccepted) return unavailable('smash_only_not_accepted: kernel has no vibora stroke');
    return { readerVersion: counts.version, cup, status: 'available', value: counts.overhead, target: LIVE_TARGET.overhead, support: counts.overheadSupport, achieved: won && counts.overhead >= LIVE_TARGET.overhead };
  }
  return { readerVersion: counts.version, cup, status: 'available', value: counts.precision, target: LIVE_TARGET.precision, errors: counts.unforcedErrors, errorLimit: PRECISION_ERROR_LIMIT,
    achieved: won && counts.precision >= LIVE_TARGET.precision && counts.unforcedErrors <= PRECISION_ERROR_LIMIT };
}
