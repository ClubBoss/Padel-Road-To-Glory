import type { MatchPlan } from '../../core/match/rallyTrace';
import { angleAccess, netRushAccess, type RpgState } from '../../lib/legacies/progression';
import type { DeltaState } from '../w19/deltaEngine';
import { editableOrdinaryLivePreparation } from './rematchPreparation';
import type { NextMatch } from './waveX2Model';

/** A view-only detour from ordinary Live. Unequipping changes the setup, not the return target. */
export function ordinaryTechniquePreparation(state: DeltaState, rpg: RpgState, intent: NextMatch | null | undefined,
  plan: MatchPlan, side?: 'left' | 'right', explicitPostCrownLive = false) {
  if (state.sportResearch || !((rpg.learnedAngle && angleAccess(rpg)) ||
      (rpg.learnedNetRush && netRushAccess(rpg)))) return;
  return editableOrdinaryLivePreparation(state,intent,plan,side,explicitPostCrownLive);
}
