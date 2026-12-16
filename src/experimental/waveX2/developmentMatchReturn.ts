import { deltaFrontier, type DeltaState } from '../w19/deltaEngine';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import type { NextMatch } from './waveX2Model';

/** Project the existing selection; never choose a replacement or reserve a set. */
export function developmentMatchMode(
  state: DeltaState,
  intent: NextMatch | null | undefined,
  { clubhouseV2, recovery }: { clubhouseV2: boolean; recovery: boolean },
): 'live' | 'quick' | undefined {
  if (!intent || recovery || state.draft || state.tour?.active) return undefined;
  if (intent.live) return 'live';
  if (!clubhouseV2 || state.cleared < FRONTIERS.length || intent.champion || intent.arenaEvent || intent.elite) return undefined;
  if (intent.ordinaryName && intent.ordinaryName !== intent.rivalName) return undefined;
  if (!deltaFrontier(state).ordinaryRivals.some(rival => rival.name === intent.rivalName)) return undefined;
  return 'quick';
}
