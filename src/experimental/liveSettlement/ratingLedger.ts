/**
 * One earned player rating, TEST law 1 (docs/unified-rating-test.md).
 *
 * The ledger is part of the career save, so a rating change and the match it belongs to are written in one IndexedDB
 * transaction. Integers and strings only: every engine derives the same ledger from the same bytes.
 * The rating is moved by two things and nothing else: a verified court set of the career, and a confirmed forfeit of a set
 * that had started. Gear, XP, NPC strength and league points never touch it.
 */
import { RATING_LAWS, ratingStep, isWorldRatingLaw, worldGates, type WorldRatingTier, type RatingLawId } from './ratingLaws';
import { isRoadField, type RoadFieldId } from '../longTerm/roadFields';

export const RATING_LAW = { win: 6, loss: 2, floor: 0 } as const;

/** What was played. Every kind counts the same in this TEST. A set that is not a career draft has no kind and is never rated. */
export type RatedKind = 'club' | 'title' | 'tour' | 'cup' | 'league' | 'world';
const KINDS: readonly string[] = ['club', 'title', 'tour', 'cup', 'league', 'world'];
/** The Arena tour run that a forfeit ends, as it stood then, and the qualifying count that goes with it. */
export type ForfeitedRun = Readonly<{
  format: 'styles' | 'mastery'; elite: boolean; wins: number;
  rounds: readonly Readonly<{ event: string; tactic: string; seq: number }>[];
}>;
/**
 * Which event and leg the set is: a cup or league leg, an Arena event (with the open run that still needs it), a set for
 * the Crown against the pair with this id, or none of these.
 */
export type RatedEvent = null | Readonly<{ ordinal: number; leg: number }> | Readonly<{ arena: string; run?: ForfeitedRun }> | Readonly<{ call: string }>;
/** The one prepared set that a start mark, and later a forfeit, is bound to. `setup` is the digest of its frozen court setup. */
export type RatedStart = Readonly<{ reservation: number; seq: number; kind: RatedKind; rival: string; setup: string; event: RatedEvent } & CountedAs>;
/** The round of a road bracket that a set was. */
export type RatedRound = Readonly<{ kind: 'open' | 'title'; edition: number; round: number }>;
/**
 * Only in a Unified Alpha ledger: the strength the pair counted with, and the bracket round or null for an ordinary set.
 * Both are worked out again from the career for every entry (ratedRoad.ts).
 */
export type CountedAs = Readonly<{ foe?: number; road?: RatedRound | null; opponentId?:string }>;
export type RatingEntry = Readonly<{ seq: number; kind: RatedKind; rival: string; change: number; rating: number } & CountedAs> & (
  Readonly<{ t: 'match'; matchId: string; won: boolean; rewardProof?:string }> |
  Readonly<{ t: 'forfeit'; reservation: number; setup: string; event: RatedEvent }>);
/** The profile that a ledger belongs to. The first draft of this TEST wrote `v: 1` without it; those saves are not read. */
export const RATING_PROFILE = 'unified-rating-test';
/** The Unified Alpha TEST keeps a ledger of its own shape: it names its law and the strength of every pair. */
export const ALPHA_RATING_PROFILE = 'unified-alpha-test';
export type RatingV1 = Readonly<{
  v: 2 | 4;
  profile: typeof RATING_PROFILE | typeof ALPHA_RATING_PROFILE;
  /** Only in the Unified Alpha TEST (`v` 4): the law, and how strong the clubs are (the same as on the road). */
  law?: RatingLawId;
  field?: RoadFieldId;
  /** The identity of the career that earned it. */
  career: string;
  rating: number;
  /** The persisted rated-start mark: this set has started, so it can now only be finished or forfeited. */
  open?: RatedStart;
  log: readonly RatingEntry[];
}>;

export const freshRating = (career: string): RatingV1 => ({ v: 2, profile: RATING_PROFILE, career, rating: 0, log: [] });
export const freshAlphaRating = (career: string, law: RatingLawId, field: RoadFieldId): RatingV1 => ({ v: 4, profile: ALPHA_RATING_PROFILE, law, field, career, rating: 0, log: [] });

/** The pair's strength on its card. */
export const foeStrength = (axes: Readonly<{ power: number; agility: number; control: number }>): number => Math.round(axes.power + axes.agility + axes.control);

export const ratedKindOf = (draft: { champion?: boolean; arenaEvent?: unknown; rankedCupEventV1?: unknown; rankedEventV1?: unknown; worldLadderV1?:unknown }): RatedKind =>
  draft.worldLadderV1===1?'world':draft.rankedCupEventV1 ? 'cup' : draft.rankedEventV1 ? 'league' : draft.arenaEvent ? 'tour' : draft.champion ? 'title' : 'club';

/** The rating after one more result, and the change that is shown with it. The floor can make a loss smaller than the law. */
export function ratingAfter(rating: number, won: boolean): { rating: number; change: number } {
  const next = won ? rating + RATING_LAW.win : Math.max(RATING_LAW.floor, rating - RATING_LAW.loss);
  return { rating: next, change: next - rating };
}

/** Fourth actual Championship-final win is the Arena transition; no independent progress currency. */
export const arenaTitleWon = (log: readonly RatingEntry[]): boolean => log.filter(e => e.t === 'match' && e.kind === 'title' && e.won).length >= 4;
export const earnedRatingPeak=(log:readonly RatingEntry[])=>log.reduce((peak,e)=>Math.max(peak,e.rating),0);
export function worldRatingPeak(log: readonly RatingEntry[]): number {
  let titles = 0, peak = 0;
  for (const e of log) {
    if (e.t === 'match' && e.kind === 'title' && e.won) titles++;
    if (titles >= 4) peak = Math.max(peak, e.rating);
  }
  return peak;
}
export function worldRatingGate(ledger: RatingV1 | undefined, tier: WorldRatingTier) {
  if (!isWorldRatingLaw(ledger?.law)||!ledger) return;
  const have = worldRatingPeak(ledger.log), need = worldGates(ledger.law)[tier];
  return { have, need, current: ledger.rating, earned: have >= need };
}
/** One more result under the ledger's own law. */
export const ledgerStep = (ledger: RatingV1, result: 'won' | 'lost' | 'forfeit', foe?: number,worldOrdinary=false): { rating: number; change: number } =>
  ledger.law === undefined ? ratingAfter(ledger.rating, result === 'won') : ratingStep(ledger.law, ledger.rating, result, foe!, ledger.field!, isWorldRatingLaw(ledger.law) && arenaTitleWon(ledger.log),worldOrdinary,ledger.law==='world-comparable-elo'?earnedRatingPeak(ledger.log):ledger.rating);

export const withoutStart = ({ open: _, ...ledger }: RatingV1): RatingV1 => ledger;

export function recordRatedMatch(ledger: RatingV1, set: { seq: number; matchId: string; kind: RatedKind; rival: string; won: boolean; rewardProof?:string } & CountedAs): RatingV1 {
  const next = ledgerStep(ledger, set.won ? 'won' : 'lost', set.foe,set.kind==='world');
  return { ...withoutStart(ledger), rating: next.rating, log: [...ledger.log, { t: 'match', ...set, ...next }] };
}

/** Only an open set can be forfeited, and the forfeit closes it: a second confirmation finds nothing to forfeit. */
export function recordForfeit(ledger: RatingV1, reservation: number): RatingV1 | null {
  const open = ledger.open;
  if (!open || open.reservation !== reservation) return null;
  const next = ledgerStep(ledger, 'forfeit', open.foe,open.kind==='world');
  return { ...withoutStart(ledger), rating: next.rating, log: [...ledger.log, { t: 'forfeit', ...open, ...next }] };
}

const int = (x: unknown, min = 0): x is number => typeof x === 'number' && Number.isSafeInteger(x) && x >= min;
const text = (x: unknown): x is string => typeof x === 'string' && x.length > 0 && x.length <= 120;
const shape = (x: unknown, keys: readonly string[]): x is Record<string, unknown> =>
  !!x && typeof x === 'object' && !Array.isArray(x) && Object.keys(x).length === keys.length && keys.every(k => Object.hasOwn(x, k));

/** What the rest of the save says happened. The ledger has to agree with it exactly. */
export type RatingEvidence = Readonly<{
  /** The identity of the career being read. */
  career: string;
  matchSeq: number;
  /** One id per settled set. A set settled without the court is `quick:N` and is not rated. */
  earnedSets: readonly string[];
  /** One '1' or '0' per settled set, when the career keeps that history. */
  wins?: string;
  /** New comparable economy only: exact signed reward witness digest per settled match. */
  smoothRewardProofs?: readonly string[];
  /** The prepared set, if there is one. */
  prepared?: Readonly<{ reservation: number | null; kind: RatedKind; rival: string; event: RatedEvent; /** Whether its frozen court setup has this digest. */ setupIs(digest: string): boolean } & CountedAs>;
  /** Cup and league events that were closed before their last leg. */
  closed: Readonly<Record<'cup' | 'league', readonly Readonly<{ ordinal: number; startedSeq: number; legs: readonly unknown[] }>[]>>;
  /** Sets lost by the Crown's own record, per pair id. A forfeited Crown set is one of them. */
  crownLost: Readonly<Record<string, number>>;
  /** The Arena events and tour formats that exist. */
  arenas: readonly string[];
  formats: readonly string[];
  /** A checkpoint exists only for a set that has started. */
  checkpoint: boolean;
}>;

const digest = (x: unknown): x is string => typeof x === 'string' && /^[0-9a-f]{8,64}$/.test(x);
function validRun(raw: unknown, seq: number, arena: string, evidence: RatingEvidence): boolean {
  if (!shape(raw, ['format', 'elite', 'wins', 'rounds']) || !evidence.formats.includes(raw.format as string) || typeof raw.elite !== 'boolean' ||
      !int(raw.wins) || !Array.isArray(raw.rounds) || raw.rounds.length >= evidence.arenas.length) return false;
  let last = 0;
  return raw.rounds.every((round: unknown) => {
    if (!shape(round, ['event', 'tactic', 'seq']) || !evidence.arenas.includes(round.event as string) || round.event === arena || !text(round.tactic) ||
        !int(round.seq, last + 1) || round.seq >= seq) return false;
    last = round.seq;
    return true;
  });
}
/** The shape that an event of this kind must have. */
function validEvent(kind: RatedKind, raw: unknown, seq: number, evidence: RatingEvidence): raw is RatedEvent {
  if (kind === 'title'||kind==='world') return raw === null;
  if (kind === 'club') return raw === null || shape(raw, ['call']) && typeof raw.call === 'string' && /^n\d{1,3}$/.test(raw.call);
  if (kind === 'cup' || kind === 'league') return shape(raw, ['ordinal', 'leg']) && int(raw.ordinal, 1) && int(raw.leg) && raw.leg <= 1;
  const run = !!raw && typeof raw === 'object' && Object.hasOwn(raw, 'run');
  return shape(raw, ['arena', ...(run ? ['run'] : [])]) && evidence.arenas.includes(raw.arena as string) && (!run || validRun(raw.run, seq, raw.arena as string, evidence));
}
const validRound = (x: unknown): boolean => x === null || shape(x, ['kind', 'edition', 'round']) && (x.kind === 'open' || x.kind === 'title') && int(x.edition, 1) && int(x.round);
const sameEvent = (a: unknown, b: unknown) => JSON.stringify(ordered(a)) === JSON.stringify(ordered(b));
const ordered = (x: unknown): unknown => Array.isArray(x) ? x.map(ordered) : x && typeof x === 'object'
  ? Object.fromEntries(Object.keys(x).sort().map(k => [k, ordered((x as Record<string, unknown>)[k])])) : x;

export function validRating(raw: unknown, evidence: RatingEvidence): raw is RatingV1 {
  const opened = !!raw && typeof raw === 'object' && Object.hasOwn(raw, 'open');
  const alpha = !!raw && typeof raw === 'object' && (raw as { v?: unknown }).v === 4, comparable=alpha&&(raw as {law?:unknown}).law==='world-comparable-elo',counted = alpha ? ['foe', 'road',...(comparable?['opponentId']:[])] : [];
  if (!shape(raw, ['v', 'profile', 'career', 'rating', 'log', ...(alpha ? ['law', 'field'] : []), ...(opened ? ['open'] : [])]) ||
      (alpha ? raw.profile !== ALPHA_RATING_PROFILE || !RATING_LAWS.includes(raw.law as RatingLawId) || !isRoadField(raw.field) : raw.v !== 2 || raw.profile !== RATING_PROFILE) ||
      raw.career !== evidence.career || !int(raw.rating) || !Array.isArray(raw.log) ||
      evidence.earnedSets.length !== evidence.matchSeq || evidence.wins !== undefined && evidence.wins.length !== evidence.matchSeq || evidence.smoothRewardProofs!==undefined&&(!comparable||evidence.smoothRewardProofs.length!==evidence.matchSeq)) return false;
  let rating = 0, peak = 0, lastMatch = 0, from = 1, titles = 0;
  const recorded = new Set<number>(), forfeits = new Set<string>(), crowns = new Map<string, number>();
  for (const entry of raw.log as unknown[]) {
    const match = !!entry && typeof entry === 'object' && (entry as { t?: unknown }).t === 'match';
    if (!shape(entry, ['t', 'seq', 'kind', 'rival', 'change', 'rating', ...counted, ...(match ? ['matchId', 'won',...(evidence.smoothRewardProofs?['rewardProof']:[])] : ['reservation', 'setup', 'event'])]) ||
        entry.t !== (match ? 'match' : 'forfeit') || !int(entry.seq, 1) || !KINDS.includes(entry.kind as string) || !text(entry.rival) ||
        alpha && (!int(entry.foe, comparable?-1:3) || !validRound(entry.road)||comparable&&!text(entry.opponentId))) return false;
    const seq = entry.seq, kind = entry.kind as RatedKind;
    if(kind==='world'&&(!alpha||raw.law!=='world-comparable-elo'&&(raw.law!=='world-long-ladder'||titles<4)))return false;
    if (seq < from) return false;
    if (match) {
      if (seq <= lastMatch || seq > evidence.matchSeq || !text(entry.matchId) || entry.matchId.startsWith('quick:') || typeof entry.won !== 'boolean' ||
          evidence.earnedSets[seq - 1] !== entry.matchId || evidence.smoothRewardProofs&&(!digest(entry.rewardProof)||entry.rewardProof!==evidence.smoothRewardProofs[seq-1]) || evidence.wins !== undefined && (evidence.wins[seq - 1] === '1') !== entry.won) return false;
      recorded.add(seq);
      lastMatch = seq;
      from = seq + 1;
    } else {
      // A forfeit uses no set number: the next set played may carry the same one.
      if (seq > evidence.matchSeq + 1 || !int(entry.reservation, 1) || !digest(entry.setup) || !validEvent(kind, entry.event, seq, evidence)) return false;
      const event = entry.event;
      // A forfeit is written once; and a cup or league leg that it names was closed exactly there.
      const once = [`set:${seq}:${entry.reservation}`, ...(kind === 'cup' || kind === 'league' ? [`${kind}:${(event as { ordinal: number }).ordinal}`] : [])];
      if (once.some(key => forfeits.has(key))) return false;
      once.forEach(key => forfeits.add(key));
      if (kind === 'club' && event) {
        const { call } = event as { call: string }, count = (crowns.get(call) ?? 0) + 1;
        if (count > (Object.hasOwn(evidence.crownLost, call) ? evidence.crownLost[call]! : 0)) return false;
        crowns.set(call, count);
      }
      if (kind === 'cup' || kind === 'league') {
        const { ordinal, leg } = event as { ordinal: number; leg: number };
        if (!evidence.closed[kind].some(e => e.ordinal === ordinal && e.legs.length === leg && e.startedSeq + leg + 1 === seq)) return false;
      }
      from = seq;
    }
    const next = alpha ? ratingStep(raw.law as RatingLawId, rating, match ? entry.won === true ? 'won' : 'lost' : 'forfeit', entry.foe as number, raw.field as RoadFieldId, isWorldRatingLaw(raw.law as RatingLawId) && titles >= 4,kind==='world',peak)
      : ratingAfter(rating, match && entry.won === true);
    if (entry.change !== next.change || entry.rating !== next.rating) return false;
    rating = next.rating; peak=Math.max(peak,rating);
    if (match && kind === 'title' && entry.won === true) titles++;
  }
  if (rating !== raw.rating) return false;
  // Every set that was played on court has its result here; none can be left out.
  if (evidence.earnedSets.some((id, i) => !id.startsWith('quick:') && !recorded.has(i + 1))) return false;
  if (!opened) return !evidence.checkpoint;
  const open = raw.open, prepared = evidence.prepared;
  return shape(open, ['reservation', 'seq', 'kind', 'rival', 'setup', 'event', ...counted]) && !!prepared && open.foe === prepared.foe && open.opponentId===prepared.opponentId && sameEvent(open.road ?? null, prepared.road ?? null) && int(open.reservation, 1) && open.reservation === prepared.reservation &&
    open.seq === evidence.matchSeq + 1 && open.kind === prepared.kind && open.rival === prepared.rival &&
    validEvent(prepared.kind, open.event, open.seq, evidence) && sameEvent(open.event, prepared.event) && digest(open.setup) && prepared.setupIs(open.setup);
}
