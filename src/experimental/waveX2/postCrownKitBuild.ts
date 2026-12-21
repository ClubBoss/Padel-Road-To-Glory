import type { MatchPlan } from '../../core/match/rallyTrace';
import { postCrownOrdinaryLivePair, type DeltaState } from '../w19/deltaEngine';
import { reviewMatchRecipe, type MatchRecipe } from './careerBuild';
import { developmentPreparationTarget, preparationChoice, sameOrdinaryLivePreparation, type PreparationTarget } from './rematchPreparation';
import type { NextMatch } from './waveX2Model';

/** A late ordinary Live choice, not the default unselected Quick card or a Crown event. */
export function postCrownKitBuildPreparation(state:DeltaState, intent:NextMatch|undefined|null, enabled:boolean,
  plan:MatchPlan, side?:'left'|'right') {
  if (!enabled || !intent?.postCrownOrdinaryLive || intent.ordinaryName!==intent.rivalName || intent.champion ||
      intent.arenaEvent || intent.elite || state.draft || !postCrownOrdinaryLivePair(state,intent.rivalName)) return;
  return developmentPreparationTarget(state,intent,'live',plan,side,true);
}

/** Stage only after the exact worn kit is confirmed on the same still-editable target.
 * Advanced recipe pins still need their existing separate authority. */
export function stagePostCrownKitBuild(state:DeltaState, requested:PreparationTarget, current:PreparationTarget|undefined,
  recipe:MatchRecipe, sides:boolean) {
  if (!sameOrdinaryLivePreparation(requested,current) || !postCrownOrdinaryLivePair(state,requested.rival) ||
      !preparationChoice(state,requested,true,true)) return;
  const review=reviewMatchRecipe(state,recipe,sides);
  if (review.kind!=='ready' || review.kit!=='current') return;
  return developmentPreparationTarget(state,{rivalName:requested.rival,champion:false},'live',recipe.plan,recipe.side,true);
}
