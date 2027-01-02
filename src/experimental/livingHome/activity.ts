/** Active home activity exclusivity in the new fair comparable TEST only.
 * This is a read-only guard on the existing saved profile marker, never a URL.
 * Passive bank income/rest and the existing match/coach rules are untouched. */
import type {DeltaState} from '../w19/deltaEngine';
import type {IncHost} from '../incrementalV02/state';

const exclusive = (delta:DeltaState) => delta.archive?.comparableEconomyV1?.v === 3;
export const trainingBlocksContent = ({delta}:Pick<IncHost,'delta'>) => exclusive(delta) && Boolean(delta.livingV1?.now);
export const contentBlocksLivingTraining = ({delta,inc}:Pick<IncHost,'delta'|'inc'>) => exclusive(delta) && Boolean(inc?.content);
export const overlappingHomeActivities = (h:Pick<IncHost,'delta'|'inc'>) => trainingBlocksContent(h) && Boolean(h.inc?.content);
