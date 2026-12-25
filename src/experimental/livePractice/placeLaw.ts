/**
 * Career World TEST, place law 1: where a drive goes decides something. A drive the player aims past both rivals reaches them late, one
 * aimed at a body comes back sooner. Counts only for a drive aimed by hand: Auto, the partner and the rivals play as before, and a lob
 * goes over the pair anyway. A set without the mark plays as before. A change of any number here needs a new mark. Measured: docs/place-law-1.md.
 */
export type PlaceLawMark = { readonly placeLawV1?: 1 };
export const hasPlaceLawMark = (v: unknown): boolean => Boolean(v && typeof v === 'object' && Object.hasOwn(v, 'placeLawV1'));

type Spot = Readonly<{ x: number; z: number }>;
/** Metres between the line of the drive and the nearest rival it passes. A rival behind the landing place is measured to that place. */
export function passingRoom(from: Spot, target: Spot, rivals: readonly Spot[]): number {
  return Math.min(...rivals.map(r => {
    const along = Math.max(0, Math.min(1, (r.z - from.z) / (target.z - from.z || 1)));
    return Math.abs(from.x + (target.x - from.x) * along - r.x);
  }));
}
/** Room at which a drive is neither good nor bad, ticks for each metre more or less, and the two ends. */
const EVEN = .8, STEP = 30, WORST = -16, BEST = 24;
/** Match ticks by which the rivals react later (or sooner, below zero) to a drive with this room. */
export const placeBite = (room: number): number => Math.max(WORST, Math.min(BEST, STEP * (room - EVEN)));
/** Past this room the drive counts as open: the court shows it in the aim area. */
export const OPEN_ROOM = 1.1;
