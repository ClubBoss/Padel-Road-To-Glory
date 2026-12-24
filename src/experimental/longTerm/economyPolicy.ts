import { ARCHIVE_GRADES, ARCHIVE_MODELS, archiveFamilyId, ARCHIVE_TIERS, archiveModel, archivePrice, commissionOptions, type ModelId } from '../bplus/archive';
import type { DeltaState } from '../w19/deltaEngine';

/**
 * Long-Term RPG TEST, Mission 2: a case-led economy.
 *
 * Equipment is found, not bought: Sport cases, natural duplicates, Merge and the collection. Cash is for the athlete's
 * life (Home, trainers, Legacy Wings) and for skipping a cooldown. The only Cash equipment left is the basic kit:
 * a missing Common model of the first tier, which a commission can add once (you then own it, so it cannot repeat).
 */
export const basicKitModel = (id: ModelId) => archiveModel(id).tier === 1 && archiveModel(id).grade === 'common';
export const caseLedCommissionOptions = (s: DeltaState) => commissionOptions(s).filter(basicKitModel);
/** True when a change adds no Cash commission beyond the basic kit. */
export function caseLedChange(before: DeltaState, after: DeltaState): boolean {
  const old = before.archive?.cases.length ?? 0;
  return (after.archive?.cases ?? []).slice(old).every(c => c.kind !== 'commission' || basicKitModel(c.model as ModelId));
}

/** Evaluation only (not granted): a one-time PP reward for each completed collection set, bounded in total. */
export const COLLECTION_SET_PP = 12;
export const COLLECTION_PP_CAP = 120;
export function collectionSetPP(completedSets: number) { return Math.min(COLLECTION_PP_CAP, COLLECTION_SET_PP * Math.max(0, completedSets)); }
/**
 * A case loop funds itself only if the PP a case returns on average reaches its price. Returns the worst tier's
 * return per PP spent for a given mean PP refund per case; below 1 means no self-funding loop.
 */
export function chestPPReturn(meanRefundPP: number): number {
  return Math.max(...ARCHIVE_TIERS.map(t => meanRefundPP / archivePrice(t, { kind: "sport" })));
}

/** Completed collection sets: each tier's six-slot Basic set and each exact-rarity series (as the milestones count them). */
export function completedCollectionSets(s: DeltaState): number {
  const owned = new Set<ModelId>((s.archive?.owned ?? []).map(archiveFamilyId));
  let done = 0;
  for (const tier of ARCHIVE_TIERS) {
    if (new Set(ARCHIVE_MODELS.filter(m => m.tier === tier && owned.has(m.id)).map(m => m.slot)).size === 6) done++;
    for (const grade of ARCHIVE_GRADES) {
      const all = ARCHIVE_MODELS.filter(m => m.tier === tier && m.grade === grade);
      if (all.length && all.every(m => owned.has(m.id))) done++;
    }
  }
  return done;
}
