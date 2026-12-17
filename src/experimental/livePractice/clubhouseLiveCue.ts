/** These two cues come from actual Alex swing events, not held intent. */
export const isResolvedSwingCue = (cue?: string) => cue === 'whiff' || cue === 'downgrade';

export function liveReadoutPriority(cue: string | undefined, hasAimLabel: boolean, clubhouse: boolean) {
  if (clubhouse && isResolvedSwingCue(cue)) return 'cue';
  if (hasAimLabel) return 'aim';
  return cue && cue !== 'takeover' ? 'cue' : undefined;
}
