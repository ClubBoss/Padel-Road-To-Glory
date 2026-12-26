import { ARCHIVE_MODELS, type ArchiveSlot, type ModelId } from '../bplus/archive';
import { unifiedAlphaEnabled } from '../athleteMastery9/techniqueMasteryFlag';
import { paintedArt } from '../careerWorld/paintedArt';
import type { ApprovedPairBusts } from '../waveX3/waveX3Assets';

export type VisualWorldGrade = 'common' | 'rare' | 'epic' | 'legendary';

/**
 * Isolated gate for the Premium Visual World & Art Production asset layer:
 * active strictly in the dedicated Unified Closed Alpha profile (including the explicit A633 challenger),
 * keeping all legacy profiles, PR98/99/100 routes, and prior tests byte-identical.
 */
export function unifiedAlphaVisualWorldEnabled(): boolean {
  if (typeof window === 'undefined' || !window.location) return false;
  const { pathname, hostname, search } = window.location;
  return unifiedAlphaEnabled(pathname, hostname, new URLSearchParams(search));
}

const VISUAL_WORLD_CATALOG_SLOTS = new Set<ArchiveSlot>(['racket', 'jersey', 'overgrip', 'wristband']);
const VISUAL_WORLD_CATALOG_IDS = new Set<string>(
  ARCHIVE_MODELS.filter(m => VISUAL_WORLD_CATALOG_SLOTS.has(m.slot)).map(m => m.id),
);

/**
 * Resolves bespoke 128×128 lossless pixel-art catalog illustrations for all 56
 * non-shoe/non-short archive models (14 rackets, 14 jerseys, 14 overgrips, 14 wristbands).
 * Shoes & shorts retain their existing 28 bespoke 256px Duet / Grand illustrations.
 */
export function visualWorldCatalogArt(
  slot: ArchiveSlot,
  id?: ModelId,
  enabled = unifiedAlphaVisualWorldEnabled(),
): string | undefined {
  if (!enabled || !id || !VISUAL_WORLD_CATALOG_SLOTS.has(slot)) return undefined;
  if (id.split(':')[1] !== slot || !VISUAL_WORLD_CATALOG_IDS.has(id)) return undefined;
  return '/assets/visual-world/catalog/' + id.replaceAll(':', '-') + '.webp';
}

/** Original closed/open 128×128 pixel-art equipment case illustration by rarity grade. */
export function visualWorldChestArt(grade: VisualWorldGrade, phase: 'anticipation' | 'revealed'): string {
  const state = phase === 'anticipation' ? 'closed' : 'open';
  return paintedArt(`/assets/visual-world/rewards/chest-${grade}-${state}.webp`);
}

/** Original bespoke 128×128 pixel-art Club Championship Trophy for frontier stages 0..3. */
export function visualWorldClubTrophy(frontierIndex: number): string | undefined {
  if (!Number.isInteger(frontierIndex) || frontierIndex < 0 || frontierIndex > 3) return undefined;
  return paintedArt(`/assets/visual-world/rewards/trophy-club-${frontierIndex}.webp`);
}

/** Original 480×240 pixel-art Club Training & Showcase stage backdrop for frontier stages 0..3. */
export function visualWorldClubStage(frontierIndex: number): string {
  const idx = Math.max(0, Math.min(3, frontierIndex));
  return paintedArt(`/assets/visual-world/stages/stage-club-${idx}.webp`);
}

/**
 * Original 192px pixel-art portraits for the 3 Arena Cup specialist rival pairs
 * (`DELTA_ARENA_RIVALS`: Yara & Noa, Jules & Ren, Aya & Emil).
 */
export const VISUAL_WORLD_ARENA_PAIR_BUSTS: Readonly<Record<string, ApprovedPairBusts>> = {
  'Yara & Noa': {
    a: '/assets/visual-world/portraits/yara.webp',
    b: '/assets/visual-world/portraits/noa.webp',
    thumbA: '/assets/visual-world/portraits/yara.webp',
    thumbB: '/assets/visual-world/portraits/noa.webp',
    nameA: 'Yara',
    nameB: 'Noa',
    mirrorSafe: false,
  },
  'Jules & Ren': {
    a: '/assets/visual-world/portraits/jules.webp',
    b: '/assets/visual-world/portraits/ren.webp',
    thumbA: '/assets/visual-world/portraits/jules.webp',
    thumbB: '/assets/visual-world/portraits/ren.webp',
    nameA: 'Jules',
    nameB: 'Ren',
    mirrorSafe: false,
  },
  'Aya & Emil': {
    a: '/assets/visual-world/portraits/aya.webp',
    b: '/assets/visual-world/portraits/emil.webp',
    thumbA: '/assets/visual-world/portraits/aya.webp',
    thumbB: '/assets/visual-world/portraits/emil.webp',
    nameA: 'Aya',
    nameB: 'Emil',
    mirrorSafe: false,
  },
};

/** Tour cups, drawn by scripts/art/tour_cups.py to stand beside the club trophies, and the shields of the three League divisions (league_shields.py). */
export function tourCupArt(tier: string): string | undefined {
  if (/^league-[123]$/.test(tier)) return paintedArt(`/assets/visual-world/rewards/${tier}.webp`);
  return ['open', 'regional', 'national', 'world'].includes(tier) ? paintedArt(`/assets/visual-world/rewards/cup-${tier}.webp`) : undefined;
}
