import { availableSp, techniqueTier, type RpgState } from '../../lib/legacies/progression';
import type { CrownDisciplineProof } from '../livingWorld7/crownDisciplines';
import { postCrownOrdinaryLivePair, type DeltaState } from '../w19/deltaEngine';
import {
  projectMatchRecipe, recipeRacketModel, saveEmptyAirComparisonRecipes, type MatchRecipe,
} from './careerBuild';

export type CrownAirComparison = Readonly<{
  rival: string; a: MatchRecipe; b: MatchRecipe; points: readonly [number,number];
}>;

/** One accepted proof, one current athlete, one admitted opponent, identical
 * owned kit/tuning/formation/plan. Finite existing point budget in both arms. */
export function buildCrownAirComparison(state:DeltaState,rpg:RpgState,proof:CrownDisciplineProof,sideAvailable:boolean): CrownAirComparison|undefined {
  if (proof.technique!=='rush' || rpg.activeAngle || rpg.learnedNetRush!==true || proof.tier>techniqueTier(rpg,'rush') ||
      rpg.earnedSets[proof.seq-1]!==proof.matchId || proof.seq>state.matchSeq || !state.archive || state.draft ||
      !postCrownOrdinaryLivePair(state,proof.rival)) return;
  const kit={...state.archive.equipped};
  const racketModel=recipeRacketModel(state,rpg,kit);
  const base={plan:proof.plan,...(proof.side ? {side:proof.side}:{}),kit,...(racketModel?{racketModel}:{})};
  const a={...base,technique:'rush' as const}, b={...base,technique:'none' as const};
  const testedAir=projectMatchRecipe(state,rpg,a,sideAvailable,{rush:true});
  const testedOrdinary=projectMatchRecipe(state,rpg,b,sideAvailable,{rush:true});
  if (!testedAir || !testedOrdinary || testedAir.state!==state || testedOrdinary.state!==state) return;
  const air=availableSp(testedAir.rpg), ordinary=availableSp(testedOrdinary.rpg);
  if (ordinary-air!==1) return;
  return {rival:proof.rival,a,b,points:[air,ordinary]};
}

export function saveNewCrownAirComparison(namespace:string,career:number,comparison:CrownAirComparison,
  storage?:Pick<Storage,'getItem'|'setItem'|'removeItem'>) {
  return saveEmptyAirComparisonRecipes(namespace,career,comparison.a,comparison.b,storage);
}
