import { pairsOf } from '../liveSettlement/threePairRoster';
import type { MatchPlan } from '../../core/match/rallyTrace';
import type { CourtSide } from '../../core/types';
import type { RpgState } from '../../lib/legacies/progression';
import type { FriendlyPair } from '../careerWorld/PracticeHub';
import type { LoadedSetup } from '../livePractice/careerSetup';
import { sportingWarmup } from '../livePractice/sportingWarmup';
import { DELTA_PLANS, type DeltaState } from '../w19/deltaEngine';
import { FRONTIERS } from '../w181/idleBattlerEngine';

/** A friendly set: the athlete, kit and partner of now against a pair of any club already reached. The setup is thrown away after the set:
 * it has no recorder, so nothing can be won or lost, and the career is only read. */
export function quickMatchPairs(state: DeltaState): FriendlyPair[] {
  if (state.draft || state.tour?.active || state.trialPartner || state.sportResearch || !state.development) return [];
  return FRONTIERS.slice(0, state.cleared + 1).flatMap((_, club) => pairsOf(state, club).map(r => ({ club, rival: r.name, style: r.style }))).reverse();
}
export function quickMatchSetup(state: DeltaState, rpg: RpgState, pair: Pick<FriendlyPair, 'club' | 'rival'>, plan: MatchPlan, side: CourtSide | undefined, session: string): LoadedSetup | undefined {
  if (!/^[A-Za-z0-9-]+$/.test(session) || !DELTA_PLANS.includes(plan) || !quickMatchPairs(state).some(p => p.club === pair.club && p.rival === pair.rival)) return;
  // The court of that club, without the activities that run at home.
  const there: DeltaState = { ...state, cleared: pair.club, training: undefined, development: { ...state.development!, home: null, coach: null } };
  const loaded = sportingWarmup(there, rpg, { rivalName: pair.rival, ordinaryName: pair.rival, champion: false, live: true }, plan, side, 'a633-v2', 3, true, 6);
  if (!loaded) return;
  const { sportingWarmup: _own, ...detached } = loaded;
  return { ...detached, quickMatchV1: 1, setup: { ...loaded.setup, seed: `${state.athlete.createdAtMs}:quick-match:${state.matchSeq}:${session}:${pair.rival}` } };
}
