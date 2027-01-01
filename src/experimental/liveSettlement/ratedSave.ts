/** The rating ledger seen from a whole career save: its evidence and its two court transitions. */
import { cancelRankedCup } from '../longTerm/rankedCup';
import { cancelRankedEvent } from '../longTerm/rankedWorld';
import { endedTourRun, tourRunRidesOn } from '../w19/deltaEngine';
import type { CandidateSave } from './candidateSave';
import { preparedLiveSetup } from './deltaAdapter';
import { checkpointScale } from './finishCareer';
import { restoreCheckpoint } from './isolation';
import { ratedKindOf, recordForfeit, validRating, withoutStart, type RatingEvidence } from './ratingLedger';

export function ratingEvidence(save: CandidateSave): RatingEvidence {
  const { delta } = save, draft = delta.draft;
  return {
    matchSeq: delta.matchSeq,
    earnedSets: save.rpg?.earnedSets ?? [],
    wins: delta.archive?.economyPilotHistory?.wins,
    prepared: draft ? { reservation: save.reservation, kind: ratedKindOf(draft), rival: draft.rivalName } : undefined,
    checkpoint: Boolean(save.interrupted),
  };
}
/** A career without a ledger has nothing to check. */
export const ratingHolds = (save: CandidateSave): boolean => save.ratingV1 === undefined || validRating(save.ratingV1, ratingEvidence(save));

/** The prepared set that has started in a rated career. It can be finished or forfeited, not cancelled. */
export const ratedSetStarted = (save: CandidateSave): boolean => save.ratingV1?.open !== undefined;

/** The set is marked as started before its first playable moment. Only a set that the court can play is rated. */
export function startRatedSet(save: CandidateSave, reservation: number): CandidateSave | null {
  const ledger = save.ratingV1, draft = save.delta.draft;
  if (!ledger || ledger.open || !draft || save.reservation !== reservation || save.interrupted ||
      !preparedLiveSetup(save.delta, save.rpg)) return null;
  return { ...save, ratingV1: { ...ledger, open: { reservation, seq: save.delta.matchSeq + 1, kind: ratedKindOf(draft), rival: draft.rivalName } } };
}

export type EndedRun = 'Cup run' | 'League event' | 'Tour run';
/** The tournament that a forfeit of the prepared set would end, if any. */
export function forfeitEnds(save: CandidateSave): EndedRun | undefined {
  const draft = save.delta.draft;
  return !draft ? undefined : draft.rankedCupEventV1 ? 'Cup run' : draft.rankedEventV1 ? 'League event'
    : tourRunRidesOn(save.delta, draft) ? 'Tour run' : undefined;
}

/**
 * The deliberate way out of a started set: one rating loss and no set. No score, XP, money, case or receipt is made.
 * A cup or league run ends here, as when it is abandoned: the sets already played stay with it. A finished record waiting
 * to be settled is a real result and cannot be forfeited. A forfeited cup set of a win-only tour ends the run and its
 * qualifying count, exactly as a lost one does.
 */
export function forfeitRatedSet(save: CandidateSave, reservation: number): CandidateSave | null {
  const draft = save.delta.draft;
  if (!save.ratingV1 || !draft || save.reservation !== reservation || save.interrupted?.finished) return null;
  const ratingV1 = recordForfeit(save.ratingV1, reservation);
  if (!ratingV1) return null;
  const cup = draft.rankedCupEventV1 ? cancelRankedCup(save.rankedCupV1) : undefined;
  const league = draft.rankedEventV1 ? cancelRankedEvent(save.rankedWorldV1) : undefined;
  if (draft.rankedCupEventV1 && !cup || draft.rankedEventV1 && !league) return null;
  const tour = forfeitEnds(save) === 'Tour run' ? { tour: endedTourRun(save.delta.tour!), localWins: 0 } : {};
  return { ...save, ratingV1, ...(cup ? { rankedCupV1: cup } : {}), ...(league ? { rankedWorldV1: league } : {}),
    delta: { ...save.delta, ...tour, draft: null }, reservation: null, interrupted: null };
}

/** A started set whose saved points this version of the game cannot play again. That is our fault, never the player's loss. */
function savedPointsLost(save: CandidateSave): boolean {
  const checkpoint = save.interrupted?.checkpoint, setup = checkpoint && preparedLiveSetup(save.delta, save.rpg);
  if (!checkpoint || !setup || save.interrupted?.finished) return false;
  const scale = checkpointScale(setup, checkpoint);
  return !scale || !restoreCheckpoint(checkpoint, setup, scale);
}

/** What free cancellation may start from: the save itself before the start, and after it only when the set cannot be resumed. */
export function cancellable(save: CandidateSave): CandidateSave | null {
  if (!save.ratingV1?.open) return save;
  return savedPointsLost(save) ? { ...save, ratingV1: withoutStart(save.ratingV1) } : null;
}
