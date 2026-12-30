import type { MatchPlan } from '../../core/match/rallyTrace';
import { worldPairs, type CallPairV1 } from '../longTerm/callPair';
import type { NpcPair, NpcStyle } from '../longTerm/npcWorld';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import type { DeltaState } from '../w19/deltaEngine';
import { crownCall } from './crown';
import { rivalKey } from './rivalIdentity';
import type { RivalMemory, WorldBlock } from './model';

/**
 * The list: every pair of the world, to be beaten one by one, three times round (docs/world-road.md). Elmar asked for a road made long by a
 * long list of pairs rather than by harder sets (30 Dec 2026). After the Crown the next pair of the list is the ordinary set whenever no
 * pair has come for the Crown. The set has the strength, pay and length of any Arena set; only the pair's game and name differ.
 *
 * A set that does not beat them sends the pair back a little: the next set is another of the three open pairs, the one met longest ago,
 * so a defeat is not followed by the same pair again and again. In the first round the games taken off a pair stay as well, lost set or
 * not: four for a beaten pair, up to three for one that still stands.
 *
 * In the second and third round a pair comes back with another game, and only a win with a plan that has not beaten it yet counts.
 * Nothing is stored: all of it is read from the rivals' memory, however a pair was met (the list, the Crown, a cup or the World League),
 * so a career of any age keeps what it has already done.
 */
export const LIST_MARK = 10, LIST_ROUNDS = 3, LIST_OPEN = 3, PAIR_GAMES = 4;
const PLANS: readonly MatchPlan[] = ['balanced', 'net_pressure', 'patient_defense'];
const OTHER: Readonly<Record<NpcStyle, NpcStyle>> = { power: 'control', control: 'agility', agility: 'power' };
const orders = new Map<string, readonly NpcPair[]>();
/** The same career always has the same list, the weakest pairs of its world first. */
export function listOrder(identity: string): readonly NpcPair[] {
  let list = orders.get(identity);
  if (!list) { if (orders.size > 7) orders.clear(); orders.set(identity, list = [...worldPairs(identity)].sort((a, b) => a.start - b.start || a.id.localeCompare(b.id))); }
  return list;
}
/** The plans that have beaten this pair. */
export const plansWon = (memory: RivalMemory | undefined): readonly MatchPlan[] => memory ? PLANS.filter(p => (memory.plans[p]?.[0] ?? 0) > 0) : [];
/** Rounds of the list this pair is done for: any win is the first, and each further plan that wins is one more. */
export const listLevel = (memory: RivalMemory | undefined): number => memory?.best ? Math.min(LIST_ROUNDS, Math.max(1, plansWon(memory).length)) : 0;
/** Games taken off a pair: all four once it is beaten, before that the best of the sets it has won. */
export const gamesTaken = (memory: RivalMemory | undefined): number => memory?.best ? PAIR_GAMES : Math.min(PAIR_GAMES - 1, memory?.near?.[2] ?? 0);
export type ListRow = Readonly<{
  pair: CallPairV1; home: string; /** Place in the list, from 1. */ no: number; /** How long the list is. */ of: number;
  /** The round being played now, and whether this pair is done for it. */ round: number; beaten: boolean; level: number; /** Plans that have beaten them already. */ won: readonly MatchPlan[];
  /** Games taken off them, 0 to 4. */ games: number;
}>;
export type PairList = Readonly<{
  rows: readonly ListRow[]; round: number; /** Pairs done in this round. */ beaten: number; of: number; /** Wins counted over all rounds. */ total: number; /** Games taken off all pairs, of 4 each. */ games: number;
  /** The three weakest pairs still to beat in this round. */ open: readonly ListRow[];
  /** The one of them to play now: never met, or else met longest ago. */ next?: ListRow;
}>;
export function pairList(d: DeltaState, world: WorldBlock | undefined): PairList | undefined {
  if (!world || d.cleared < FRONTIERS.length) return undefined;
  const order = listOrder(String(d.athlete.createdAtMs)), memory = (pair: Readonly<{ id: string; name: string }>) => { const key = rivalKey(d, pair.name, pair.id); return Object.hasOwn(world.rivals, key) ? world.rivals[key] : undefined; };
  const levels = order.map(p => listLevel(memory(p))), round = Math.min(LIST_ROUNDS, Math.min(...levels) + 1);
  const rows = order.map((p, i): ListRow => {
    // They come back with another game each round, so the plan that won before is not simply repeated.
    const style = round === 1 ? p.style : round === 2 ? OTHER[p.style] : OTHER[OTHER[p.style]];
    return { pair: { v: 1, id: p.id, name: p.name, style }, home: p.home, no: i + 1, of: order.length, round, level: levels[i]!, beaten: levels[i]! >= round, won: plansWon(memory(p)), games: gamesTaken(memory(p)) };
  });
  const open = rows.filter(r => !r.beaten).slice(0, LIST_OPEN), met = (r: ListRow) => memory(r.pair)?.last[0] ?? 0;
  const next = [...open].sort((a, b) => met(a) - met(b) || a.no - b.no)[0];
  return { rows, round, beaten: rows.filter(r => r.beaten).length, of: rows.length, total: levels.reduce((a, b) => a + b, 0), games: rows.reduce((n, r) => n + r.games, 0), open, ...(next ? { next } : {}) };
}
/** The next pair of the list, when no pair has come for the Crown: that set comes first. */
export function listDue(d: DeltaState, world: WorldBlock | undefined): ListRow | undefined {
  const call = crownCall(d, world);
  return call && call.wait > 0 ? pairList(d, world)?.next : undefined;
}
/** A ready Arena final comes before the list while it still has something to give: an open tour, or a medal not won yet. */
export const cupBeforeList = (d: DeltaState): boolean => Boolean(d.tour?.active) || (d.arenaMedals?.length ?? 0) < 3;
/** Whom a set against a pair of the world may be prepared with: the pair that has come, or else the next of the list. */
export function courtPair(d: DeltaState, world: WorldBlock | undefined, name: string | undefined): CallPairV1 | undefined {
  const call = crownCall(d, world), pair = call?.wait === 0 ? call.pair : listDue(d, world)?.pair;
  return pair && pair.name === name ? pair : undefined;
}
