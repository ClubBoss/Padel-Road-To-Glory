import { DELTA_ARENA_EVENTS, deltaTourAllowedPlans, deltaTourUnlocked, type DeltaArenaEvent, type DeltaState } from '../w19/deltaEngine';
import { matchIntent } from './waveX2Model';

/** Read the persisted tour and suggest only a still-countable, legally selectable cup. */
export function activeTourBrief(state: DeltaState, selected?: DeltaArenaEvent) {
  const tour = state.tour?.active;
  if (!tour || !state.tour || state.draft || !deltaTourUnlocked(state)) return undefined;
  const completed = [...new Set(tour.rounds.map(round => round.event))]
    .filter(event => DELTA_ARENA_EVENTS.includes(event));
  const ordered = selected ? [selected, ...DELTA_ARENA_EVENTS.filter(event => event !== selected)] : DELTA_ARENA_EVENTS;
  for (const event of ordered) {
    if (completed.includes(event)) continue;
    const next = matchIntent(state, { kind: 'cup', event });
    const plans = deltaTourAllowedPlans(state.tour,event,state.archive?.arenaWinTourTestV1===1);
    if (next?.arenaEvent !== event || !plans.length) continue;
    return { completed, format: tour.format, next: { event, rival: next.rivalName, plans, selected: event === selected } };
  }
  return { completed, format: tour.format, next: undefined };
}
