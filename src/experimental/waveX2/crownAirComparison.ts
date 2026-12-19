import { availableSp, techniqueTier, type RpgState } from '../../lib/legacies/progression';
import { ARCHIVE_SLOTS } from '../bplus/archive';
import type { CrownMastery } from '../livingWorld7/crownMastery';
import { developmentPreparationTarget } from './rematchPreparation';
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

/** Transfer carries the two owned builds only. The other rival keeps its own
 * legitimately played Crown opening; neither source slot is edited. */
export function transferCrownAirComparison(
  state:DeltaState, rpg:RpgState, book:CrownMastery|undefined,
  pair:Readonly<{A?:MatchRecipe; B?:MatchRecipe}>, sideAvailable:boolean,
) {
  if (book?.career!==String(state.athlete.createdAtMs) || book.rounds.length!==2 || state.draft ||
      rpg.activeAngle || !state.archive) return;
  const proof=book.disciplines?.find(row=>row.technique==='rush');
  if (!proof || proof.tier<2 || proof.tier>techniqueTier(rpg,'rush') ||
      rpg.earnedSets[proof.seq-1]!==proof.matchId || proof.seq>state.matchSeq ||
      !postCrownOrdinaryLivePair(state,proof.rival) || !book.rounds.some(row=>row.rival===proof.rival)) return;
  const opposite=book.rounds.find(row=>row.rival!==proof.rival);
  if (!opposite || opposite.seq>=proof.seq || rpg.earnedSets[opposite.seq-1]!==opposite.matchId ||
      opposite.plan===proof.plan || (opposite.side && !sideAvailable)) return;
  const target=developmentPreparationTarget(state,{rivalName:opposite.rival,champion:false},'live',
    opposite.plan,opposite.side,true);
  const {A:a,B:b}=pair;
  if (!target || !a || !b || a.technique!=='rush' || b.technique!=='none' ||
      a.plan!==proof.plan || b.plan!==a.plan || a.side!==proof.side || b.side!==a.side ||
      a.racketModel!==b.racketModel || !Object.keys(a.kit).length ||
      !ARCHIVE_SLOTS.every(slot=>a.kit[slot]===b.kit[slot])) return;
  const A={...a,plan:opposite.plan,side:opposite.side}, B={...b,plan:opposite.plan,side:opposite.side};
  const air=projectMatchRecipe(state,rpg,A,sideAvailable,{rush:true}), ordinary=projectMatchRecipe(state,rpg,B,sideAvailable,{rush:true});
  if (!air || !ordinary || availableSp(ordinary.rpg)-availableSp(air.rpg)!==1) return;
  return {A,B,target};
}
