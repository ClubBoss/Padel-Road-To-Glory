import type { RpgState } from '../../lib/legacies/progression';
import { BASE_RACKET_V1 } from '../bplus/racketChoiceV1';
import { ownWarmup } from '../livePractice/ownWarmup';
import type { DeltaState } from '../w19/deltaEngine';
import { kitFittingPreview, type KitFitting } from './kitFitting';

/** No equip command: borrow a verified fitting only as an in-memory warm-up input. */
export function kitWarmup(state: DeltaState, rpg: RpgState, rival: string, fitting: KitFitting) {
  const preview = kitFittingPreview(state, fitting);
  const archive = state.archive;
  if (!preview || !archive || state.trialPartner || state.sportResearch) return;
  const selected = archive.racketChoiceV1?.selected;
  // The current physical drill does not run ordinary Live's versioned racket tuning.
  if (selected && selected !== BASE_RACKET_V1 &&
      (archive.equipped.racket === BASE_RACKET_V1 || preview.after.racket === BASE_RACKET_V1)) return;
  const worn = ownWarmup(state, rpg, rival);
  const proposed = ownWarmup({...state, archive: {...archive, equipped: preview.after}}, rpg, rival);
  const wornAlex = worn?.builds.alex, proposedAlex = proposed?.builds.alex;
  if (!worn || !proposed || !wornAlex || !proposedAlex || (['power', 'agility', 'control'] as const)
    .every(axis => wornAlex[axis] === proposedAlex[axis])) return;
  return { worn, proposed };
}
