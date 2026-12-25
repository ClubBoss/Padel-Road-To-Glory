import type { RehearsalAimRisk } from '../livePractice/simulation';
import { aimSpread, RISKY } from './aimForecast';

/**
 * What the Career World court says after an input that did not work. Each line names the next thing to do with a finger,
 * not what failed. It is about the controls only: where to play and what to expect from the rivals stays the player's job.
 * English only for now; other languages keep the older lines.
 */
export const COURT_CUES: Partial<Record<string, string>> = {
  swingOutOfReach: 'Move closer to the ball',
  swingNotPlayable: 'Wait for the ball',
  downgrade: 'Move closer for a power shot',
};
export const aimAgain = (aimOnLeft: boolean) => `Hold ${aimOnLeft ? 'left' : 'right'} to aim again`;

/** Said at the moment of the hit, and only when the shot really risked going out: a corner that is safe enough is a good aim. */
export const aimAdvice = (risk: RehearsalAimRisk | undefined): string | undefined =>
  !risk || aimSpread(risk).chance >= RISKY ? undefined : risk.overlapsSideWall ? 'Aim further from the side' : risk.overlapsRearWall ? 'Aim shorter' : undefined;

/** A career starts with matches counted 1, 2, 3. The short matches in games that follow (one game, or two in the first title)
 * say how a game is counted, before the first serve only. */
export const gameCount = (set: { format?: string; games: readonly number[]; points: readonly (string | number)[] } | undefined): string | undefined =>
  (set?.format === 'games1' || set?.format === 'games2') && set.games.every(g => g === 0) && set.points.every(p => Number(p) === 0) ? '15 · 30 · 40 · game' : undefined;
export const DECIDING = 'Next point wins the game', DECIDING_SHORT = 'Last';
