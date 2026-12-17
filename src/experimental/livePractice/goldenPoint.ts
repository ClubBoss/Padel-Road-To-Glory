import type { LiveSet } from './liveSet';

/** In the existing short set, 3–3 is deciding game point; a tie-break is not. */
export const isGoldenPoint = (set: Pick<LiveSet, 'winner' | 'tieBreak' | 'points'>) =>
  !set.winner && !set.tieBreak && set.points.near === 3 && set.points.far === 3;
