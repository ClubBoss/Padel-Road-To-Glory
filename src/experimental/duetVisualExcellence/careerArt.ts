import type { DeltaArenaEvent } from '../w19/deltaEngine';

/** Club emblem per frontier index (FRONTIERS order). Index 0 is the existing Wave X.8 emblem. */
export const DUET_CLUB_EMBLEMS: readonly string[] = [
  '/assets/wave-x8/career/emblem-municipal-club.webp',
  '/assets/duet-visual-excellence/career/emblem-regional-clay-circuit.webp',
  '/assets/duet-visual-excellence/career/emblem-coastal-masters.webp',
  '/assets/duet-visual-excellence/career/emblem-champions-arena.webp',
];

/** Medal per arena cup. Glass is the existing Wave X.8 medal. */
export const DUET_CUP_MEDALS: Readonly<Record<DeltaArenaEvent, string>> = {
  glass: '/assets/wave-x8/career/medal-glass-cup.webp',
  overhead: '/assets/duet-visual-excellence/career/medal-overhead-cup.webp',
  precision: '/assets/duet-visual-excellence/career/medal-precision-cup.webp',
};
