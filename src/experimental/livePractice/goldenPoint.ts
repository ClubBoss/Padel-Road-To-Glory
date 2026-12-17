import type { LiveSet } from './liveSet';

/** In the existing short set, 3–3 is deciding game point; a tie-break is not. */
export const isGoldenPoint = (set: Pick<LiveSet, 'winner' | 'tieBreak' | 'points'>) =>
  !set.winner && !set.tieBreak && set.points.near === 3 && set.points.far === 3;

/** Single scoreboard view model used both when a point opens and after it ends. */
export function liveSetStatus(set: LiveSet, fault?: 'fault' | 'double') {
  const next = set.next();
  const label = (n: number) => set.tieBreak ? String(n) : ['0', '15', '30', '40'][n] ?? '';
  return {
    games: [set.games.near, set.games.far] as [number, number],
    points: [label(set.points.near), label(set.points.far)] as [string, string],
    tieBreak: set.tieBreak, golden: isGoldenPoint(set), server: next.server, attempt: next.attempt,
    ...(set.winner ? { winner: set.winner } : {}), ...(fault ? { fault } : {}),
  };
}
