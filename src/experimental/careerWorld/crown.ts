import type { MatchPlan } from '../../core/match/rallyTrace';
import { isGuestId, worldPairs, type CallPairV1 } from '../longTerm/callPair';
import { hash, type NpcStyle } from '../longTerm/npcWorld';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import type { DeltaState } from '../w19/deltaEngine';
import { guestVisit, type GuestVisit } from './guests';
import type { SetFact, WorldBlock } from './model';

/**
 * Career World TEST: the Crown is defended. After the last club title pairs of the world come for it, one at a time.
 * - A win keeps the Crown, and the next pair needs two sets to arrive.
 * - A loss gives the Crown to that pair, and the rematch can be played at once. If it is lost too, another pair of the world takes the Crown
 *   from them and has to be beaten instead: nobody is stuck against one pair.
 * - Every third call a beaten pair comes back with another game: the one that answers the plan it was beaten with.
 * Strength, pay and rewards are those of an ordinary Arena set, and the club title itself is never lost.
 */
type Met = readonly [won: number, lost: number, call: number, style: NpcStyle, plan: MatchPlan | ''];
export type Crown = Readonly<{
  /** Calls played. */ n: number;
  /** The set count from which the next pair is here. */ from: number;
  /** The pair that took the Crown, until it is won back. */ holder?: CallPairV1;
  /** Calls lost to the holder, and the name of the pair the holder took the Crown from. */ lost?: number; past?: string;
  /** Calls won in a row while holding it, and the best such run. */ run: number; best: number;
  /** Every pair that has come, by id. */ met: Readonly<Record<string, Met>>;
}>;
export const CALL_REST = 2, HOLD_TRIES = 2, RETURN_EVERY = 3, RETURN_AFTER = 3;
/** The game that gives the plan of the last defeat the least, by the fit of plans and styles on court (courtLaw.ts). */
const ANSWER: Readonly<Record<MatchPlan, NpcStyle>> = { net_pressure: 'power', patient_defense: 'control', balanced: 'agility' };
const OTHER: Readonly<Record<NpcStyle, NpcStyle>> = { power: 'control', control: 'agility', agility: 'power' };
export const freshCrown = (from: number): Crown => ({ n: 0, from, run: 0, best: 0, met: {} });
export const crownOf = (world: WorldBlock | undefined): Crown | undefined => world && (world.crown ?? freshCrown((world.titles.find(t => t[0] === `club-${FRONTIERS.length - 1}`)?.[1] ?? world.seq) + CALL_REST));

/** Who comes for this call. The same career always meets the same pairs in the same order. */
export function callerOf(identity: string, crown: Crown): CallPairV1 {
  if (crown.holder) return crown.holder;
  const pairs = worldPairs(identity), as = (id: string, style: NpcStyle): CallPairV1 => ({ v: 1, id, name: pairs.find(p => p.id === id)!.name, style });
  const waiting = Object.entries(crown.met).filter(([, m]) => crown.n - m[2] >= RETURN_AFTER).sort((a, b) => a[1][2] - b[1][2]);
  const fresh = pairs.filter(p => !Object.hasOwn(crown.met, p.id)).sort((a, b) => hash('crown-call', identity, a.id) - hash('crown-call', identity, b.id));
  const back = waiting[0];
  if (back && (crown.n % RETURN_EVERY === RETURN_EVERY - 1 || !fresh.length)) {
    const [, , , was, plan] = back[1], answer = plan ? ANSWER[plan] : OTHER[was];
    return as(back[0], answer === was ? OTHER[was] : answer);
  }
  return as((fresh[0] ?? pairs[0]!).id, (fresh[0] ?? pairs[0]!).style);
}
/** Sets won for the Crown, against anybody and at any time. It never falls, and it opens the cups of the world road one after another. */
export const defended = (world: WorldBlock | undefined): number => Object.values(world?.crown?.met ?? {}).reduce((n, m) => n + m[0], 0);
export type CrownCall = Readonly<{ pair: CallPairV1; /** Sets until the pair is here, 0 when it can be played. */ wait: number; /** They hold the Crown. */ taken: boolean; back: boolean; changed: boolean; home: string; crown: Crown; /** An old friend is here instead: the Crown is not at stake. */ guest?: GuestVisit }>;
export function crownCall(d: DeltaState, world: WorldBlock | undefined): CrownCall | undefined {
  const crown = d.cleared >= FRONTIERS.length ? crownOf(world) : undefined;
  if (!crown) return undefined;
  const id = String(d.athlete.createdAtMs), pair = callerOf(id, crown), met = Object.hasOwn(crown.met, pair.id) ? crown.met[pair.id] : undefined;
  const guest = guestVisit(d, world, crown);
  if (guest) return { pair: { v: 1, ...guest.pair }, wait: 0, taken: false, back: false, changed: false, home: '', crown, guest };
  return { pair, wait: Math.max(0, crown.from - d.matchSeq), taken: Boolean(crown.holder), back: Boolean(met) && !crown.holder, changed: Boolean(met && met[3] !== pair.style), home: worldPairs(id).find(p => p.id === pair.id)!.home, crown };
}
/** A set played before the pair was due is a set of the list (ladder.ts): the Crown was not at stake. */
const atStake = (was: Crown, seq: number) => seq > was.from;
/** After the set was settled: whether it was this pair's call for the Crown. */
export const wasCall = (crown: Crown, f: SetFact): boolean => Boolean(f.call && crown.met[f.call.id]?.[2] === crown.n - 1 &&
  (crown.from === f.seq ? crown.holder?.id === f.call.id : crown.from === f.seq + CALL_REST));
/** The Crown after one call. `played` is the number of sets played by then: the wait for the next pair is counted from it. */
function answered(was: Crown, pair: CallPairV1, won: boolean, plan: MatchPlan | '', played: number, identity: string): Crown {
  const old = Object.hasOwn(was.met, pair.id) ? was.met[pair.id] : undefined;
  const met = { ...was.met, [pair.id]: [(old?.[0] ?? 0) + Number(won), (old?.[1] ?? 0) + Number(!won), was.n, pair.style, won ? plan : old?.[4] ?? ''] as const };
  const run = won ? was.run + 1 : 0, lost = won ? 0 : (was.holder ? was.lost ?? 0 : 0) + 1, on = won || lost >= HOLD_TRIES;
  const next: Crown = { n: was.n + 1, from: on ? played + CALL_REST : played, run, best: Math.max(was.best, run), met };
  return won ? next : on ? { ...next, holder: callerOf(identity, next), lost: 0, past: pair.name } : { ...next, holder: pair, lost, ...(was.holder && was.past ? { past: was.past } : {}) };
}
export function settleCrown(world: WorldBlock, f: SetFact, identity: string): Crown | undefined {
  if (!f.call || isGuestId(f.call.id) || !atStake(crownOf(world)!, f.seq)) return world.crown;
  return answered(crownOf(world)!, f.call, f.won, f.plan ?? '', f.seq, identity);
}
/**
 * The unified rating TEST: a forfeited set against `pair` costs the Crown what a lost set against them costs. No set is
 * played, so nothing is added to the set count. Undefined when the set being played was not for the Crown.
 */
export function forfeitedCrown(world: WorldBlock, pair: CallPairV1, played: number, identity: string): Crown | undefined {
  const was = crownOf(world)!;
  return isGuestId(pair.id) || !atStake(was, played + 1) ? undefined : answered(was, pair, false, '', played, identity);
}
const int = (n: unknown, hi: number): n is number => Number.isSafeInteger(n) && Number(n) >= 0 && Number(n) <= hi;
const STYLES: readonly string[] = ['power', 'agility', 'control'], PLANS: readonly string[] = ['', 'balanced', 'net_pressure', 'patient_defense'];
const ID = /^n\d{1,3}$/;
export function validCrown(raw: unknown, seq: number): raw is Crown {
  const c = raw as Crown;
  if (!raw || typeof raw !== 'object' || Array.isArray(raw) || Object.keys(raw).some(k => !['n', 'from', 'holder', 'lost', 'past', 'run', 'best', 'met'].includes(k))) return false;
  if (!int(c.n, seq) || !int(c.from, seq + CALL_REST) || !int(c.run, c.n) || !int(c.best, c.n) || c.best < c.run || !c.met || typeof c.met !== 'object' || Array.isArray(c.met)) return false;
  const rows = Object.entries(c.met);
  if (rows.length > 96 || !rows.every(([id, m]) => ID.test(id) && Array.isArray(m) && m.length === 5 && int(m[0], c.n) && int(m[1], c.n) && m[0] + m[1] > 0 && int(m[2], c.n - 1) && STYLES.includes(m[3]) && PLANS.includes(m[4]))) return false;
  if (rows.reduce((k, [, m]) => k + m[0] + m[1], 0) !== c.n) return false;
  const h = c.holder;
  if (c.lost !== undefined && !int(c.lost, HOLD_TRIES - 1) || c.past !== undefined && (typeof c.past !== 'string' || c.past.length > 60) || (h === undefined) !== (c.lost === undefined) || h === undefined && c.past !== undefined) return false;
  return h === undefined || c.run === 0 && c.n > 0 && typeof h === 'object' && h !== null && Object.keys(h).length === 4 && h.v === 1 && typeof h.name === 'string' && h.name.length <= 60 && STYLES.includes(h.style) && ID.test(h.id) && (c.lost === 0 || (c.met[h.id]?.[1] ?? 0) > 0);
}
