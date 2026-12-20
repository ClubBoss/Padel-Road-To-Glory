import { CONTROL_RACKET_V2, BASE_RACKET_V1, isRacketModelV2, racketVariantDelta, readRacketChoiceV1, type LiveRacketVariantV1 } from '../bplus/racketChoiceV1';
import { permanentRank, type RpgState } from '../../lib/legacies/progression';
import { INTEGRATED_RPG_V5 } from '../livePractice/heroMasteryV1';
import type { LoadedSetup } from '../livePractice/careerSetup';
import { ownWarmup } from '../livePractice/ownWarmup';
import { CONVERGENCE_SCALE, setupBuilds, validLiveRacketVariantSetup, type SportingSetup } from '../livePractice/sportingSetup';
import { effectiveAxes, type DeltaState } from '../w19/deltaEngine';

/** Only projects an existing earned choice. The setup is a disposable feed;
 * no stamina ledger, named opponent policy, record, or career write is mounted. */
export function tunedRacketWarmup(state: DeltaState, rpg: RpgState, rival: string) {
  const archive = state.archive;
  const choice = archive && readRacketChoiceV1(archive.racketChoiceV1, archive);
  const model = choice?.selected;
  if (choice?.version !== 2 || !isRacketModelV2(model) || archive?.equipped.racket !== BASE_RACKET_V1 ||
      rpg.earnedSets[choice.seq - 1] !== choice.matchId || state.trialPartner || state.sportResearch) return;
  const warmup = ownWarmup(state, rpg, rival);
  const loaded = warmup && projectTunedRacketFeed(state,rpg,{
    ...warmup,setup:{...warmup.setup,rivalName:rival,frontierIndex:state.cleared,champion:false},
  },model);
  return loaded ? { loaded, model, drill:model === CONTROL_RACKET_V2 ? 'glass' as const : undefined } : undefined;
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
