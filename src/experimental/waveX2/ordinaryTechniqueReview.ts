import type { MatchPlan } from '../../core/match/rallyTrace';
import { angleAccess, netRushAccess, techniqueAccessV1, type RpgState } from '../../lib/legacies/progression';
import { TECHNIQUE_ADMITTED_IDS_V1 } from '../athleteMastery9/techniqueRegistryV1';
import type { DeltaState } from '../w19/deltaEngine';
import { editableOrdinaryLivePreparation } from './rematchPreparation';
import type { NextMatch } from './waveX2Model';

/** A view-only detour from ordinary Live. Unequipping changes the setup, not the return target. */
export function ordinaryTechniquePreparation(state: DeltaState, rpg: RpgState, intent: NextMatch | null | undefined,
  plan: MatchPlan, side?: 'left' | 'right', explicitPostCrownLive = false) {
  const canReview = rpg.techniqueProfileV1 === 'ordinary-techniques-v1'
    ? TECHNIQUE_ADMITTED_IDS_V1.some(id => techniqueAccessV1(rpg,id))
    : (rpg.learnedAngle && angleAccess(rpg)) || (rpg.learnedNetRush && netRushAccess(rpg));
  if (state.sportResearch || !canReview) return;
  return editableOrdinaryLivePreparation(state,intent,plan,side,explicitPostCrownLive);
}
