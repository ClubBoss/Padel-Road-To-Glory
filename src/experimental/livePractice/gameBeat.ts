import type { CriticalBeat } from './criticalPointStakes';
import type { Team } from './ball';
import type { liveSetStatus } from './goldenPoint';
import type { CourtCadenceKind } from '../../adapters/audio/courtSound';

type SetStatus = ReturnType<typeof liveSetStatus>;
export type CourtPointTone = 'point_win' | 'point_loss';

/** Classify only the scored non-final change already applied by the LiveSet. */
export function earnedGameBeat(previous: Pick<SetStatus, 'games'> | undefined, next: SetStatus, pointWinner: Team) {
  if (!previous || next.winner || next.fault === 'fault') return;
  const won = pointWinner === 'near' ? 0 : 1;
  const other = 1 - won;
  if (next.games[won] === previous.games[won] + 1 && next.games[other] === previous.games[other]) return pointWinner;
}

/** The settled scoreboard chooses one audio cue, not overlapping point/game/set tones. */
export function settledCourtScoreCues(settled: Pick<SetStatus, 'fault' | 'winner'>,
  gameWinner: Team | undefined, pointTone: CourtPointTone | undefined, pressure?: CriticalBeat): [] | [CourtCadenceKind | CourtPointTone] {
  const cadence = settled.fault === 'fault' ? 'fault'
    : settled.winner ? settled.winner === 'near' ? 'set_win' : 'set_loss'
    : pressure && pointTone === (pressure.winner === 'near' ? 'point_win' : 'point_loss')
      ? pressure.winner === 'near' ? 'pressure_win' : 'pressure_loss'
    : gameWinner ? gameWinner === 'near' ? 'game_win' : 'game_loss'
    : undefined;
  const cue = cadence ?? pointTone;
  return cue ? [cue] : [];
}
