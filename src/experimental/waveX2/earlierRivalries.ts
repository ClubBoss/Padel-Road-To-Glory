import { pairsOf } from '../liveSettlement/threePairRoster';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import type { DeltaState } from '../w19/deltaEngine';
import { styleTail, venueName } from './waveX2Model';

/** CareerWorld starts tracking after import; absence never represents a loss or an unplayed pair. */
export function earlierRivalries(state: DeltaState, ru: boolean, currentRival?: string) {
  const record = state.world?.rivals;
  if (!record) return [];
  return FRONTIERS.slice(0, state.cleared).reverse().flatMap(club => {
    const tracked = [...pairsOf(state, club.index), club.champion].flatMap(pair => {
      const row = Object.hasOwn(record, pair.name) ? record[pair.name] : undefined;
      if (pair.name === currentRival || !row || !Number.isSafeInteger(row.played) || !Number.isSafeInteger(row.won) ||
          row.played < 1 || row.won < 0 || row.won > row.played) return [];
      return [{ name: pair.name, style: styleTail(pair.style, ru), venue: venueName(club.name, ru), played: row.played, won: row.won, lost: row.played - row.won }];
    });
    return tracked.sort((a, b) => b.played - a.played).slice(0, 1);
  }).slice(0, 2);
}
