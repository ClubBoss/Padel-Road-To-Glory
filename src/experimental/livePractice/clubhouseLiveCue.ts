import type { ActorId, Athlete, PracticeEvent } from './simulation';

/** Same recorded collision drives the compact cue; terminal events own their own readout. */
export function clubhouseGlassCue(event: Extract<PracticeEvent, { kind: 'surface' }>, pointEnded: boolean) {
  if (pointEnded || event.surface !== 'glass') return;
  if (event.wall === 'side_left' || event.wall === 'side_right') return 'sideGlass';
  if (event.wall === 'rear_near' || event.wall === 'rear_far') return 'rearGlass';
}

/**
 * The tape can slow a still-live ball without ending the point. Only this
 * actual surface event may announce it; a scored fault owns the result UI.
 */
export function ordinaryNetTouchCue(event: PracticeEvent, input: {
  ordinary: boolean;
  pointEnded: boolean;
  serveOpening: boolean;
  manualAction: boolean;
  cue?: string;
}) {
  return input.ordinary && !input.pointEnded && !input.serveOpening && !input.manualAction &&
    !isManualResolutionCue(input.cue) && event.kind === 'surface' && event.surface === 'net' ? 'netTouch' : undefined;
}

/** A new contact owns the next flight. On ordinary Live this also retires the previous technique badge. */
export function clearPriorFlightCueAtContact(cue: string | undefined, event: PracticeEvent, ordinaryLive = false) {
  return event.kind === 'stroke' && (cue === 'floor' || cue === 'rearGlass' || cue === 'sideGlass' || cue === 'recovery' ||
    (ordinaryLive && (cue === 'softAngle' || cue === 'netRush' || cue === 'netTouch')));
}

/** A committed swing has resolved; held intent must not cover its result. */
export const isResolvedSwingCue = (cue?: string) => cue === 'whiff' || cue === 'downgrade' ||
  cue === 'swingOutOfReach' || cue === 'swingNotPlayable';

export function isManualReturnCue(cue?: string) {
  return cue === 'manualReturn' || cue === 'manualLob' || cue === 'manualPressure';
}

/** True while a real Manual outcome (confirmed hit, downgrade, or miss) owns the cue slot. */
export const isManualResolutionCue = (cue?: string) =>
  isResolvedSwingCue(cue) || isManualReturnCue(cue);

/**
 * In ordinary Live, keep a recorded Manual outcome legible while the
 * other athletes respond. A new Alex contact, the end of the point, or
 * the existing cue expiry releases the same slot; no extra HUD or timer.
 */
export function retainOrdinaryManualOutcome(input: {
  cue?: string;
  expires: number;
  tick: number;
  ordinary: boolean;
  live: boolean;
}, event: Extract<PracticeEvent, { kind: 'stroke' }>): boolean {
  return input.ordinary && input.live && input.tick < input.expires &&
    event.actor !== 'alex' && isManualResolutionCue(input.cue);
}

/** Informational surface cues (floor/glass) stay subordinate to an active Manual
 * resolution cue on the ordinary Clubhouse court so a glass rebound never wipes out
 * the player's own swing result. */
export function surfaceCueSubordinatedToManual(activeCue: string | undefined, ordinaryClubhouse: boolean): boolean {
  return ordinaryClubhouse && isManualResolutionCue(activeCue);
}

/** Only the paired contact of a recorded, deliberately aimed serve counts. A legal landing is a later decision. */
export function manualServeContactCue(eligible: boolean, serve: PracticeEvent | undefined, hit: Extract<PracticeEvent,{kind:'stroke'}>) {
  if (!eligible || serve?.kind!=='serve' || serve.actor!=='alex' || hit.actor!=='alex' ||
      serve.tick!==hit.tick || hit.incoming!==0 || !serve.requested ||
      serve.requested!==hit.requested || hit.resolved!==serve.requested) return;
  return ({pressure:'servedFast',finesse:'servedSafe',placed:'servedPlaced'} as const)[serve.requested];
}

export function isManualServeCue(cue?:string) {
  return cue==='servedFast'||cue==='servedSafe'||cue==='servedPlaced';
}

export function manualReturnCue(
  event: Extract<PracticeEvent, { kind: 'stroke' }>,
  shot: Pick<NonNullable<Athlete['stroke']>, 'explicit' | 'impact' | 'madeContact'> | null,
) {
  if (event.actor !== 'alex' || event.incoming <= 0 || !shot?.explicit ||
      !shot.madeContact || shot.impact !== event.tick) return;
  if (event.action === 'lob') return 'manualLob';
  if (event.resolved === 'pressure') return 'manualPressure';
  return 'manualReturn';
}

export function missedSwingCue(event: Extract<PracticeEvent, { kind: 'whiff' }>, clubhouse: boolean) {
  if (!clubhouse || event.actor !== 'alex') return 'whiff';
  return event.reason === 'unreachable' ? 'swingOutOfReach' : 'swingNotPlayable';
}

const informationalFlightCues = new Set(['floor', 'rearGlass', 'sideGlass', 'netTouch', 'recovery', 'lob', 'bandeja', 'smash', 'partnerReturn']);

export function liveReadoutPriority(cue: string | undefined, hasAimLabel: boolean, clubhouse: boolean, showingHoldInstruction = false) {
  if (clubhouse && (isResolvedSwingCue(cue) || isManualReturnCue(cue) || isManualServeCue(cue))) return 'cue';
  if (hasAimLabel) return 'aim';
  // The player still has to hold this input. Don't wrap contextual ball-flight
  // notes around that instruction on a small court; sound/graphics still play.
  if (clubhouse && showingHoldInstruction && cue && informationalFlightCues.has(cue)) return;
  return cue && cue !== 'takeover' ? 'cue' : undefined;
}

/** Already-resolved display state only. Returning to Auto is indicated by the
 * actual authority, never inferred from a pointer release or speed button. */
export function manualHandoffReadout(input: {
  clubhouse: boolean;
  manualOnly?: boolean;
  phase: string;
  authority: 'auto' | 'manual' | 'shot';
  speed: number;
  speedEnabled: boolean;
  cue?: string;
  aimLabel?: string;
  racketPending?: boolean;
}) {
  const { clubhouse, phase, authority, speed, speedEnabled, cue, aimLabel, racketPending } = input;
  const active = clubhouse && !input.manualOnly && (phase === 'live' || phase === 'ready') && authority !== 'auto';
  return {
    takeover: active && speedEnabled && speed === 1 && cue === 'takeover' && !aimLabel,
    // Steering only. A committed racket action must resolve before Auto;
    // describing hand release as an immediate handoff would be wrong there.
    releaseHint: active && phase === 'live' && authority === 'manual' && !racketPending && !aimLabel && (!cue || cue === 'takeover'),
  };
}

/** A prompt may use the ordinary Auto status only when no actual cue owns the space. */
export function fastAutoTouchHint(input: {
  eligible: boolean;
  phase: string;
  authority: 'auto' | 'manual' | 'shot';
  speed: number;
  speedEnabled: boolean;
  blocked: boolean;
  cue?: string;
  aimLabel?: string;
}): boolean {
  return input.eligible && input.phase === 'live' && input.authority === 'auto' &&
    input.speedEnabled && (input.speed === 2 || input.speed === 3) &&
    !input.blocked && !input.cue && !input.aimLabel;
}

/** The shot target was tightened by the technique; landing/point outcomes are separate. */
export function appliedSoftAngle(event: PracticeEvent) {
  if (event.kind !== 'stroke' || event.actor !== 'alex' ||
      (event.action !== 'volley_fh' && event.action !== 'volley_bh')) return false;
  const angle = event.softAngle;
  return Boolean(angle && Number.isFinite(angle.fromDepth) && Number.isFinite(angle.toDepth) &&
    angle.toDepth > 0 && angle.fromDepth > angle.toDepth);
}

/** True when Alex executed a learned Air Net Rush volley on the integrated RPG kernel. */
export function appliedNetRush(event: PracticeEvent): boolean {
  return event.kind === 'stroke' && event.actor === 'alex' && event.incoming > 0 &&
    event.tendency === 'net_attacker';
}

/** Held-aim contract cue for ordinary Clubhouse sets: clarifies that the player
 * keeps holding the right-zone aim until contact (opposite of left-zone steering). */
export function heldAimHoldCue(input: {
  ordinaryClubhouse: boolean;
  heldAimMode: boolean;
  phase: string;
  authority: 'auto' | 'manual' | 'shot';
  aimHolding: boolean;
  cue?: string;
}): boolean {
  if (!input.ordinaryClubhouse || !input.heldAimMode) return false;
  if (input.phase !== 'live' || !input.aimHolding) return false;
  if (input.authority === 'manual') return false;
  if (isManualResolutionCue(input.cue)) return false;
  return true;
}

/** Ordinary Clubhouse live-readout subordination: keep the informational rally
 * counter below Manual aim, Manual resolution, release hints, and active rally cues
 * so mobile live status never stacks extra pills over the court. */
export function liveRallyCounterVisible(input: {
  ordinaryClubhouse: boolean;
  phase: string;
  shots: number;
  priority?: 'aim' | 'cue';
  aimLabel?: string;
  showAimHoldCue: boolean;
  releaseHint: boolean;
  cue?: string;
}): boolean {
  if (!input.ordinaryClubhouse || input.phase !== 'live' || input.shots < 6) return false;
  if (input.aimLabel || input.showAimHoldCue || input.releaseHint) return false;
  if (input.priority === 'cue' || isManualResolutionCue(input.cue)) return false;
  return true;
}

export type RallyShotCueKind = 'lob' | 'bandeja' | 'smash';

/** Authoritative in-rally shot readout for Clubhouse live courts (lob, bandeja, smash).
 * Subordinate to Manual resolution and off-glass recovery cues; never triggers on serves. */
export function rallyShotCue(
  event: PracticeEvent,
  eligible: boolean,
  pointEnded: boolean,
): { readonly cue: RallyShotCueKind; readonly actor: ActorId } | undefined {
  if (!eligible || pointEnded || event.kind !== 'stroke' || event.incoming <= 0 || event.offGlass) return;
  if (event.action === 'bandeja') return { cue: 'bandeja', actor: event.actor };
  if (event.action === 'smash') return { cue: 'smash', actor: event.actor };
  if (event.action === 'lob') return { cue: 'lob', actor: event.actor };
}

/** Local to the current live shot cue; clears immediately on pause, end, ready, or cue replacement. */
export function mergeShotCueActor(
  previous: ActorId | undefined,
  change: { cue?: string; shotActor?: ActorId; phase?: string },
): ActorId | undefined {
  if (change.phase !== undefined && change.phase !== 'live') return;
  if (!('cue' in change)) return previous;
  return change.cue === 'lob' || change.cue === 'bandeja' || change.cue === 'smash' ? change.shotActor : undefined;
}
