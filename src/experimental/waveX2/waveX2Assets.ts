import type { LivingRoomPlateConfig } from '../waveX/waveXAssets';
import { LIVING_ROOM_PLATES } from '../waveX/waveXAssets';

/**
 * Wave X.2 presentation assets.
 *
 * Honesty rule: a painted pair portrait is shown only for the one pair it was drawn for.
 * Every other named pair gets a typographic crest (initials + playing style), never a
 * borrowed face. Missing package: 11 pair portraits (F2 x3, F3 x3, F4 x3, Overhead Cup,
 * Precision Cup), listed in docs/wave-x2-commercial-experience.md.
 */
const BOUND_PAIR_PORTRAITS: Readonly<Record<string, string>> = {
  'Mia & Leo': '/assets/wave-x/portrait-rivals-regulars.webp',
  'Nora & Sam': '/assets/wave-x/portrait-rivals-contenders.webp',
  'Inez & Dani': '/assets/wave-x/portrait-rivals-champion.webp',
  'Yara & Noa': '/assets/wave-x/portrait-rivals-arena.webp',
};

export type PairArt =
  | { readonly kind: 'portrait'; readonly src: string }
  | { readonly kind: 'crest'; readonly initials: string; readonly hue: number };

export function resolvePairArt(pairName: string): PairArt {
  const src = BOUND_PAIR_PORTRAITS[pairName];
  if (src) return { kind: 'portrait', src };
  const initials = pairName
    .split('&')
    .map(part => part.trim().charAt(0).toUpperCase())
    .filter(Boolean)
    .join('');
  let hash = 0;
  for (const ch of pairName) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return { kind: 'crest', initials: initials || '?', hue: hash % 360 };
}

/** Tier 0 keeps the X.1 starter layout (wardrobe + training corner) with the original warm light baked in. */
export const WAVE_X2_ROOM_PLATES: readonly LivingRoomPlateConfig[] = [
  { ...LIVING_ROOM_PLATES[0]!, src: '/assets/wave-x2/room-0-warm.webp' },
  ...LIVING_ROOM_PLATES.slice(1),
];

export function resolveX2RoomPlate(tier: number): LivingRoomPlateConfig {
  return WAVE_X2_ROOM_PLATES[Math.max(0, Math.min(WAVE_X2_ROOM_PLATES.length - 1, tier))]!;
}

export const HOUSING_TITLES = {
  en: ['Borrowed Room', 'Shared Flat', 'Club Studio', 'Court Loft'],
  ru: ['Снятая комната', 'Комната с соседом', 'Клубная студия', 'Лофт у корта'],
} as const;

/** "Frontier 1 · Municipal Club" -> { stage: 'Frontier 1', venue: 'Municipal Club' } */
export function splitFrontierName(name: string): { stage: string; venue: string } {
  const [stage, ...rest] = name.split('·');
  return { stage: (stage ?? '').trim(), venue: rest.join('·').trim() || name };
}
