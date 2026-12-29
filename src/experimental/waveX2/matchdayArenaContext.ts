import { winsToGo, type ArenaStep } from '../careerWorld/arenaStep';

/** Presentation only: a called pair is its own selected/frozen sporting intent.
 * Even if an ordinary win also qualifies toward a cup, the cup is not the
 * primary stake of this set. An active tour is a separate, concurrent route. */
export function matchdayArenaContext(input: {
  step?: ArenaStep; called: boolean; tourActive: boolean; cupSelected: boolean;
}): string | undefined {
  if (input.called) return input.tourActive ? 'Arena tour also active' : undefined;
  const { step, cupSelected } = input;
  if (!step || (!cupSelected && !step.winsLeft)) return undefined;
  if (cupSelected) return step.tour && `${step.tour.name} ${step.tour.won}/${step.tour.of}`;
  return `${winsToGo(step.winsLeft)} to the cup`;
}
