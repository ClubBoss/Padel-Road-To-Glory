import type { PointResult, Team } from './ball';
import type { PracticeEvent } from './simulation';

/**
 * Live-event objective reader (v1). It reads only real kernel events (strokes with their action family and `offGlass`, and the point `terminal`),
 * never `causalExchange`, and never invents events. Both partners of a pair count; Auto and assisted strokes are the same events, so eligibility is identical.
 * Each qualifying point counts once per objective.
 *
 *  - glass:     points WON by the pair that contain a legal glass recovery (stroke with `offGlass`) by the pair that did not itself end the point in error.
 *  - overhead:  points WON by the pair whose terminal event is a winner by a `smash` of the pair. `vibora` is not a stroke this kernel plays, so the objective
 *               is reported as `smash-only`: a vibora can never qualify here and the owner must decide whether smash-only counts as available.
 *  - precision: points WON by the pair that contain a lob or a bandeja by the pair that did not itself end the point in error, plus the pair's unforced errors
 *               over the set (terminal `unforced_error`), which the caller compares with the limit of two.
 * The caller still requires the set win and the thresholds (3, 3, 4 / at most 2), which stay experimental.
 */
export const LIVE_OBJECTIVE_VERSION = 'live-event-objective-v1' as const;
export interface LivePoint { events: readonly PracticeEvent[]; result: PointResult }
export interface LiveObjectiveCounts {
  readonly version: typeof LIVE_OBJECTIVE_VERSION;
  readonly glass: number;
  readonly overhead: number;
  readonly precision: number;
  readonly unforcedErrors: number;
  readonly unavailable: readonly string[];
  readonly overheadSupport: 'smash-only';
}
const TEAM: Record<string, Team> = { alex: 'near', mateo: 'near', mia: 'far', leo: 'far' };

export function readLiveObjectives(points: readonly LivePoint[], pair: Team): LiveObjectiveCounts {
  let glass = 0, overhead = 0, precision = 0, unforced = 0;
  for (const point of points) {
    const terminal = point.events.find((e): e is Extract<PracticeEvent, { kind: 'point' }> => e.kind === 'point')?.terminal;
    const strokes = point.events.filter((e): e is Extract<PracticeEvent, { kind: 'stroke' }> => e.kind === 'stroke' && TEAM[e.actor] === pair);
    let lastIndex = -1;
    point.events.forEach((e, i) => { if (e.kind === 'stroke') lastIndex = i; });
    const erring = terminal && terminal.team === pair && terminal.kind !== 'winner' && terminal.kind !== 'service_fault';
    const ok = (e: typeof strokes[number]) => !(erring && point.events.indexOf(e) === lastIndex);
    if (terminal && terminal.team === pair && terminal.kind === 'unforced_error') unforced += 1;
    if (point.result.winner !== pair) continue;
    if (strokes.some(e => e.offGlass && ok(e))) glass += 1;
    if (terminal?.kind === 'winner' && terminal.team === pair && terminal.action === 'smash') overhead += 1;
    if (strokes.some(e => (e.action === 'lob' || e.action === 'bandeja') && ok(e))) precision += 1;
  }
  return { version: LIVE_OBJECTIVE_VERSION, glass, overhead, precision, unforcedErrors: unforced, unavailable: ['vibora'], overheadSupport: 'smash-only' };
}
