import { paintedArt } from '../careerWorld/paintedArt';
import type { ArchiveSlot } from '../bplus/archive';
import type { DeltaArenaEvent } from '../w19/deltaEngine';

export interface LivingRoomPlateConfig {
  readonly src: string;
  readonly athlete: { readonly left: number; readonly bottom: number; readonly height: number };
  readonly wardrobe: { readonly left: number; readonly top: number };
  readonly train: { readonly left: number; readonly top: number };
}

export const LIVING_ROOM_PLATES: readonly LivingRoomPlateConfig[] = [
  // Tier 0: New Wave X.1 modular pixel-art starter bedroom with recognizable wooden wardrobe & training mat/dumbbells.
  {
    src: '/assets/wave-x/room-0-starter.webp',
    athlete: { left: 49, bottom: 24, height: 31 },
    wardrobe: { left: 43, top: 26 },
    train: { left: 78, top: 58 },
  },
  // Tiers 1-3: Existing earned housing progression plates preserved with calibrated proportions.
  {
    src: '/assets/unified-career/room-1.webp',
    athlete: { left: 49, bottom: 25, height: 31.5 },
    wardrobe: { left: 36, top: 22 },
    train: { left: 77, top: 52 },
  },
  {
    src: '/assets/unified-career/room-2.webp',
    athlete: { left: 55, bottom: 24, height: 31.5 },
    wardrobe: { left: 39, top: 29 },
    train: { left: 73, top: 50 },
  },
  {
    src: '/assets/unified-career/room-3.webp',
    athlete: { left: 51, bottom: 25, height: 31.5 },
    wardrobe: { left: 40, top: 27 },
    train: { left: 76, top: 52 },
  },
] as const;

export function resolveLivingRoomPlate(housingTier: number): LivingRoomPlateConfig {
  const idx = Math.max(0, Math.min(LIVING_ROOM_PLATES.length - 1, housingTier));
  return LIVING_ROOM_PLATES[idx] ?? LIVING_ROOM_PLATES[0];
}

export const WAVE_X_BACKDROPS = {
  equipment: '/assets/wave-x/equipment-backdrop.webp',
  matchday: '/assets/wave-x/matchday-backdrop.webp',
} as const;

export function resolvePartnerPortrait(partnerId: string): string {
  if (partnerId === 'partner_sofia') return paintedArt('/assets/wave-x/portrait-sofia.webp');
  if (partnerId === 'partner_lucas') return paintedArt('/assets/wave-x/portrait-lucas.webp');
  return paintedArt('/assets/wave-x/portrait-mateo.webp');
}

export const ALEX_PORTRAIT = '/assets/wave-x/portrait-alex.webp';

export function resolveRivalPortrait(opts: {
  champion: boolean;
  arenaEvent?: DeltaArenaEvent;
  rivalName: string;
  slotIndex?: number;
}): { src: string; theme: 'regulars' | 'contenders' | 'champion' | 'arena' } {
  if (opts.arenaEvent) {
    return { src: '/assets/wave-x/portrait-rivals-arena.webp', theme: 'arena' };
  }
  if (opts.champion) {
    return { src: '/assets/wave-x/portrait-rivals-champion.webp', theme: 'champion' };
  }
  const lower = opts.rivalName.toLowerCase();
  if ((opts.slotIndex ?? 0) % 2 === 1 || lower.includes('nora') || lower.includes('sam') || lower.includes('valeria') || lower.includes('tomas')) {
    return { src: '/assets/wave-x/portrait-rivals-contenders.webp', theme: 'contenders' };
  }
  return { src: '/assets/wave-x/portrait-rivals-regulars.webp', theme: 'regulars' };
}

export function resolveEquipmentSlotArt(slot: ArchiveSlot, equippedId?: string): string {
  if (slot === 'racket') {
    if (equippedId?.includes(':epic') || equippedId?.includes(':legendary')) {
      return '/assets/premium-equipment/backyard-pro-racket-a30-256.png';
    }
    if (equippedId?.startsWith('1:') || equippedId?.startsWith('2:')) {
      return '/assets/premium-equipment/backyard-rally-racket-a30-256.png';
    }
    return '/assets/premium-equipment/northglass-rally-racket-a30-256.png';
  }
  const fallback: Record<Exclude<ArchiveSlot, 'racket'>, string> = {
    jersey: '/assets/premium-equipment/backyard-rally-jersey-256.png',
    overgrip: '/assets/premium-equipment/backyard-rally-overgrip-256.png',
    wristband: '/assets/premium-equipment/backyard-rally-wristband-256.png',
    shorts: '/assets/premium-equipment/backyard-rally-shorts-256.png',
    shoes: '/assets/premium-equipment/backyard-rally-shoes-256.png',
  };
  return fallback[slot];
}
