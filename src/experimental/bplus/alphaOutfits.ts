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

type OutfitArchive = Pick<ArchiveProgress, 'owned' | 'equipped'>;
type OutfitStyleId = 'movement' | 'precision';
type OutfitStyleBonus = { agility: number; control: number };
export type AlphaOutfitStyle = {
  id: OutfitStyleId;
  tier: ArchiveTier;
  pieces: { slot: OutfitSlot; id: ModelId; owned: boolean; worn: boolean }[];
  ownedCount: number;
  wornCount: number;
  collected: boolean;
  fullyWorn: boolean;
  /** Small provisional increase, for the caller's isolated ordinary-Live pilot only. */
  bonus: OutfitStyleBonus;
};

const STYLE_IDS = ['movement', 'precision'] as const;
const styleGrade = (id: OutfitStyleId, slot: OutfitSlot) =>
  (id === 'movement' ? slot === 'shoes' || slot === 'shorts' : slot === 'wristband' || slot === 'jersey')
    ? 'rare' : 'common';
const outfitStyleCatalog = ARCHIVE_TIERS.flatMap(tier => STYLE_IDS.flatMap(id => {
  const pieces = ALPHA_OUTFIT_SLOTS.flatMap(slot => {
    const model = ARCHIVE_MODELS.find(candidate => candidate.tier === tier &&
      candidate.slot === slot && candidate.grade === styleGrade(id, slot));
    return model ? [{ slot, id: model.id }] : [];
  });
  // If the catalog changes, do not represent incomplete recipes as valid.
  return pieces.length === ALPHA_OUTFIT_SLOTS.length ? [{ id, tier, pieces }] : [];
}));

/**
 * Two curated fits per discovered clothing series. Both use 2 common + 2 rare;
 * they reuse legal inventory rather than creating models or altering drops.
 * Merge does not enter the recipe: eligible pieces qualify at any upgrade level.
 */
export function describeAlphaOutfitStyles(archive?: OutfitArchive): AlphaOutfitStyle[] {
  if (!archive || !Array.isArray(archive.owned)) return [];
  const discovered = new Set(describeAlphaOutfits(archive).map(outfit => outfit.tier));
  const owned = new Set(archive.owned);
  return outfitStyleCatalog.filter(style => discovered.has(style.tier)).map(style => {
    const pieces = style.pieces.map(piece => ({
      ...piece,
      owned: owned.has(piece.id),
      worn: owned.has(piece.id) && archive.equipped?.[piece.slot] === piece.id,
    }));
    const ownedCount = pieces.filter(piece => piece.owned).length;
    const wornCount = pieces.filter(piece => piece.worn).length;
    return {
      ...style,
      pieces,
      ownedCount,
      wornCount,
      collected: ownedCount === ALPHA_OUTFIT_SLOTS.length,
      fullyWorn: wornCount === ALPHA_OUTFIT_SLOTS.length,
      bonus: style.id === 'movement' ? { agility: .1, control: 0 } : { agility: 0, control: .1 },
    };
  });
}

/** Read only actual, fully owned and equipped clothing; mixed choices get no set bonus. */
export function activeAlphaOutfitStyle(archive?: OutfitArchive): AlphaOutfitStyle | undefined {
  const worn = describeAlphaOutfitStyles(archive).filter(style => style.fullyWorn);
  // An exact four-piece loadout can match at most one recipe. Never stack.
  return worn.length === 1 ? worn[0] : undefined;
}

export function alphaOutfitBonus(archive?: OutfitArchive): OutfitStyleBonus {
  return activeAlphaOutfitStyle(archive)?.bonus ?? { agility: 0, control: 0 };
}
