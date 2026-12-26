import { GUESTS, guestById, isGuestId, type GuestPair } from '../longTerm/callPair';
import { hash } from '../longTerm/npcWorld';
import { canPlayChampion, type DeltaState } from '../w19/deltaEngine';
import type { Crown } from './crown';
import { EVENINGS, GUEST_STORIES, type Evening } from './guestStories';
import type { SetFact, WorldBlock } from './model';

/**
 * Career World TEST: old friends. After the Crown the pairs of the first three clubs and the four champions come back between two calls,
 * each with a story of five evenings (docs/world-road.md). The set has the strength, the pay and the rewards of a call, and the story goes on
 * after a win and after a defeat. The Crown itself is not at stake.
 */
export type Guests = Readonly<Record<string, readonly [evenings: number, won: number, /** Calls for the Crown played by then. */ call: number]>>;
export type GuestVisit = Readonly<{ pair: GuestPair; /** Which evening this is, from 1. */ evening: number; come: string }>;
/** A visit after every second call, and no more than three stories at a time, so that nobody is forgotten between two evenings. */
export const GUEST_EVERY = 2, OPEN_STORIES = 3;
const evening = (id: string, n: number): Evening => GUEST_STORIES[id]![n - 1]!;

/** The first three medals and the cups of an open tour come before a visit. A cup that can only be won again does not. */
const cupFirst = (d: DeltaState): boolean => canPlayChampion(d) && Boolean(d.tour?.active || (d.arenaMedals?.length ?? 0) < 3);

export function guestVisit(d: DeltaState, world: WorldBlock | undefined, crown: Crown): GuestVisit | undefined {
  const met = world?.guests ?? {}, last = Math.max(0, ...Object.values(met).map(r => r[2]));
  if (!world || crown.holder || crown.n < GUEST_EVERY || crown.n - last < GUEST_EVERY || crown.from <= d.matchSeq || d.draft || cupFirst(d)) return undefined;
  const identity = String(d.athlete.createdAtMs), order = GUESTS.filter(g => Object.hasOwn(world.rivals, g.name) && (met[g.id]?.[0] ?? 0) < EVENINGS)
    .sort((a, b) => Number(Object.hasOwn(met, b.id)) - Number(Object.hasOwn(met, a.id)) || hash('guest', identity, a.id) - hash('guest', identity, b.id)).slice(0, OPEN_STORIES);
  const pair = order.sort((a, b) => (met[a.id]?.[2] ?? 0) - (met[b.id]?.[2] ?? 0))[0];
  return pair && { pair, evening: (met[pair.id]?.[0] ?? 0) + 1, come: evening(pair.id, (met[pair.id]?.[0] ?? 0) + 1)[0] };
}
/** The Crown as it was before the set: the visit belongs to the gap it was played in. */
export function settleGuest(world: WorldBlock, f: SetFact): Guests | undefined {
  if (!f.call || !isGuestId(f.call.id)) return world.guests;
  const was = world.guests?.[f.call.id];
  return { ...world.guests, [f.call.id]: [Math.min(EVENINGS, (was?.[0] ?? 0) + 1), (was?.[1] ?? 0) + Number(f.won), world.crown?.n ?? 0] };
}
/** How the evening just played has ended. */
export function guestWords(world: WorldBlock, f: SetFact | undefined): Readonly<{ pair: GuestPair; evening: number; text: string }> | undefined {
  const pair = f?.call && guestById(f.call.id), n = pair && world.guests?.[pair.id]?.[0];
  return pair && n ? { pair, evening: n, text: evening(pair.id, n)[f.won ? 1 : 2] } : undefined;
}
const int = (n: unknown, lo: number, hi: number): n is number => Number.isSafeInteger(n) && Number(n) >= lo && Number(n) <= hi;
export const validGuests = (raw: unknown, calls: number): raw is Guests => Boolean(raw && typeof raw === 'object' && !Array.isArray(raw)) &&
  Object.entries(raw as Guests).every(([id, r]) => guestById(id) && Array.isArray(r) && r.length === 3 && int(r[0], 1, EVENINGS) && int(r[1], 0, EVENINGS) && r[1] <= r[0] && int(r[2], GUEST_EVERY, calls));
