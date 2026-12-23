import type { PracticeEvent } from './simulation';

const STALE_RALLY_CUES_ON_POINT_END = new Set([
  'floor', 'rearGlass', 'sideGlass', 'netTouch', 'lob', 'bandeja', 'partnerReturn', 'softAngle', 'netRush',
  'appliedTechnique','smash','recovery','downgrade','whiff','swingOutOfReach','swingNotPlayable','takeover','servedFast','servedSafe','servedPlaced','manualReturn','manualLob','manualPressure',
]);

const PRIOR_SHOT_CUES_CLEARED_ON_NEXT_STROKE = new Set([
  'lob', 'bandeja', 'smash', 'partnerReturn','appliedTechnique','servedFast','servedSafe','servedPlaced',
]);

/**
 * On point end, retire informational mid-rally flight/surface cues so they never
 * collide with the settled score beat or point outcome banner. Preserve genuine
 * terminal cues (fault, winner, recoveryWin).
 */
export function terminalPointCue<T extends string>(cue: T | undefined, fault: boolean): T | 'fault' | undefined {
  if (fault) return 'fault';
  if (!cue || STALE_RALLY_CUES_ON_POINT_END.has(cue)) return undefined;
  return cue;
}

/**
 * When a new authoritative stroke occurs, retire any leftover previous-shot cue
 * so the opponent's next action is never masked by a stale badge.
 */
export function shouldClearPriorShotCue(cue: string | undefined, event: PracticeEvent): boolean {
  return event.kind === 'stroke' && Boolean(cue && PRIOR_SHOT_CUES_CLEARED_ON_NEXT_STROKE.has(cue));
}

/**
 * Within a single RAF event drain, suppress redundant low-priority floor (`turf`)
 * thuds when a higher-priority material event (racket stroke, glass rebound, net
 * touch) or terminal point score cadence occurs in the same frame.
 * Never alters event order, simulation state, or authoritative contact records.
 */
export function suppressRedundantFloorAudio(
  events: readonly PracticeEvent[],
  startIndex: number,
  currentEvent: PracticeEvent,
  pointEndedInDrain: boolean,
): boolean {
  if (currentEvent.kind !== 'surface' || currentEvent.surface !== 'floor') return false;
  if (pointEndedInDrain) return true;
  for (let i = startIndex; i < events.length; i += 1) {
    const ev = events[i]!;
    if (ev === currentEvent) continue;
    if (ev.kind === 'stroke' || ev.kind === 'point') return true;
    if (ev.kind === 'surface' && (ev.surface === 'glass' || ev.surface === 'net')) return true;
  }
  return false;
}
