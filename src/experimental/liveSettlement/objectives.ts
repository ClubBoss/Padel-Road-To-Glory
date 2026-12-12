import type { PracticeEvent } from '../livePractice/simulation';
import type { Team } from '../livePractice/ball';

/**
 * Live-event cup objective reader (version 1). It reads only what the live kernel actually records: stroke, surface and
 * point events. It never reads or fabricates `causalExchange`, and legacy objective versions 1-3 are untouched.
 *
 * A required classification the kernel cannot make reliably makes the objective UNAVAILABLE for rewarded live play.
 * It never returns zero and never grants arbitrary credit. Thresholds are the existing experimental ones.
 */
export const LIVE_OBJECTIVE_VERSION = 1 as const;
export type LiveCup = 'glass' | 'overhead' | 'precision';
export const LIVE_TARGET: Record<LiveCup, number> = { glass: 3, overhead: 3, precision: 4 };
export const PRECISION_ERROR_LIMIT = 2;

export interface LiveCapability { readonly available: boolean; readonly reason?: string }
/** What the current kernel (rules version 1, PR79 9b57594) can reliably distinguish. Flip only with evidence. */
export const LIVE_CAPABILITIES: Readonly<Record<LiveCup, LiveCapability>> = {
  glass: { available: true },
  overhead: { available: false, reason: 'kernel_has_no_terminal_smash_or_vibora_stroke: high balls are all "bandeja"' },
  precision: { available: false, reason: 'kernel_cannot_distinguish_qualifying_bandeja_or_unforced_errors' },
};

/** Per scored point. A field is `undefined` when the kernel cannot classify it. */
export interface PointFacts {
  readonly winner: Team;
  readonly glassRecovery: boolean;
  readonly terminalOverhead?: boolean;
  readonly lobOrBandeja?: boolean;
  readonly unforcedError?: boolean;
}

const NEAR = new Set(['alex', 'mateo']);
const isGlassRecovery = (a: string) => a === 'glass_recover_fh' || a === 'glass_recover_bh';

/**
 * Facts for one scored point from the kernel's own events. A glass recovery counts only when it is a legal contact by
 * either partner of the player's pair AND the rally was not lost directly by that stroke (the next stroke is the
 * opponents', or the player's pair won the point). Auto and manual authority events are ignored: identical eligibility.
 */
export function pointFacts(events: readonly PracticeEvent[]): PointFacts | undefined {
  const point = events.find(e => e.kind === 'point');
  if (!point || point.kind !== 'point') return undefined;
  const strokes = events.filter(e => e.kind === 'stroke');
  let glassRecovery = false;
  strokes.forEach((s, i) => {
    if (s.kind !== 'stroke' || !NEAR.has(s.actor) || !isGlassRecovery(s.action) || !s.offGlass) return;
    const next = strokes[i + 1];
    const rallyContinued = next ? next.kind === 'stroke' && !NEAR.has(next.actor) : point.winner === 'near';
    if (rallyContinued) glassRecovery = true;
  });
  return { winner: point.winner, glassRecovery };
}

export type LiveObjectiveResult =
  | { readonly version: typeof LIVE_OBJECTIVE_VERSION; readonly cup: LiveCup; readonly status: 'available'; readonly value: number; readonly target: number; readonly errors?: number; readonly errorLimit?: number; readonly achieved: boolean }
  | { readonly version: typeof LIVE_OBJECTIVE_VERSION; readonly cup: LiveCup; readonly status: 'unavailable'; readonly reason: string };

/** Each qualifying point is counted once; both partners count; the set must be won by the player's pair. */
export function liveCupObjective(cup: LiveCup, points: readonly PointFacts[], setWinner: Team,
  capabilities: Readonly<Record<LiveCup, LiveCapability>> = LIVE_CAPABILITIES): LiveObjectiveResult {
  const cap = capabilities[cup];
  if (!cap.available) return { version: LIVE_OBJECTIVE_VERSION, cup, status: 'unavailable', reason: cap.reason ?? 'unsupported' };
  const own = points.filter(p => p.winner === 'near');
  const need = cup === 'glass' ? 'glassRecovery' : cup === 'overhead' ? 'terminalOverhead' : 'lobOrBandeja';
  const unclassified = (cup === 'glass' ? [] : points).some(p => p[need] === undefined || (cup === 'precision' && p.unforcedError === undefined));
  if (unclassified) return { version: LIVE_OBJECTIVE_VERSION, cup, status: 'unavailable', reason: 'unclassified_point' };
  const value = own.filter(p => p[need] === true).length;
  const target = LIVE_TARGET[cup];
  if (cup === 'precision') {
    const errors = points.filter(p => p.winner === 'far' && p.unforcedError === true).length;
    return { version: LIVE_OBJECTIVE_VERSION, cup, status: 'available', value, target, errors, errorLimit: PRECISION_ERROR_LIMIT,
      achieved: setWinner === 'near' && value >= target && errors <= PRECISION_ERROR_LIMIT };
  }
  return { version: LIVE_OBJECTIVE_VERSION, cup, status: 'available', value, target, achieved: setWinner === 'near' && value >= target };
}
