import type { MatchPlan } from '../../core/match/rallyTrace';
import { angleAccess, netRushAccess, type RpgState } from '../../lib/legacies/progression';
import { postCrownOrdinaryLivePair, type DeltaState } from '../w19/deltaEngine';
import { developmentPreparationTarget, ordinaryBuildPreparation } from './rematchPreparation';
import type { NextMatch } from './waveX2Model';

/** A view-only detour from ordinary Live. Unequipping changes the setup, not the return target. */
export function ordinaryTechniquePreparation(state: DeltaState, rpg: RpgState, intent: NextMatch | null | undefined,
  plan: MatchPlan, side?: 'left' | 'right', explicitPostCrownLive = false) {
  if (state.sportResearch || !((rpg.learnedAngle && angleAccess(rpg)) ||
      (rpg.learnedNetRush && netRushAccess(rpg)))) return;
  if (intent?.postCrownOrdinaryLive === true) {
    if (!explicitPostCrownLive || !intent.ordinaryName || intent.ordinaryName!==intent.rivalName ||
        intent.champion || intent.arenaEvent || intent.elite || state.draft ||
        !postCrownOrdinaryLivePair(state,intent.rivalName)) return;
    return developmentPreparationTarget(state,intent,'live',plan,side,true);
  }
  return ordinaryBuildPreparation(state, intent, plan, side);
}
