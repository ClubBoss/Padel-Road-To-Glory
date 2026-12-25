import type { MatchPlan } from '../../core/match/rallyTrace';
import type { LiveMatchRecord } from '../liveSettlement/record';
import type { DeltaState } from '../w19/deltaEngine';
import { STYLE_PLAN } from './planNames';

/** The plan and receiving side the player last chose in the court match just lost. Nothing after a win or for an older record. */
export function lostWith(state: DeltaState, record: LiveMatchRecord | undefined): { plan: MatchPlan; side?: 'left' | 'right' } | undefined {
  if (state.draft || !record || record.setup.seed !== `${state.athlete.createdAtMs}:delta:${state.matchSeq}` || record.outcome.winner !== 'far') return undefined;
  const side = record.setup.courtSideV1;
  return { plan: record.changeover?.plan ?? STYLE_PLAN[record.setup.styles.near], ...(side ? { side } : {}) };
}
