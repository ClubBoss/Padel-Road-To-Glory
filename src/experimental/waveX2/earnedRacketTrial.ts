import { BASE_RACKET_V1, isRacketModelV2, readRacketChoiceV1, type RacketChoiceV1 } from '../bplus/racketChoiceV1';
import { mapNativeArchiveToEquipmentLoadout } from '../integratedMatch/contract';
import { stageSetup } from '../livePractice/careerSetup';
import { physicalBuildsV1 } from '../livePractice/physicalV1';
import { clubhouseLiveDepthPilotEnabled } from '../livePractice/heroMasteryV1';
import type { RpgState } from '../../lib/legacies/progression';
import type { DeltaState } from '../w19/deltaEngine';
import { projectTunedRacketFeed } from './tunedRacketWarmup';

export function earnedRacketTrialEnabled(location: Pick<Location,'pathname'|'hostname'|'search'>) {
  const query = new URLSearchParams(location.search);
  return clubhouseLiveDepthPilotEnabled(location.pathname,location.hostname,query) &&
    !['entry','proof','seed','mode','savekey','offline','localoffline','setup','rehearsal','specialize','pairplan',
      'softAngleA1','unifiedStamina','unifiedStamina2'].some(key=>query.has(key));
}

/** Authentic unused V5 offer already exists. Projection alone neither chooses a model
 * nor calls an equipment, unlock, prep/settlement, or persistence authority. */
export function earnedRacketTrial(state:DeltaState,rpg:RpgState,reviewed:RacketChoiceV1,model:unknown) {
  const archive=state.archive;
  const offer=archive && readRacketChoiceV1(archive.racketChoiceV1,archive);
  if (!archive || !offer || offer.version!==2 || offer.selected!==undefined || !isRacketModelV2(model) ||
      reviewed.version!==2 || reviewed.selected!==undefined || reviewed.matchId!==offer.matchId ||
      reviewed.seq!==offer.seq || reviewed.caseIndex!==offer.caseIndex ||
      state.athlete.economy.ledgerVersion!==2 || !state.world?.functional || !state.development ||
      state.draft || state.tour?.active || state.trialPartner || state.sportResearch ||
      state.training || state.development.home || state.development.coach ||
      rpg.sets!==state.matchSeq || offer.seq>state.matchSeq || rpg.earnedSets[offer.seq-1]!==offer.matchId) return;
  // Bind the same fixed court/ball and the same imaginary worn base for both options.
  const stock=stageSetup('early');
  const equipped={...archive.equipped,racket:BASE_RACKET_V1};
  const sandbox={...state,archive:{...archive,equipped}};
  return projectTunedRacketFeed(sandbox,rpg,{
    ...stock,builds:physicalBuildsV1(stock.setup),equipment:mapNativeArchiveToEquipmentLoadout(equipped),
  },model);
}
