import { masteryDuplicateOutcome } from '../bplus/equipmentMastery';
import type { ArchiveLoadout } from '../bplus/archive';
import type { DeltaState } from '../w19/deltaEngine';

type Model = NonNullable<ArchiveLoadout[keyof ArchiveLoadout]>;

/** Identify a new draw in the real current purchase receipt, not an older/earned item. */
export function purchasedKitReview(state: DeltaState, model: Model): number | undefined {
  const archive = state.archive;
  const receipt = archive?.cases.at(-1);
  if (!archive || receipt?.kind !== 'sport' || receipt.seq !== state.matchSeq ||
      !(receipt.ppHalf < 0) || state.draft || state.tour?.active || !archive.owned.includes(model) ||
      !receipt.draws.some(draw => draw.id === model && (!draw.duplicate || masteryDuplicateOutcome(archive,receipt,model)?.kind==='promoted'))) return;
  return archive.cases.length - 1;
}
