import { paintedArt } from '../careerWorld/paintedArt';
import type { DeltaArenaEvent } from '../w19/deltaEngine';

/** Club emblem per frontier index (FRONTIERS order). Index 0 is the existing Wave X.8 emblem. */
const EMBLEMS: readonly string[] = [
  '/assets/wave-x8/career/emblem-municipal-club.webp',
  '/assets/duet-visual-excellence/career/emblem-regional-clay-circuit.webp',
  '/assets/duet-visual-excellence/career/emblem-coastal-masters.webp',
  '/assets/duet-visual-excellence/career/emblem-champions-arena.webp',
];

/** Medal per arena cup. Glass is the existing Wave X.8 medal. */
const MEDALS: Readonly<Record<DeltaArenaEvent, string>> = {
  glass: '/assets/wave-x8/career/medal-glass-cup.webp',
  overhead: '/assets/duet-visual-excellence/career/medal-overhead-cup.webp',
  precision: '/assets/duet-visual-excellence/career/medal-precision-cup.webp',
};

/** Read at use, so the page address decides between the older and the painted picture. */
const live = <T extends object>(older: T): T => new Proxy(older, { get: (from, key) => {
  const src = Reflect.get(from, key) as unknown;
  return typeof src === 'string' ? paintedArt(src) : src;
} });
export const DUET_CLUB_EMBLEMS = live(EMBLEMS);
export const DUET_CUP_MEDALS = live(MEDALS);
