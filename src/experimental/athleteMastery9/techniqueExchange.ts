import {availableSp, techniqueAccessV1, techniqueEquippedCountV1, techniqueEquippedV1, techniqueLearnedV1, toggleTechniqueV1, type RpgState} from '../../lib/legacies/progression';
import {TECHNIQUE_ACTIVE_CAP_V1, techniqueAdmittedV1, type TechniqueIdV1} from './techniqueRegistryV1';

/** One reversible loadout edit, not a purchase or a respec. Never persist half a change. */
export function exchangeKnownTechnique(state:RpgState, from:TechniqueIdV1, to:TechniqueIdV1):RpgState {
  if(state.athleteDevelopmentV1!==3 || from===to || !techniqueAdmittedV1(from,state) || !techniqueAdmittedV1(to,state) ||
    !techniqueEquippedV1(state,from) || techniqueEquippedV1(state,to) || !techniqueLearnedV1(state,from) ||
    !techniqueLearnedV1(state,to) || !techniqueAccessV1(state,to) ||
    (availableSp(state)>0 && techniqueEquippedCountV1(state)<TECHNIQUE_ACTIVE_CAP_V1)) return state;
  const exchanged=toggleTechniqueV1(toggleTechniqueV1(state,from),to);
  return !techniqueEquippedV1(exchanged,from) && techniqueEquippedV1(exchanged,to) &&
    availableSp(exchanged)===availableSp(state) && techniqueEquippedCountV1(exchanged)===techniqueEquippedCountV1(state)
    ? exchanged : state;
}
