import { globalOrdinal, price, tierCap, TRACKS, type Track } from './economy';
import { configOf, moveQuote, type IncState } from './state';

export type HomeFunding = Readonly<{
  /** Levels to buy per trainer, each one an existing `buy` with an exact count. */
  counts: Readonly<Partial<Record<Track, number>>>;
  levels: number; cost: number; left: number;
  /** The move to the next home becomes affordable with the Cash left. */
  moveAfter: boolean;
}>;

/**
 * One-tap even funding (RPG & Incremental 3.0 TEST): the cheapest next levels across all five trainers,
 * lowest trainer first, within the Cash on hand. Read-only; the panel commits it through the existing `buy`
 * authority, one exact-count purchase per trainer, so prices, ledger and validation are unchanged.
 */
export function evenHomeFunding(inc: IncState, cashCents: number): HomeFunding | null {
  const c = configOf(inc), cap = tierCap(c, inc.tier);
  const local = { ...inc.local };
  const counts: Partial<Record<Track, number>> = {};
  let cost = 0, levels = 0;
  for (;;) {
    const track = TRACKS.filter(k => local[k] < cap).sort((a, b) => local[a] - local[b])[0];
    if (!track) break;
    const next = price(c, globalOrdinal(c, inc.tier, local[track]));
    if (cost + next > cashCents) break;
    cost += next; levels++; local[track]++;
    counts[track] = (counts[track] ?? 0) + 1;
  }
  if (levels < 2) return null;
  const move = moveQuote({ ...inc, local });
  return { counts, levels, cost, left: cashCents - cost, moveAfter: move !== null && move <= cashCents - cost };
}
