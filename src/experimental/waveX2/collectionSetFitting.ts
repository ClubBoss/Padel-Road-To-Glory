import { ARCHIVE_GRADES, archiveModelsFor, ARCHIVE_SLOTS, ARCHIVE_TIERS, archiveTier, type ArchiveLoadout, type ArchiveTier } from '../bplus/archive';
import type { DeltaState } from '../w19/deltaEngine';
import { createKitFitting, type KitFitting } from './kitFitting';

export type CollectionSetKind = 'basic' | typeof ARCHIVE_GRADES[number];

/** A collection achievement creates no entitlement: every exact item must already be owned. */
export function collectionSetLoadout(state: DeltaState, tier: ArchiveTier, kind: CollectionSetKind): ArchiveLoadout | undefined {
  const archive = state.archive;
  if (!archive || archive.mode !== 'sport-stable' || !ARCHIVE_TIERS.includes(tier) || tier > archiveTier(state.cleared) ||
      (kind !== 'basic' && !ARCHIVE_GRADES.includes(kind))) return;
  const owned = new Set(archive.owned), catalog = archiveModelsFor(archive);
  const loadout: ArchiveLoadout = {};
  for (const slot of ARCHIVE_SLOTS) {
    const available = catalog.filter(m=>m.tier === tier && m.slot === slot && owned.has(m.id) &&
      (kind === 'basic' || m.grade === kind));
    // A mixed basic set keeps any matching item already worn; otherwise use the best owned rarity in this slot.
    const model = available.find(m=>m.id === archive.equipped[slot]) ?? available.at(-1);
    if (!model) return;
    loadout[slot] = model.id;
  }
  return loadout;
}

export function reviewCollectionSet(state: DeltaState, tier: ArchiveTier, kind: CollectionSetKind): KitFitting | undefined {
  const kit = collectionSetLoadout(state,tier,kind);
  if (!kit) return;
  const changes: ArchiveLoadout = {};
  for (const slot of ARCHIVE_SLOTS) if (kit[slot] !== state.archive?.equipped[slot]) changes[slot] = kit[slot];
  return createKitFitting(state,changes,'ordinary-collection');
}
