import { Mulberry32Rng } from '../../adapters/rng/prng';
import { debitCash } from '../../core/economy/ledger';
import { applyEarnedPrize } from '../v8b/earnedLoot';
import { DELTA_EDITIONS, DELTA_TIER_ENTRY_CENTS, equipDeltaEdition, grantDeltaEdition, type DeltaEdition, type DeltaState } from '../w19/deltaEngine';
import { CLUB_FRAME_IDS, isClubFrame, type ClubFrameId } from './equipment';

export type Reveal = 'direct' | 'bag';
export type EarnedFrameId = ClubFrameId | DeltaEdition;
const events = ['first-win', 'title-1', 'title-2', 'title-3', 'title-4'] as const;
export type FrameEvent = typeof events[number];
export interface FramePrize {
  event: FrameEvent;
  seq: number;
  item: EarnedFrameId;
  duplicate: boolean;
  exchangedCents: number;
  opened: boolean;
}
interface EarnedFrames { version: 1; reveal: Reveal; prizes: FramePrize[] }
type FrameCareer = DeltaState & { v9aGear?: EarnedFrames };

const CLUB_FRAME_VALUE = 1000;
export const earnedFrames = (state: DeltaState) => (state as FrameCareer).v9aGear;
const withAwards = (state: DeltaState, v9aGear: EarnedFrames): FrameCareer => ({...state, v9aGear});
export const enableEarnedFrames = (state: DeltaState, reveal: Reveal): DeltaState =>
  withAwards(state, {version:1, reveal, prizes:[]});

export const framePool = (event: FrameEvent): readonly EarnedFrameId[] =>
  event === 'first-win' || event === 'title-1' ? CLUB_FRAME_IDS : DELTA_EDITIONS;
export const frameValue = (event: FrameEvent) => framePool(event) === CLUB_FRAME_IDS ? CLUB_FRAME_VALUE : DELTA_TIER_ENTRY_CENTS;
export const frameForEvent = (seed: number, event: FrameEvent) => {
  const pool = framePool(event);
  return pool[new Mulberry32Rng(seed + ':v9a-frame:' + event).nextInt(0, pool.length)]!;
};
export const nextFrameEvent = (state: DeltaState) => !state.wins ? events[0] : events[state.cleared+1];

export function hasEarnedFrame(state: DeltaState, item: EarnedFrameId) {
  return isClubFrame(item)
    ? earnedFrames(state)?.prizes.some(prize => prize.item === item) === true
    : state.workshop?.[item] !== undefined;
}

export function equipClubFrame(state: DeltaState, item: ClubFrameId): DeltaState {
  if (state.draft || state.clubFrame === item || !hasEarnedFrame(state,item)) return state;
  const original = equipDeltaEdition(state,'original');
  return {...original, clubFrame:item};
}

/** Commit ownership and cash conversion in the existing guarded match transaction. */
export function settleCareerAwards(before: DeltaState, after: DeltaState): DeltaState {
  const awards = earnedFrames(before);
  if (!awards) return applyEarnedPrize(before,after);
  if (after.matchSeq !== before.matchSeq + 1 || after.draft || !after.last ||
      after.last.match.winner !== 'player_pair' || after.last.match.seed !== before.athlete.createdAtMs + ':delta:' + after.matchSeq) return after;
  const event = before.wins === 0 && after.wins === 1 ? events[0]
    : after.last.advanced && after.cleared === before.cleared + 1 ? events[after.cleared] : undefined;
  if (!event || awards.prizes.some(prize => prize.event === event)) return after;
  const item = frameForEvent(before.athlete.createdAtMs,event);
  const duplicate = hasEarnedFrame(before,item);
  const exchangedCents = duplicate ? 0 : Math.min(frameValue(event),after.last.cashCents);
  let next = after.cleared < 2 ? applyEarnedPrize(before, after) : after;
  if (exchangedCents) {
    const seq = next.txSeq + 1;
    const debit = debitCash(next.athlete.economy, exchangedCents, 'delta:' + seq + ':earned-frame');
    if (!debit.applied) throw new Error('Earned-frame settlement expected the credited purse.');
    next = {...next, txSeq:seq, athlete:{...next.athlete, economy:debit.ledger}};
  }
  if (!duplicate && !isClubFrame(item)) next = grantDeltaEdition(next,item);
  return withAwards(next, {...awards, prizes:[...awards.prizes,{
    event, seq:after.matchSeq, item, duplicate, exchangedCents, opened:awards.reveal === 'direct',
  }]});
}

export function revealFrame(state: DeltaState, event: FrameEvent): DeltaState {
  const awards = earnedFrames(state);
  if (!awards?.prizes.some(prize => prize.event === event && !prize.opened)) return state;
  return withAwards(state,{...awards,prizes:awards.prizes.map(prize => prize.event === event ? {...prize, opened:true} : prize)});
}

export function validEarnedFrames(state: DeltaState, reveal: Reveal | undefined): boolean {
  const awards = earnedFrames(state);
  if (!reveal) return awards === undefined && state.clubFrame === undefined;
  if (!awards || awards.version !== 1 || awards.reveal !== reveal || !Array.isArray(awards.prizes)) return false;
  const expected = state.wins ? events.slice(0,state.cleared+1) : [];
  if (awards.prizes.length !== expected.length) return false;
  const seen = new Set<EarnedFrameId>();
  for (const [i, prize] of awards.prizes.entries()) {
    if (!prize || prize.event !== expected[i] || prize.item !== frameForEvent(state.athlete.createdAtMs,prize.event) ||
        !Number.isSafeInteger(prize.seq) || prize.seq <= (awards.prizes[i-1]?.seq ?? 0) || prize.seq > state.matchSeq ||
        typeof prize.opened !== 'boolean' || (reveal === 'direct' && !prize.opened) ||
        typeof prize.duplicate !== 'boolean' || !Number.isSafeInteger(prize.exchangedCents) ||
        prize.exchangedCents < 0 || prize.exchangedCents > frameValue(prize.event) ||
        (prize.duplicate && prize.exchangedCents !== 0) ||
        (isClubFrame(prize.item) ? prize.duplicate !== seen.has(prize.item) : !hasEarnedFrame(state,prize.item))) return false;
    seen.add(prize.item);
  }
  return state.clubFrame === undefined || (isClubFrame(state.clubFrame) && seen.has(state.clubFrame) &&
    (!state.workshop || state.workshop.active === 'original'));
}
