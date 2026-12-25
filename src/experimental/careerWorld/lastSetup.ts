import type { MatchPlan } from '../../core/match/rallyTrace';
import type { LiveMatchRecord } from '../liveSettlement/record';
import type { DeltaState } from '../w19/deltaEngine';
import { STYLE_PLAN } from './planNames';

/** The plan and receiving side the player last chose on court, won or lost, so the next set does not start silently from Standard. Nothing for an older record. */
export function lastSetup(state: DeltaState, record: LiveMatchRecord | undefined): { plan: MatchPlan; side?: 'left' | 'right' } | undefined {
  if (state.draft || !record || record.setup.seed !== `${state.athlete.createdAtMs}:delta:${state.matchSeq}`) return undefined;
  const side = record.setup.courtSideV1;
  return { plan: record.changeover?.plan ?? STYLE_PLAN[record.setup.styles.near], ...(side ? { side } : {}) };
}
