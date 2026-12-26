import { FRONTIERS } from '../w181/idleBattlerEngine';
import { DELTA_ARENA_EVENTS, type DeltaArenaEvent, type DeltaState } from '../w19/deltaEngine';
import { activeArenaTourResume } from '../waveX2/arenaObjectivePresentation';

import { ARENA_NAMES, livingArenaAvailable, titleProgress } from '../waveX2/waveX2Model';

/** The next cup of a career after the last club, and what stands before it. Read from the save; nothing is chosen or started here. */
export type ArenaStep = Readonly<{ event: DeltaArenaEvent; cup: string; /** Club sets still to win before the cup opens. */ winsLeft: number;
  /** The open tour with its cups won. */ tour?: Readonly<{ name: string; won: number; of: number }>; /** What the next set is for, in one line. */ line: string }>;

/** One wording for Home, Match, Result and Career, so the same set never has four names. English only for now. */
export function arenaStep(state: DeltaState): ArenaStep | undefined {
  if (state.cleared < FRONTIERS.length || state.draft) return undefined;
  const active = state.tour?.active, missing = (won: readonly DeltaArenaEvent[] | undefined) => DELTA_ARENA_EVENTS.find(e => !won?.includes(e));
  const event = active ? activeArenaTourResume(state)?.event : missing(state.arenaMedals) ?? missing(state.arenaMastery);
  if (!event) return undefined;
  const { wins, needed } = titleProgress(state), winsLeft = livingArenaAvailable(state) ? 0 : Math.max(1, needed - wins), cup = ARENA_NAMES.en[event];
  const tour = active && { name: active.format === 'styles' ? 'Styles tour' : 'Mastery tour', won: active.rounds.length, of: DELTA_ARENA_EVENTS.length };
  return { event, cup, winsLeft, ...(tour ? { tour } : {}), line: winsLeft ? `${winsToGo(winsLeft)} to the ${cup}` : tour ? `${tour.name} ${tour.won}/${tour.of}` : 'Arena cup' };
}
export const winsToGo = (n: number) => `${n} win${n === 1 ? '' : 's'}`;
