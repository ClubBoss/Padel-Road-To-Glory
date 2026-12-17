import type { Team } from './ball';
import type { liveSetStatus } from './goldenPoint';

type SetStatus = ReturnType<typeof liveSetStatus>;

/** Classify only the scored non-final change already applied by the LiveSet. */
export function earnedGameBeat(previous: Pick<SetStatus, 'games'> | undefined, next: SetStatus, pointWinner: Team) {
  if (!previous || next.winner || next.fault === 'fault') return;
  const won = pointWinner === 'near' ? 0 : 1;
  const other = 1 - won;
  if (next.games[won] === previous.games[won] + 1 && next.games[other] === previous.games[other]) return pointWinner;
}
