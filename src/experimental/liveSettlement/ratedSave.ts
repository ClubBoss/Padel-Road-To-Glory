import {smoothProof,smoothReceiptMark} from '../economyPilot/comparableEconomy';
import {matchFormat} from '../livePractice/courtLaw';
import {comparablePairOf} from '../longTerm/comparableRating';
/** The rating ledger seen from a whole career save: its evidence and its two court transitions. */
import { foeRating, worldFoeRating, longFoeReference } from './ratingLaws';
import { roadForfeit, roadHolds } from '../longTerm/preCrownRoad';
import { forfeitedCrown, type Crown } from '../careerWorld/crown';
import type { WorldBlock } from '../careerWorld/model';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { CONVERGENCE_SCALE } from '../livePractice/sportingSetup';
import { cancelRankedCup, rankedCupBinding } from '../longTerm/rankedCup';
import { cancelRankedEvent, rankedEventBinding } from '../longTerm/rankedWorld';
import { DELTA_ARENA_EVENTS, DELTA_TOUR_FORMATS, deltaTourUnlocked, endedTourRun, lostSetMeter, tourRunRidesOn, type DeltaState } from '../w19/deltaEngine';
import type { CandidateSave } from './candidateSave';
import { preparedLiveSetup } from './deltaAdapter';
import { checkpointScale } from './finishCareer';
import { restoreCheckpoint } from './isolation';
import { setupDigestOf } from './record';
import { setupForHistoricalDigest } from './setupCompatibility';
import { countedAs, ledgerHoldsRoad } from './ratedRoad';
import { arenaTitleWon, ledgerStep, ratedKindOf, recordForfeit, validRating, withoutStart, type ForfeitedRun, type RatedEvent, type CountedAs, type RatingEvidence, type RatingV1 } from './ratingLedger';

/** The part of the career world that a forfeit can touch. */
const worldOf = (save: CandidateSave) => (save as { inc?: { world?: WorldBlock } }).inc?.world;

/** The Crown after a forfeit of the prepared set. Undefined: the set is not for the Crown. */
function crownAfterForfeit(save: CandidateSave): Crown | undefined {
  const draft = save.delta.draft, world = worldOf(save);
  return draft?.callV1 && !draft.rankedEventV1 && world
    ? forfeitedCrown(world, draft.callV1, save.delta.matchSeq, String(save.delta.athlete.createdAtMs)) : undefined;
}

/** The event and leg of the prepared set, read from the career and never from the screen. */
function ratedEvent(save: CandidateSave): RatedEvent {
  const { delta } = save, draft = delta.draft!;
  const binding = draft.rankedCupEventV1 ? rankedCupBinding(save.rankedCupV1) : draft.rankedEventV1 ? save.rankedWorldV1 && rankedEventBinding(save.rankedWorldV1) : undefined;
  if (binding) return { ordinal: binding.ordinal, leg: binding.leg };
  if (!draft.arenaEvent) return crownAfterForfeit(save) ? { call: draft.callV1!.id } : null;
  const active = tourRunRidesOn(delta, draft) ? delta.tour!.active! : undefined;
  return { arena: draft.arenaEvent, ...(active ? { run: { format: active.format, elite: Boolean(active.elite), wins: delta.localWins, rounds: active.rounds } } : {}) };
}
const digestOfSet = (save: CandidateSave) => {
  const setup = preparedLiveSetup(save.delta, save.rpg);
  return setup ? setupDigestOf(setup, CONVERGENCE_SCALE) : undefined;
};

/** What a Unified Alpha ledger writes about the prepared set besides its pair. */
const counted = (save: CandidateSave): CountedAs => save.ratingV1?.law && save.delta.roadV1?.field ? countedAs(save.delta, save.delta.draft!, save) : {};
export function ratingEvidence(save: CandidateSave): RatingEvidence {
  const { delta } = save, draft = delta.draft;
  return {
    career: save.identity,
    matchSeq: delta.matchSeq,
    earnedSets: save.rpg?.earnedSets ?? [],
    wins: delta.archive?.economyPilotHistory?.wins,
    ...(delta.archive?.comparableEconomyV1?{smoothRewardProofs:delta.archive.comparableEconomyV1.receipts.map(smoothProof)}:{}),
    prepared: draft ? { reservation: save.reservation, kind: ratedKindOf(draft), rival: draft.rivalName, event: ratedEvent(save), ...counted(save),
      setupIs: digest => {
        const setup = preparedLiveSetup(delta, save.rpg);
        return Boolean(setup && setupForHistoricalDigest(setup, CONVERGENCE_SCALE, digest));
      } } : undefined,
    closed: { cup: save.rankedCupV1?.cancelled ?? [], league: save.rankedWorldV1?.cancelled ?? [] },
    crownLost: Object.fromEntries(Object.entries(worldOf(save)?.crown?.met ?? {}).map(([id, row]) => [id, Number(row?.[1]) || 0])),
    arenas: DELTA_ARENA_EVENTS,
    formats: DELTA_TOUR_FORMATS,
    checkpoint: Boolean(save.interrupted),
  };
}
/** Road to the Crown TEST: every round the road calls won is a won set of the ledger. A career without a road has nothing to check. */
export const savedRoadHolds = (save: CandidateSave): boolean => save.delta.roadV1 === undefined || Boolean(save.ratingV1) && roadHolds(save.delta, save.ratingV1!.log);
/** A career without a ledger has nothing to check. */
const comparableEligibilityHolds=(save:CandidateSave):boolean=>{
 const draft=save.delta.draft;
 if(save.ratingV1?.law!=='world-comparable-elo')return !draft||!Object.hasOwn(draft,'comparableRankedV1');
 if(!draft)return true;
 const p=comparablePairOf(save.identity,draft);
 return (draft.comparableRankedV1===1)===Boolean(p&&Math.abs(p.reference-save.ratingV1.rating)<=100);
};
/** The receipt is minted from the verified Live score and bears that actual match ID.
 * Historical reward evidence must agree with the independent authenticated rating ledger. */
function smoothReceiptsHold(save:CandidateSave):boolean{
 const p=save.delta.archive, smooth=p?.comparableEconomyV1;
 if(!smooth)return true;
 const ledger=save.ratingV1;
 if(ledger?.law!=='world-comparable-elo'||!save.rpg||smooth.receipts.length!==save.delta.matchSeq)return false;
 let prior=0,seen=0;
 for(const e of ledger.log){
   if(e.t==='match'){
     const r=smooth.receipts[e.seq-1];
     if(!r||r.matchId!==e.matchId||r.matchId!==save.rpg.earnedSets[e.seq-1]||smoothProof(r)!==e.rewardProof)return false;
     const ordinary=e.kind==='club'||e.kind==='world';
     const ranked=e.foe!==undefined&&e.foe>=0&&Math.abs(e.foe-prior)<=100;
     const expected=smoothReceiptMark(ordinary,ranked,e.won,r.gamesFor,r.format,p.eligibility?.[e.seq-1]==='1');
     if(r.mark!==expected)return false;
     seen++;
   }
   prior=e.rating;
 }
 if(seen!==smooth.receipts.length)return false;
 const current=save.result;
 if(current?.source==='live'&&save.delta.matchSeq>0){
   const r=smooth.receipts.at(-1)!;
   const expectedFormat=ledger.log.find(e=>e.t==='match'&&e.seq===save.delta.matchSeq)?.kind==='tour'?'set':matchFormat(current.record.setup);
   if(r.matchId!==current.record.matchId||r.gamesFor!==current.record.outcome.finalScore.gamesPlayer||r.format!==expectedFormat)return false;
 }
 return true;
}
export const ratingHolds = (save: CandidateSave): boolean => smoothReceiptsHold(save)&&comparableEligibilityHolds(save)&&(save.ratingV1 === undefined ||
  validRating(save.ratingV1, ratingEvidence(save)) && (save.ratingV1.law === undefined || ledgerHoldsRoad(save.delta, save.ratingV1, save)));

/** The prepared set that has started in a rated career. It can be finished or forfeited, not cancelled. */
export const ratedSetStarted = (save: CandidateSave): boolean => save.ratingV1?.open !== undefined;

/** The set is marked as started before its first playable moment. Only a set that the court can play is rated. */
export function startRatedSet(save: CandidateSave, reservation: number): CandidateSave | null {
  const ledger = save.ratingV1, draft = save.delta.draft;
  if (!ledger || ledger.open || !draft || save.reservation !== reservation || save.interrupted) return null;
  const setup = digestOfSet(save);
  return setup ? { ...save, ratingV1: { ...ledger, open: { reservation, seq: save.delta.matchSeq + 1, kind: ratedKindOf(draft), rival: draft.rivalName,
    setup, event: ratedEvent(save), ...counted(save) } } } : null;
}

/** What the prepared set would change in a ledger whose law looks at the pair. Undefined for the accepted +6/−2. */
export function ratingStakesOf(save: CandidateSave): { win: number; loss: number; reference?: number } | undefined {
  const ledger = save.ratingV1, { foe } = save.delta.draft ? counted(save) : { foe: undefined };
  return ledger?.law && ledger.law !== 'fixed' && foe !== undefined ? { win: ledgerStep(ledger, 'won', foe,save.delta.draft?.worldLadderV1===1).change, loss: ledgerStep(ledger, 'lost', foe,save.delta.draft?.worldLadderV1===1).change, ...(ledger.law==='world-comparable-elo'?(foe>=0?{reference:foe}:{}):ledger.law==='world-long-ladder'?{reference:longFoeReference(foe,ledger.field!,arenaTitleWon(ledger.log),save.delta.draft?.worldLadderV1===1)}:ledger.law==='world-ladder'?{reference:arenaTitleWon(ledger.log)?worldFoeRating(foe):foeRating(foe,ledger.field!)}:{}) } : undefined;
}

export type EndedRun = 'Cup run' | 'League event' | 'Tour run' | 'Open' | 'Championship';
/** The tournament that a forfeit of the prepared set would end, if any. */
export function forfeitEnds(save: CandidateSave): EndedRun | undefined {
  const draft = save.delta.draft;
  return !draft ? undefined : draft.roadGameV1 ? draft.roadGameV1.kind === 'title' ? 'Championship' : 'Open' : draft.rankedCupEventV1 ? 'Cup run' : draft.rankedEventV1 ? 'League event'
    : tourRunRidesOn(save.delta, draft) ? 'Tour run' : undefined;
}

/**
 * What a forfeit of the prepared set would do to the title meter. Undefined: it stays as it is, or it is the road to the
 * Crown, where the rating opens the Championship and the old meter opens nothing.
 */
export function forfeitMeter(save: CandidateSave): { from: number; to: number } | undefined {
  const draft = save.delta.draft, from = save.delta.clubRatingV1?.points, to = draft ? lostSetMeter(save.delta, draft)?.points : undefined;
  return save.delta.roadV1 && save.delta.cleared < FRONTIERS.length || from === undefined || to === undefined || from === to ? undefined : { from, to };
}

export type CrownMove = Readonly<{ to: 'taken' | 'kept' | 'moved'; pair: string }>;
/** What a forfeit of the prepared set would do to the Crown, as the player is told it. Undefined: nothing. */
export function forfeitCrown(save: CandidateSave): CrownMove | undefined {
  const pair = save.delta.draft?.callV1, after = crownAfterForfeit(save), holder = after?.holder;
  if (!pair || !holder) return undefined;
  return holder.id !== pair.id ? { to: 'moved', pair: holder.name }
    : { to: worldOf(save)!.crown?.holder?.id === pair.id ? 'kept' : 'taken', pair: pair.name };
}

/**
 * The deliberate way out of a started set: one rating loss and no set. No score, XP, money, case or receipt is made.
 * The request names the reservation and the setup digest of the set it means, and the start mark must still agree with
 * the career: its identity, reservation, frozen setup, event and leg. Everything else costs what a lost set costs: the
 * title meter, the Crown when the set was for it, and under the win-only law an open tour run with its qualifying count.
 * A cup or league run ends here, as
 * when it is abandoned: the sets already played stay with it. A finished record waiting to be settled is a real result.
 */
export function forfeitRatedSet(save: CandidateSave, reservation: number, setup: string): CandidateSave | null {
  const draft = save.delta.draft, open = save.ratingV1?.open;
  if (!draft || !open || save.reservation !== reservation || open.reservation !== reservation || open.setup !== setup ||
      save.interrupted?.finished || !ratingHolds(save)) return null;
  const ratingV1 = recordForfeit(save.ratingV1!, reservation);
  if (!ratingV1) return null;
  const cup = draft.rankedCupEventV1 ? cancelRankedCup(save.rankedCupV1) : undefined;
  const league = draft.rankedEventV1 ? cancelRankedEvent(save.rankedWorldV1) : undefined;
  if (draft.rankedCupEventV1 && !cup || draft.rankedEventV1 && !league) return null;
  const meter = lostSetMeter(save.delta, draft);
  const tour = forfeitEnds(save) === 'Tour run' ? { tour: endedTourRun(save.delta.tour!), localWins: 0 } : {};
  const crown = crownAfterForfeit(save), inc = (save as { inc?: { world?: WorldBlock } }).inc;
  // A forfeited bracket set ends its event.
  const road = draft.roadGameV1 ? save.delta.roadV1 && roadForfeit(save.delta.roadV1, draft.roadGameV1, save.delta.matchSeq + 1) : undefined;
  if (draft.roadGameV1 && !road) return null;
  return { ...save, ratingV1, ...(cup ? { rankedCupV1: cup } : {}), ...(league ? { rankedWorldV1: league } : {}),
    ...(crown ? { inc: { ...inc!, world: { ...inc!.world!, crown } } } : {}),
    delta: { ...save.delta, ...(meter ? { clubRatingV1: meter } : {}), ...tour, ...(road ? { roadV1: road } : {}), draft: null }, reservation: null, interrupted: null };
}

const same = (a: unknown, b: unknown) => JSON.stringify(a, sorted) === JSON.stringify(b, sorted);
const sorted = (_: string, x: unknown) => x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => a < b ? -1 : 1)) : x;

/**
 * What the confirmed forfeits since the last settled set may have changed in it. `last` is the state that the replay of that
 * set gives, `now` the stored one. Only two things can differ: the title meter, by one lost set per forfeit, and the
 * qualifying count, which a forfeit removes only together with the exact unfinished tour run that it names. Returns the
 * values the stored state must have, or null when the ledger does not prove them.
 */
export function sinceLastSet(ledger: RatingV1, last: DeltaState, now: DeltaState): Pick<DeltaState, 'localWins' | 'clubRatingV1'> | null {
  let { localWins, clubRatingV1 } = last, ended = false;
  for (const entry of ledger.log) {
    if (entry.t !== 'forfeit' || entry.seq !== last.matchSeq + 1) continue;
    clubRatingV1 = lostSetMeter({ ...last, clubRatingV1 }, { champion: entry.kind === 'title' });
    const run = (entry.event as { run?: ForfeitedRun } | null)?.run;
    if (!run) continue;
    if (entry.kind !== 'tour' || !deltaTourUnlocked(last) || run.wins !== localWins) return null;
    // A run with rounds was open when the last set was settled, and it is that run. A run without one was opened since.
    const open = last.tour?.active;
    if (run.rounds.length && (ended || !open || !same(run, { format: open.format, elite: Boolean(open.elite), wins: run.wins, rounds: open.rounds }))) return null;
    localWins = 0;
    ended = true;
  }
  // The run really is closed: none with a round is open, and no tour was completed in the meantime.
  // The very first run creates the tour block, which then holds no completed tour.
  const none = { styles: 0, mastery: 0 };
  if (ended && (now.tour?.active?.rounds.length || !same(now.tour?.completed, last.tour?.completed ?? none) || !same(now.tour?.eliteCompleted, last.tour?.eliteCompleted))) return null;
  return { localWins, clubRatingV1 };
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
