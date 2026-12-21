import { ARCHIVE_MODELS, ARCHIVE_TIERS, type ArchiveLoadout, type ArchiveProgress, type ArchiveTier } from './archive';

export const ALPHA_OUTFIT_SLOTS = ['jersey', 'shorts', 'shoes', 'wristband'] as const;
type OutfitSlot = (typeof ALPHA_OUTFIT_SLOTS)[number];
type ModelId = NonNullable<ArchiveLoadout[keyof ArchiveLoadout]>;

type OutfitPiece = { slot: OutfitSlot; ownedIds: ModelId[]; wornId: ModelId | null };
export type AlphaOutfitSeries = {
  tier: ArchiveTier;
  slots: OutfitPiece[];
  ownedCount: number;
  wornCount: number;
  collected: boolean;
  fullyWorn: boolean;
};

/**
 * Displays progress for already-discovered, existing named archive series only.
 * Different rarities and levels of the same clothing series are alternatives,
 * not extra pieces. Collection recognition is a derived cosmetic fact, not a
 * new grant, repeatable event, entitlement, or modifier.
 */
export function describeAlphaOutfits(archive?: Pick<ArchiveProgress, 'owned' | 'equipped'>): AlphaOutfitSeries[] {
  if (!archive || !Array.isArray(archive.owned)) return [];
  const owned = new Set(archive.owned);
  const discovered: AlphaOutfitSeries[] = [];
  for (const tier of ARCHIVE_TIERS) {
    const slots: OutfitPiece[] = ALPHA_OUTFIT_SLOTS.map(slot => {
      // Use only exact IDs and slot assignments in the existing authoritative catalog.
      const ownedIds = ARCHIVE_MODELS.filter(model => model.tier === tier && model.slot === slot && owned.has(model.id))
        .map(model => model.id);
      const candidate = archive.equipped?.[slot];
      return { slot, ownedIds, wornId: candidate && ownedIds.includes(candidate) ? candidate : null };
    });
    const ownedCount = slots.filter(piece => piece.ownedIds.length).length;
    if (ownedCount === 0) continue;
    const wornCount = slots.filter(piece => piece.wornId !== null).length;
    discovered.push({
      tier,
      slots,
      ownedCount,
      wornCount,
      collected: ownedCount === ALPHA_OUTFIT_SLOTS.length,
      fullyWorn: wornCount === ALPHA_OUTFIT_SLOTS.length,
    });
  }
  return discovered;
}
