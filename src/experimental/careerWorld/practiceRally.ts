import type { RpgState } from '../../lib/legacies/progression';
import type { MatchPlan } from '../../core/match/rallyTrace';
import type { CourtSide } from '../../core/types';
import type { LoadedSetup } from '../livePractice/careerSetup';
import { sportingWarmup } from '../livePractice/sportingWarmup';
import { deltaFrontier, type DeltaState } from '../w19/deltaEngine';

/**
 * A free rally before a match: about half a minute on court with the player's own kit, one rally after another, no score, no reward and
 * no loss. It reads the career and gives nothing back: no set is reserved, recorded or settled. The rivals are an ordinary pair of the
 * player's club and serve softly to the player, also when the next match is a title or a cup.
 */
/** A new rally starts only within this time, and the last one is always played to its end: together about half a minute. */
export const PRACTICE_SERVES_FOR = 20;

/** The career as it would stand on a quiet day: what a match, a tour, a drill or a trial partner has under way does not belong here. */
export function practiceRally(state: DeltaState, rpg: RpgState, plan: MatchPlan, side: CourtSide | undefined, controls: 5 | 6 | undefined): LoadedSetup | undefined {
  const { draft: _draft, training: _training, tour: _tour, trialPartner: _trial, ...rest } = state;
  const quiet = { ...rest, tour: null, ...(state.development ? { development: { ...state.development, home: undefined, coach: undefined } } : {}) } as unknown as DeltaState;
  for (const pair of deltaFrontier(quiet).ordinaryRivals) {
    // `live: true`: this set is never prepared, so the rule about Quick after the Crown does not matter.
    const loaded = sportingWarmup(quiet, rpg, { rivalName: pair.name, ordinaryName: pair.name, champion: false, live: true }, plan, side, 'a633-v2', 3, true, controls);
    if (loaded) return { ...loaded, freeRally: true, sportingWarmupRole: 'return', sportingWarmupServeContext: { server: 'mia', attempt: 2 } };
  }
  return undefined;
}

/** Counts the time on court; a pause does not count. */
export class PracticeClock {
  private played = 0;
  tick(seconds: number): void { this.played += Math.max(0, seconds); }
  get over(): boolean { return this.played >= PRACTICE_SERVES_FOR; }
  reset(): void { this.played = 0; }
}

/** What to try, one thing at a time, every time anew. After the third the court is left alone. */
export type PracticeStep = 'run' | 'aim' | 'lob';
export const PRACTICE_STEPS: readonly PracticeStep[] = ['run', 'aim', 'lob'];
export const nextStep = (made: ReadonlySet<PracticeStep>): PracticeStep | undefined => PRACTICE_STEPS.find(step => !made.has(step));
