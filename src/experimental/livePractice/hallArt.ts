import type { CourtVenueSpec } from '../integratedMatch/venueAtmosphere';
import type { SportingSetup } from './sportingSetup';
import clay from '../../assets/integrated-match/court-halls/clay.webp';
import coast from '../../assets/integrated-match/court-halls/coast.webp';
import arena from '../../assets/integrated-match/court-halls/arena.webp';

/** The club that hosts this match: after the Crown the court it is played on. Title sets have no per-frame venue effects, but are still played at their club. */
export const hallClub = (venue: Pick<CourtVenueSpec, 'frontierIndex'> | undefined, setup: Pick<SportingSetup, 'frontierIndex' | 'clubRevisitV1' | 'groundV1'> | undefined): number =>
  setup?.groundV1 ?? venue?.frontierIndex ?? setup?.clubRevisitV1?.club ?? setup?.frontierIndex ?? 0;
/** Club order: Municipal keeps the original brick hall that ships with the sprite pack. */
export const HALL_URLS: readonly (string | undefined)[] = [undefined, clay, coast, arena];

/** Never swap the backdrop while the ball is in play, including when paused mid-rally. */
export function hallArtMayAppear(phase: string, beforeServe: boolean): boolean {
  return beforeServe && (phase === 'ready' || phase === 'paused');
}

/** Loads one venue hall. Any failure or size mismatch falls back to the brick hall, never blocks a match. */
export async function loadHallArt(frontierIndex: number | undefined): Promise<HTMLImageElement | undefined> {
  const url = HALL_URLS[frontierIndex ?? 0];
  if (!url) return undefined;
  const image = new Image();
  image.src = url;
  try { await image.decode(); } catch { return undefined; }
  return image.naturalWidth === 896 && image.naturalHeight === 1200 ? image : undefined;
}
