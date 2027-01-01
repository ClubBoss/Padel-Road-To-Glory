/**
 * One earned player rating, TEST law 1 (docs/unified-rating-test.md).
 *
 * The ledger is part of the career save, so a rating change and the match it belongs to are written in one IndexedDB
 * transaction. Integers and strings only: every engine derives the same ledger from the same bytes.
 * The rating is moved by two things and nothing else: a verified court set of the career, and a confirmed forfeit of a set
 * that had started. Gear, XP, NPC strength and league points never touch it.
 */
export const RATING_LAW = { win: 6, loss: 2, floor: 0 } as const;

/** What was played. Every kind counts the same in this TEST. A set that is not a career draft has no kind and is never rated. */
export type RatedKind = 'club' | 'title' | 'tour' | 'cup' | 'league';
const KINDS: readonly string[] = ['club', 'title', 'tour', 'cup', 'league'];
export type RatedStart = Readonly<{ reservation: number; seq: number; kind: RatedKind; rival: string }>;
export type RatingEntry = Readonly<{ seq: number; kind: RatedKind; rival: string; change: number; rating: number }> & (
  Readonly<{ t: 'match'; matchId: string; won: boolean }> |
  Readonly<{ t: 'forfeit' }>);
export type RatingV1 = Readonly<{
  v: 1;
  rating: number;
  /** The persisted rated-start mark: this set has started, so it can now only be finished or forfeited. */
  open?: RatedStart;
  log: readonly RatingEntry[];
}>;

export const freshRating = (): RatingV1 => ({ v: 1, rating: 0, log: [] });

export const ratedKindOf = (draft: { champion?: boolean; arenaEvent?: unknown; rankedCupEventV1?: unknown; rankedEventV1?: unknown }): RatedKind =>
  draft.rankedCupEventV1 ? 'cup' : draft.rankedEventV1 ? 'league' : draft.arenaEvent ? 'tour' : draft.champion ? 'title' : 'club';

/** The rating after one more result, and the change that is shown with it. The floor can make a loss smaller than the law. */
export function ratingAfter(rating: number, won: boolean): { rating: number; change: number } {
  const next = won ? rating + RATING_LAW.win : Math.max(RATING_LAW.floor, rating - RATING_LAW.loss);
  return { rating: next, change: next - rating };
}

export const withoutStart = ({ open: _, ...ledger }: RatingV1): RatingV1 => ledger;

export function recordRatedMatch(ledger: RatingV1, set: { seq: number; matchId: string; kind: RatedKind; rival: string; won: boolean }): RatingV1 {
  const next = ratingAfter(ledger.rating, set.won);
  return { ...withoutStart(ledger), rating: next.rating, log: [...ledger.log, { t: 'match', ...set, ...next }] };
}

/** Only an open set can be forfeited, and the forfeit closes it: a second confirmation finds nothing to forfeit. */
export function recordForfeit(ledger: RatingV1, reservation: number): RatingV1 | null {
  const open = ledger.open;
  if (!open || open.reservation !== reservation) return null;
  const next = ratingAfter(ledger.rating, false);
  return { ...withoutStart(ledger), rating: next.rating, log: [...ledger.log, { t: 'forfeit', seq: open.seq, kind: open.kind, rival: open.rival, ...next }] };
}

const int = (x: unknown, min = 0): x is number => typeof x === 'number' && Number.isSafeInteger(x) && x >= min;
const text = (x: unknown): x is string => typeof x === 'string' && x.length > 0 && x.length <= 120;
const shape = (x: unknown, keys: readonly string[]): x is Record<string, unknown> =>
  !!x && typeof x === 'object' && !Array.isArray(x) && Object.keys(x).length === keys.length && keys.every(k => Object.hasOwn(x, k));

/** What the rest of the save says happened. The ledger has to agree with it exactly. */
export type RatingEvidence = Readonly<{
  matchSeq: number;
  /** One id per settled set. A set settled without the court is `quick:N` and is not rated. */
  earnedSets: readonly string[];
  /** One '1' or '0' per settled set, when the career keeps that history. */
  wins?: string;
  /** The prepared set, if there is one. */
  prepared?: Readonly<{ reservation: number | null; kind: RatedKind; rival: string }>;
  /** A checkpoint exists only for a set that has started. */
  checkpoint: boolean;
}>;

export function validRating(raw: unknown, evidence: RatingEvidence): raw is RatingV1 {
  const opened = !!raw && typeof raw === 'object' && Object.hasOwn(raw, 'open');
  if (!shape(raw, ['v', 'rating', 'log', ...(opened ? ['open'] : [])]) || raw.v !== 1 || !int(raw.rating) || !Array.isArray(raw.log) ||
      evidence.earnedSets.length !== evidence.matchSeq || evidence.wins !== undefined && evidence.wins.length !== evidence.matchSeq) return false;
  let rating = 0, lastMatch = 0, from = 1;
  const recorded = new Set<number>();
  for (const entry of raw.log as unknown[]) {
    const match = !!entry && typeof entry === 'object' && (entry as { t?: unknown }).t === 'match';
    if (!shape(entry, ['t', 'seq', 'kind', 'rival', 'change', 'rating', ...(match ? ['matchId', 'won'] : [])]) ||
        entry.t !== (match ? 'match' : 'forfeit') || !int(entry.seq, 1) || !KINDS.includes(entry.kind as string) || !text(entry.rival)) return false;
    const seq = entry.seq;
    if (seq < from) return false;
    if (match) {
      if (seq <= lastMatch || seq > evidence.matchSeq || !text(entry.matchId) || typeof entry.won !== 'boolean' ||
          evidence.earnedSets[seq - 1] !== entry.matchId || evidence.wins !== undefined && (evidence.wins[seq - 1] === '1') !== entry.won) return false;
      recorded.add(seq);
      lastMatch = seq;
      from = seq + 1;
    } else {
      // A forfeit uses no set number: the next set played may carry the same one.
      if (seq > evidence.matchSeq + 1) return false;
      from = seq;
    }
    const next = ratingAfter(rating, match && entry.won === true);
    if (entry.change !== next.change || entry.rating !== next.rating) return false;
    rating = next.rating;
  }
  if (rating !== raw.rating) return false;
  // Every set that was played on court has its result here; none can be left out.
  if (evidence.earnedSets.some((id, i) => !id.startsWith('quick:') && !recorded.has(i + 1))) return false;
  if (!opened) return !evidence.checkpoint;
  const open = raw.open, prepared = evidence.prepared;
  return shape(open, ['reservation', 'seq', 'kind', 'rival']) && !!prepared && int(open.reservation, 1) && open.reservation === prepared.reservation &&
    open.seq === evidence.matchSeq + 1 && open.kind === prepared.kind && open.rival === prepared.rival;
}
