import type { MatchFormat } from './courtLaw';
import { GAMES, type LiveSet } from './liveSet';

/** In the existing short set, 3–3 is deciding game point; a tie-break is not. */
export const isGoldenPoint = (set: Pick<LiveSet, 'winner' | 'tieBreak' | 'points'>) =>
  !set.winner && !set.tieBreak && set.points.near === 3 && set.points.far === 3;

/** Read-only projection of whether the very next scored point can clinch the short set. */
export function setPointSide(set: Pick<LiveSet, 'winner' | 'tieBreak' | 'games' | 'points'> & Partial<Pick<LiveSet, 'format'>>): 'near' | 'far' | undefined {
  if (set.winner) return undefined;
  if (set.format === 'points3') return set.points.near === 2 && set.points.far < 2 ? 'near' : set.points.far === 2 && set.points.near < 2 ? 'far' : undefined;
  if (set.tieBreak) {
    if (set.points.near >= 6 && set.points.near >= set.points.far + 1) return 'near';
    if (set.points.far >= 6 && set.points.far >= set.points.near + 1) return 'far';
    return undefined;
  }
  const need = GAMES[set.format ?? 'set'];
  if (need) return set.points.near === 3 && set.games.near === need - 1 && !isGoldenPoint(set) ? 'near'
    : set.points.far === 3 && set.games.far === need - 1 && !isGoldenPoint(set) ? 'far' : undefined;
  if (set.points.near === 3 && set.games.near + 1 >= 4 && set.games.near + 1 - set.games.far >= 2) return 'near';
  if (set.points.far === 3 && set.games.far + 1 >= 4 && set.games.far + 1 - set.games.near >= 2) return 'far';
  return undefined;
}

/** Single scoreboard view model used both when a point opens and after it ends. */
export function liveSetStatus(set: LiveSet, fault?: 'fault' | 'double') {
  const next = set.next();
  const label = (n: number) => set.tieBreak ? String(n) : ['0', '15', '30', '40'][n] ?? '';
  const setPoint = setPointSide(set);
  return {
    games: [set.games.near, set.games.far] as [number, number],
    points: [label(set.points.near), label(set.points.far)] as [string, string],
    tieBreak: set.tieBreak, golden: isGoldenPoint(set), server: next.server, attempt: next.attempt,
    ...(set.format === 'set' ? {} : { format: set.format as MatchFormat }),
    ...(setPoint ? { setPoint } : {}),
    ...(set.winner ? { winner: set.winner } : {}), ...(fault ? { fault } : {}),
  };
}
