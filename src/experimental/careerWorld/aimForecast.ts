import { COURT_WORLD } from '../integratedMatch/courtProjection';
import { OPEN_ROOM } from '../livePractice/placeLaw';
import type { RehearsalAimRisk } from '../livePractice/simulation';

/** What the player sees while they hold an aim: the area the ball can come down in and the chance that it stays in play. */
export type AimSpread = Readonly<{ x: number; z: number; chance: number; /** The drive passes both rivals with room to spare. Absent where place law 1 does not count. */ open?: boolean }>;
/** Below this the area turns red and says its number. */
export const RISKY = .9;
/** Share of an even scatter around `at` that stays inside `edge`. */
const inside = (at: number, half: number, edge: number) => half > 0 ? 1 - Math.min(1, Math.max(0, Math.abs(at) + half - edge) / (2 * half)) : 1;
export function aimSpread(risk: RehearsalAimRisk): AimSpread {
  const chance = (1 - (risk.miss ?? 0)) * inside(risk.aim.x, risk.lateralHalfSpan, COURT_WORLD.HALF_W - COURT_WORLD.BALL_RADIUS)
    * inside(risk.aim.z, risk.depthHalfSpan, COURT_WORLD.HALF_L - COURT_WORLD.BALL_RADIUS);
  return { x: risk.lateralHalfSpan, z: risk.depthHalfSpan, chance, ...(risk.room === undefined ? {} : { open: risk.room >= OPEN_ROOM }) };
}
