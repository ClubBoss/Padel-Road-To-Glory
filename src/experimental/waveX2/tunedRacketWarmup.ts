import { CONTROL_RACKET_V2, isRacketModelV2, racketVariantDelta, type LiveRacketVariantV1 } from '../bplus/racketChoiceV1';
import { permanentRank, type RpgState } from '../../lib/legacies/progression';
import { INTEGRATED_RPG_V5 } from '../livePractice/heroMasteryV1';
import { stageSetup, type LoadedSetup } from '../livePractice/careerSetup';
import { mapNativeArchiveToEquipmentLoadout } from '../integratedMatch/contract';
import { nextOrdinaryRacketTuning } from '../liveSettlement/deltaAdapter';
import { CONVERGENCE_SCALE, setupBuilds, validLiveRacketVariantSetup, type SportingSetup } from '../livePractice/sportingSetup';
import { deltaFrontier, effectiveAxes, type DeltaState } from '../w19/deltaEngine';

/** The legal live selector owns the model. A rehearsal neither equips another
 * racket nor reserves the set; it can be used at any admitted career stage. */
export function ordinaryTunedRacketWarmup(state:DeltaState,rpg:RpgState,
  context:Parameters<typeof nextOrdinaryRacketTuning>[2], shown:LiveRacketVariantV1|undefined) {
  if (!shown || rpg.sets !== state.matchSeq || state.training ||
      state.development?.home || state.development?.coach) return;
  const model = nextOrdinaryRacketTuning(state,rpg,context,true);
  if (!model || model !== shown) return;
  const base=stageSetup('intermediate');
  const loaded=projectTunedRacketFeed(state,rpg,{
    ...base,
    equipment:mapNativeArchiveToEquipmentLoadout(state.archive?.equipped),
    setup:{...base.setup,rivalName:context.rivalName,frontierIndex:deltaFrontier(state).index,champion:false},
  },model);
  return loaded ? {loaded,model,drill:model===CONTROL_RACKET_V2?'glass' as const:undefined} : undefined;
}

/** Private sandbox projection shared by a worn-model warmup and an unspent offer trial.
 * Both callers validate versioned ownership/receipt authority before entering. */
export function projectTunedRacketFeed(state:DeltaState,rpg:RpgState,warmup:LoadedSetup,model:LiveRacketVariantV1) {
  if (warmup.source==='career' || !isRacketModelV2(model)) return;
  const [hero, partner, first, second] = warmup.setup.athletes;
  const base = effectiveAxes({...state,preparedAxis:undefined});
  const offset = racketVariantDelta(model);
  const axis = (key: keyof typeof offset) =>
    (Math.round((base[key] + permanentRank(rpg,key))*100) + offset[key]) / 100;
  const setup: SportingSetup = {
    ...warmup.setup,
    heroMasteryV1:INTEGRATED_RPG_V5, racketVariantV1:model, progression:{angle:false,endurance:0},
    opponentPolicyV1:{version:1,far:['all_rounder','all_rounder']},
    athletes:[{...hero,effective:{power:axis('power'),agility:axis('agility'),control:axis('control')}},partner,first,second],
  };
  if (!validLiveRacketVariantSetup(setup,CONVERGENCE_SCALE)) return;
  return {...warmup,setup,builds:{...warmup.builds,alex:setupBuilds(setup,CONVERGENCE_SCALE).alex}};
}
