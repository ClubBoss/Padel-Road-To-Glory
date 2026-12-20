import type { MatchPlan } from '../../core/match/rallyTrace';
import { applyRpg, netRushAccess, techniqueTier, type RpgState } from '../../lib/legacies/progression';
import { deltaFrontier, effectiveAxes, postCrownOrdinaryLivePair, type DeltaState } from '../w19/deltaEngine';
import { stageSetup, type LoadedSetup } from './careerSetup';
import { INTEGRATED_RPG_V5 } from './heroMasteryV1';
import { CONVERGENCE_SCALE, setupBuilds, validHeroMasterySetup, type SportingSetup } from './sportingSetup';

/** Authenticated Matchday snapshot → standard no-save feed. Only the equipped
 * technique's earned tier participates; no Stamina, tuning or one-set boost.
 */
export function netRushWarmup(state: DeltaState, rpg: RpgState, rival: string, plan: MatchPlan): LoadedSetup | undefined {
  if (plan !== 'net_pressure' || !postCrownOrdinaryLivePair(state,rival) || state.draft || state.training ||
      state.development?.home || state.development?.coach || rpg.sets !== state.matchSeq ||
      !rpg.learnedNetRush || !rpg.activeNetRush || !netRushAccess(rpg)) return;
  const tier = techniqueTier(rpg,'rush');
  if (tier === 1) return; // This standard feed demonstrates the existing rear-glass tier.
  const base = stageSetup('intermediate');
  const [alex,...others] = base.setup.athletes;
  const projected = applyRpg({...base.setup,
    athletes:[{...alex,effective:effectiveAxes({...state,preparedAxis:undefined})},...others]},rpg,true,true);
  const setup: SportingSetup = {...projected, champion:false, frontierIndex:deltaFrontier(state).index,rivalName:rival,
    styles:{...base.setup.styles,near:'attacking'},heroMasteryV1:INTEGRATED_RPG_V5,
    opponentPolicyV1:{version:1,far:['all_rounder','all_rounder']},
    progression:{angle:false,endurance:0,tendency:'net_attacker',mastery:{rush:tier}}};
  if (!validHeroMasterySetup(setup,CONVERGENCE_SCALE)) return;
  return {...base,setup,builds:setupBuilds(setup,CONVERGENCE_SCALE)};
}

export function isNetRushWarmup(load: LoadedSetup | null | undefined, drill?: string): boolean {
  return Boolean(drill === 'volley' && load && load.source !== 'career' && load.setup.heroMasteryV1 === INTEGRATED_RPG_V5 &&
    !load.setup.staminaCareerV1 && !load.setup.racketVariantV1 && load.setup.progression?.tendency === 'net_attacker' &&
    load.setup.progression.mastery?.rush && validHeroMasterySetup(load.setup,CONVERGENCE_SCALE));
}
