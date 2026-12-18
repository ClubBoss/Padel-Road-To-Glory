import type { CourtSide } from '../../core/types';
import type { MatchPlan } from '../../core/match/rallyTrace';
import { matchesTrialState, type VerifiedTrialPartner } from '../liveSettlement/verifiedTrialPartner';
import type { DeltaState } from '../w19/deltaEngine';
import type { WaveXRewardInfo } from '../waveX/WaveXCareerView';
import { developmentPreparationTarget } from './rematchPreparation';
import type { NextMatch } from './waveX2Model';

export function trialResultTarget(state:DeltaState,fact:VerifiedTrialPartner | undefined,reward:WaveXRewardInfo | undefined,
    next:NextMatch | null | undefined,plan:MatchPlan,side?:CourtSide) {
  if (!fact || !matchesTrialState(state,fact) || reward?.source!=='live' || reward.champion || reward.arenaEvent ||
      reward.rival!==fact.rival || reward.scoreLabel!==fact.score || reward.won!==fact.won ||
      !next?.live || next.arenaEvent || next.elite || next.champion || next.rivalName!==next.ordinaryName) return;
  return developmentPreparationTarget(state,next,'live',plan,side);
}
