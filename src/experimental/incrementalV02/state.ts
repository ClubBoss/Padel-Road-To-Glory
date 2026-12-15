/**
 * V0.2 incremental career state: a versioned block `inc` carried inside the disposable
 * CandidateSave. Old code (flag off) never reads it and decodeCandidate keeps unknown
 * fields, so the block survives a rollback round trip untouched.
 *
 * Authority rules:
 * - Fans come only from settled matches (counter deltas, repeat-proof) and finished content actions.
 * - One passive bank: legacy sponsor accrual is drained into `inc.bankCents`, audience income
 *   accrues there too, and the bank is capped at capHours x (sponsor + audience) rate.
 * - Cash moves only through the existing ledger (unique `delta:<seq>:v02-*` transaction ids).
 * - Trainer yield adds bonus effort to a finished Home drill through the existing 10 + 5L rule.
 */
import { creditCash, debitCash } from '../../core/economy/ledger';
import type { PrimaryAxisId } from '../../core/types';
import { creditTraining, type RpgState } from '../../lib/legacies/progression';
import { incomeRate, type DeltaState } from '../w19/deltaEngine';
import {
  accrue, audienceRate, bankCapacity, bulkQuote, contentFans, CONTROL_160, globalOrdinal, matchFans, movePrice,
  PHASE2, tierCap, trainingBonus, TRACKS, yieldAt, type IncConfig, type Track,
} from './economy';

export const INC_VERSION = 1 as const;
export type IncLadder = 'phase2-200' | 'control-160';
export const ladderConfig = (l: IncLadder): IncConfig => (l === 'control-160' ? CONTROL_160 : PHASE2);

export type IncGain =
  | { kind: 'drill'; track: Track; base: number; bonus: number }
  | { kind: 'content'; fans: number }
  | { kind: 'match'; fans: number }
  | { kind: 'buy'; track: Track; count: number; cost: number; level: number }
  | { kind: 'move'; tier: number; cost: number }
  | { kind: 'collect'; cents: number };

export interface IncState {
  version: typeof INC_VERSION;
  ladder: IncLadder;
  tier: number;
  local: Record<Track, number>;
  fans: number;
  fansFrom: { matches: number; content: number };
  bankCents: number;
  remainder: number;
  seen: { matchSeq: number; wins: number; titles: number; cleared: number; clockMs: number };
  content: { remainingMs: number } | null;
  contentDone: number;
  spentCents: number;
  bonusEffort: Record<'power' | 'agility' | 'control' | 'endurance', number>;
  last: IncGain | null;
  recovered?: number;
}

/** Minimal save shape this module needs; CandidateSave satisfies it structurally. */
export interface IncHost { delta: DeltaState; rpg?: RpgState; earth?: { remaining: number; id: string }; inc?: IncState }

const zeroTracks = (): Record<Track, number> => ({ power: 0, agility: 0, control: 0, endurance: 0, computer: 0 });

export function freshInc(delta: DeltaState, ladder: IncLadder = 'phase2-200', recovered?: number): IncState {
  return {
    version: INC_VERSION, ladder, tier: 0, local: zeroTracks(), fans: 0, fansFrom: { matches: 0, content: 0 },
    bankCents: 0, remainder: 0,
    seen: { matchSeq: delta.matchSeq, wins: delta.wins, titles: delta.titles, cleared: delta.cleared, clockMs: delta.clockMs },
    content: null, contentDone: 0, spentCents: 0, bonusEffort: { power: 0, agility: 0, control: 0, endurance: 0 }, last: null,
    ...(recovered ? { recovered } : {}),
  };
}

const int = (v: unknown, min = 0, max = Number.MAX_SAFE_INTEGER) => typeof v === 'number' && Number.isSafeInteger(v) && v >= min && v <= max;
export function validInc(s: unknown, delta?: DeltaState): s is IncState {
  const x = s as IncState;
  if (!x || typeof x !== 'object' || x.version !== INC_VERSION || (x.ladder !== 'phase2-200' && x.ladder !== 'control-160')) return false;
  const c = ladderConfig(x.ladder);
  if (!int(x.tier, 0, c.maxTiers - 1) || !x.local || !TRACKS.every(t => int(x.local[t], 0, tierCap(c, x.tier)))) return false;
  if (!int(x.fans) || !x.fansFrom || !int(x.fansFrom.matches) || !int(x.fansFrom.content) || x.fans !== x.fansFrom.matches + x.fansFrom.content) return false;
  if (!int(x.bankCents) || !int(x.remainder, 0, 3_599_999) || !int(x.contentDone) || !int(x.spentCents)) return false;
  if (!x.seen || !int(x.seen.matchSeq) || !int(x.seen.wins) || !int(x.seen.titles) || !int(x.seen.cleared) || !int(x.seen.clockMs)) return false;
  if (x.content !== null && (!x.content || !int(x.content.remainingMs, 1, c.contentMs))) return false;
  if (!x.bonusEffort || !(['power', 'agility', 'control', 'endurance'] as const).every(k => int(x.bonusEffort[k]))) return false;
  if (delta && (x.seen.matchSeq > delta.matchSeq || x.seen.clockMs > delta.clockMs)) return false;
  return true;
}

export const configOf = (s: IncState) => ladderConfig(s.ladder);
export const trackYield = (s: IncState, t: Track) => yieldAt(configOf(s), globalOrdinal(configOf(s), s.tier, s.local[t]));
export const trackLevel = (s: IncState, t: Track) => globalOrdinal(configOf(s), s.tier, s.local[t]) + 1;
export const atTierMax = (s: IncState, t: Track) => s.local[t] >= tierCap(configOf(s), s.tier);
export const allAtTierMax = (s: IncState) => TRACKS.every(t => atTierMax(s, t));
export const audienceCentsH = (s: IncState) => audienceRate(configOf(s), s.fans);
export const sponsorCentsH = (d: DeltaState) => incomeRate(d);
export const passiveCapacity = (s: IncState, d: DeltaState) => bankCapacity(configOf(s), sponsorCentsH(d) + audienceCentsH(s));
/** Content progresses only while no physical program or match runs, so it never doubles as free time. */
export const contentBlocked = (h: IncHost) => Boolean(h.delta.draft || h.delta.development?.home || h.delta.development?.coach || h.delta.training || h.earth);

function ledgerMove(d: DeltaState, amount: number, reason: string, debit: boolean): DeltaState {
  const seq = d.txSeq + 1;
  const id = 'delta:' + seq + ':' + reason;
  const r = debit ? debitCash(d.athlete.economy, amount, id) : creditCash(d.athlete.economy, amount, id);
  return r.applied ? { ...d, txSeq: seq, athlete: { ...d.athlete, economy: r.ledger } } : d;
}

/** Same rule as development.ts credit(): 10 + 5L effort per level, cap 30, carry the rest. */
export function addAxisEffort(d: DeltaState, axis: PrimaryAxisId, effort: number): DeltaState {
  const dev = d.development;
  if (!dev || effort <= 0) return d;
  let level = d.athlete.axes[axis];
  let e = dev.effort[axis] + effort;
  while (level < 30 && e >= 10 + 5 * level) { e -= 10 + 5 * level; level++; }
  return { ...d, athlete: { ...d.athlete, axes: { ...d.athlete.axes, [axis]: level } },
    development: { ...dev, effort: { ...dev.effort, [axis]: level === 30 ? 0 : e } } };
}

/**
 * Called after the authority advanced time. A Home drill that finished in this step earns its
 * trainer's bonus; a finished Endurance session earns the Endurance trainer's bonus. Coaching earns none.
 */
export function afterAdvance<H extends IncHost>(before: H, after: H): H {
  const inc = after.inc;
  if (!inc || !validInc(inc)) return after;
  let next = after;
  const b = before.delta.development?.home;
  if (b && !b.paused && !before.delta.draft && after.delta.development?.home === null) {
    const bonus = trainingBonus(b.effort, trackYield(inc, b.axis));
    if (bonus > 0) next = { ...next, delta: addAxisEffort(next.delta, b.axis, bonus),
      inc: { ...inc, bonusEffort: { ...inc.bonusEffort, [b.axis]: inc.bonusEffort[b.axis] + bonus }, last: { kind: 'drill', track: b.axis, base: b.effort, bonus } } };
  }
  const earth = before.earth;
  if (earth && !after.earth && after.rpg?.claimedTraining.includes(earth.id)) {
    const cur = next.inc!;
    const bonus = trainingBonus(15, trackYield(cur, 'endurance'));
    if (bonus > 0) {
      const rpg = creditTraining(after.rpg, { id: earth.id + ':v02', axis: 'endurance', effort: bonus });
      if (rpg !== after.rpg) next = { ...next, rpg,
        inc: { ...cur, bonusEffort: { ...cur.bonusEffort, endurance: cur.bonusEffort.endurance + bonus }, last: { kind: 'drill', track: 'endurance', base: 15, bonus } } };
    }
  }
  return next;
}

/**
 * Idempotent settlement of everything the V0.2 block derives from the authority:
 * fans from newly settled matches, finished content, audience accrual and the single bank.
 * Running it twice on the same save changes nothing the second time.
 */
export function reconcile<H extends IncHost>(h: H, ladder: IncLadder = 'phase2-200'): H {
  const raw = h.inc as unknown;
  let inc: IncState = raw === undefined ? freshInc(h.delta, ladder)
    : validInc(raw, h.delta) ? raw : freshInc(h.delta, ladder, ((raw as IncState | null)?.recovered ?? 0) + 1);
  const c = configOf(inc);
  let delta = h.delta;
  let fansMatch = 0;
  if (delta.matchSeq > inc.seen.matchSeq) {
    const matches = delta.matchSeq - inc.seen.matchSeq;
    const wins = Math.min(matches, Math.max(0, delta.wins - inc.seen.wins));
    const titles = Math.min(wins, Math.max(0, delta.titles - inc.seen.titles));
    const f = inc.seen.cleared;
    fansMatch = wins * matchFans(c, true, false, f) + (matches - wins) * matchFans(c, false, false, f) + titles * c.fanTitle * (f + 1);
  }
  const elapsed = Math.max(0, delta.clockMs - inc.seen.clockMs);
  let content = inc.content, fansContent = 0, contentDone = inc.contentDone;
  if (content && elapsed > 0 && !contentBlocked(h)) {
    const remainingMs = content.remainingMs - elapsed;
    if (remainingMs > 0) content = { remainingMs };
    else { content = null; contentDone++; fansContent = contentFans(c, trackYield(inc, 'computer'), delta.titles); }
  }
  const aud = accrue(audienceCentsH(inc), elapsed, inc.remainder);
  const sponsor = delta.bankCents;
  if (sponsor > 0) delta = { ...delta, bankCents: 0 };
  const fans = inc.fans + fansMatch + fansContent;
  const capacity = bankCapacity(c, incomeRate(delta) + audienceRate(c, fans));
  const room = Math.max(0, capacity - inc.bankCents);
  const add = aud.gained + sponsor;
  const bankCents = inc.bankCents + Math.min(room, add);
  const last: IncGain | null = fansMatch > 0 ? { kind: 'match', fans: fansMatch } : fansContent > 0 ? { kind: 'content', fans: fansContent } : inc.last;
  inc = { ...inc, fans, fansFrom: { matches: inc.fansFrom.matches + fansMatch, content: inc.fansFrom.content + fansContent },
    bankCents, remainder: add >= room ? 0 : aud.remainder, content, contentDone, last,
    seen: { matchSeq: delta.matchSeq, wins: delta.wins, titles: delta.titles, cleared: delta.cleared, clockMs: delta.clockMs } };
  return { ...h, delta, inc };
}

export type IncOp =
  | { op: 'buy'; track: Track; count: number | 'max' }
  | { op: 'move' }
  | { op: 'content' }
  | { op: 'cancel-content' }
  | { op: 'collect' };

export interface Quote { count: number; cost: number; nextPrice: number | null; afterYield: number; afterLevel: number }
export function quote(s: IncState, cash: number, t: Track, count: number | 'max'): Quote {
  const c = configOf(s);
  const q = bulkQuote(c, s.tier, s.local[t], cash, count === 'max' ? Infinity : count);
  const g = globalOrdinal(c, s.tier, s.local[t] + q.count);
  return { ...q, afterYield: yieldAt(c, g), afterLevel: g + 1 };
}
export function moveQuote(s: IncState): number | null {
  return allAtTierMax(s) ? movePrice(configOf(s), s.tier) : null;
}

/** Player actions. Returns null when the action is not allowed (nothing is written). */
export function act<H extends IncHost>(h: H, o: IncOp): H | null {
  const inc = h.inc;
  if (!inc || !validInc(inc, h.delta)) return null;
  const d = h.delta;
  switch (o.op) {
    case 'buy': {
      if (d.draft || !TRACKS.includes(o.track) || (o.count !== 'max' && (!Number.isSafeInteger(o.count) || o.count < 1))) return null;
      const q = quote(inc, d.athlete.economy.cashCents, o.track, o.count);
      if (q.count < 1 || (o.count !== 'max' && q.count !== o.count)) return null;
      const paid = ledgerMove(d, q.cost, 'v02-' + o.track + '-' + q.count, true);
      if (paid === d) return null;
      return { ...h, delta: paid, inc: { ...inc, local: { ...inc.local, [o.track]: inc.local[o.track] + q.count }, spentCents: inc.spentCents + q.cost,
        last: { kind: 'buy', track: o.track, count: q.count, cost: q.cost, level: q.afterLevel } } };
    }
    case 'move': {
      const cost = moveQuote(inc);
      if (d.draft || cost === null || cost > d.athlete.economy.cashCents) return null;
      const paid = ledgerMove(d, cost, 'v02-move-' + (inc.tier + 1), true);
      if (paid === d) return null;
      return { ...h, delta: paid, inc: { ...inc, tier: inc.tier + 1,
        local: { power: 0, agility: 0, control: 0, endurance: 0, computer: 0 }, spentCents: inc.spentCents + cost, last: { kind: 'move', tier: inc.tier + 1, cost } } };
    }
    case 'content':
      return inc.content || contentBlocked(h) ? null : { ...h, inc: { ...inc, content: { remainingMs: configOf(inc).contentMs } } };
    case 'cancel-content':
      return inc.content ? { ...h, inc: { ...inc, content: null } } : null;
    case 'collect': {
      if (inc.bankCents < 1) return null;
      const paid = ledgerMove(d, inc.bankCents, 'v02-collect', false);
      if (paid === d) return null;
      return { ...h, delta: paid, inc: { ...inc, bankCents: 0, last: { kind: 'collect', cents: inc.bankCents } } };
    }
  }
}
