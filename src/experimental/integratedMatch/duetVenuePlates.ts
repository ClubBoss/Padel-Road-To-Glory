import type { PadelSpritePack } from './spriteAtlas';

/**
 * Optional per-venue court plates (Duet Visual Excellence, review-only patch).
 * Every plate keeps the shared 896x1200 court geometry; only the surroundings change.
 * Presentation only: a plate that fails to load or does not match the pack's court size is ignored.
 */
export type DuetVenueId = 'municipal' | 'regional_clay' | 'coastal_masters' | 'champions_arena';

const base = import.meta.env.BASE_URL ?? '/';
export const DUET_VENUE_PLATES: Readonly<Record<DuetVenueId, string | null>> = {
  municipal: null, // keeps the existing indoor hall plate
  regional_clay: `${base}assets/duet-visual-excellence/venues/regional-clay-circuit.webp`,
  coastal_masters: `${base}assets/duet-visual-excellence/venues/coastal-masters.webp`,
  champions_arena: `${base}assets/duet-visual-excellence/venues/champions-arena.webp`,
};

const DUET_VENUE_ORDER: readonly DuetVenueId[] = ['municipal', 'regional_clay', 'coastal_masters', 'champions_arena'];
/** Frontier index (FRONTIERS order) to venue id. Undefined or out of range keeps the default court. */
export function duetVenueOf(frontier: number | undefined): DuetVenueId | undefined {
  return frontier === undefined || !Number.isInteger(frontier) ? undefined : DUET_VENUE_ORDER[frontier];
}

/** Returns the pack with the venue plate as its court image, or the pack unchanged. Never rejects. */
export function withVenuePlate(pack: PadelSpritePack, venueId: DuetVenueId | undefined): Promise<PadelSpritePack> {
  const url = venueId ? DUET_VENUE_PLATES[venueId] : null;
  if (!url) return Promise.resolve(pack);
  return new Promise(resolve => {
    const image = new Image();
    image.decoding = 'async';
    image.onload = () => resolve(image.naturalWidth === pack.courtImage.naturalWidth && image.naturalHeight === pack.courtImage.naturalHeight
      ? { ...pack, courtImage: image } : pack); // geometry guard
    image.onerror = () => resolve(pack);
    image.src = url;
  });
}
