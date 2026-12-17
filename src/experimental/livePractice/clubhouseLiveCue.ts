/** These two cues come from actual Alex swing events, not held intent. */
export const isResolvedSwingCue = (cue?: string) => cue === 'whiff' || cue === 'downgrade';

export function liveReadoutPriority(cue: string | undefined, hasAimLabel: boolean, clubhouse: boolean) {
  if (clubhouse && isResolvedSwingCue(cue)) return 'cue';
  if (hasAimLabel) return 'aim';
  return cue && cue !== 'takeover' ? 'cue' : undefined;
}

/** Already-resolved display state only. Returning to Auto is indicated by the
 * actual authority, never inferred from a pointer release or speed button. */
export function manualHandoffReadout(input: {
  clubhouse: boolean;
  phase: string;
  authority: 'auto' | 'manual' | 'shot';
  speed: number;
  speedEnabled: boolean;
  cue?: string;
  aimLabel?: string;
}) {
  const { clubhouse, phase, authority, speed, speedEnabled, cue, aimLabel } = input;
  const active = clubhouse && (phase === 'live' || phase === 'ready') && authority !== 'auto';
  return {
    takeover: active && speedEnabled && speed === 1 && cue === 'takeover' && !aimLabel,
    // Steering only. A committed racket action must resolve before Auto;
    // describing hand release as an immediate handoff would be wrong there.
    releaseHint: active && phase === 'live' && authority === 'manual' && !aimLabel && (!cue || cue === 'takeover'),
  };
}
