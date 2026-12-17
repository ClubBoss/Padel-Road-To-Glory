/** Route only the Clubhouse checkpointed career through its existing pause
 * choices. A direct header click must never discard an active rally. */
export function courtBackAction(input: {
  checkpointExit: boolean;
  phase: string;
  completedSet: boolean;
  transferred: boolean;
}) {
  if (input.transferred) return 'ignore';
  if (!input.checkpointExit || input.completedSet) return 'leave';
  if (input.phase === 'paused') return 'focus-choice';
  if (input.phase === 'ready' || input.phase === 'live' || input.phase === 'ended') return 'pause';
  return 'leave';
}
