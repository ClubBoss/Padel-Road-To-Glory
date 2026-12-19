import { type ClaimBackend, type ClaimRow, type FinalState, type LockProvider, webLocksOrNone } from './claims';
import type { ApplyResult } from './career';
import { hasReceipt, type CareerStore } from './career';
import { careerIdentityOf, liveMutation } from './career';
import { syncMirror, type CareerAuthority, type KVLike, type SettleArgs } from './authority';
import { verifyLiveRecord, type LiveMatchRecord, type LiveOutcome, type RejectReason, type VerifyResult } from './record';

/**
 * Settlement orchestration. In THIS branch persistent live rewards are disabled: the career application only records a
 * receipt (see career.ts) and nothing here imports or writes a real career save.
 */
export const REWARDS_ENABLED = false as const;

export type SettleStatus =
  | { status: 'applied'; matchId: string }
  | { status: 'duplicate'; matchId: string; applied: boolean }       // same match already claimed; only the claim winner applies
  | { status: 'conflict'; matchId: string; winnerMatchId: string }   // a different match owns the slot: quarantine as superseded
  | { status: 'superseded'; matchId: string }                        // the career slot was consumed by another writer (legacy Auto or a reset)
  | { status: 'orphaned'; matchId: string }                          // the career identity is gone
  | { status: 'pending'; matchId: string; reason: 'retry' | 'error' | 'authority_missing' } // pending recovery or retry
  | { status: 'rejected'; reason: RejectReason; recoverable: boolean };

export interface SettleDeps {
  backend: ClaimBackend;
  /** Idempotent by `matchId`. Returns the career-application result. */
  apply: (record: LiveMatchRecord, outcome: LiveOutcome) => Promise<ApplyResult> | ApplyResult;
  lock?: LockProvider;
  now?: () => number;
  owner?: string;
}

const FINAL: Partial<Record<ApplyResult, FinalState>> = { applied: 'applied', already: 'applied', superseded: 'superseded', orphaned: 'orphaned' };
let counter = 0;
const newOwner = () => 'o' + Date.now().toString(36) + (counter += 1).toString(36) + Math.random().toString(36).slice(2, 6);

async function resolveApply(deps: SettleDeps, record: LiveMatchRecord, outcome: LiveOutcome): Promise<SettleStatus> {
  let result: ApplyResult;
  try { result = await deps.apply(record, outcome); } catch { return { status: 'pending', matchId: record.matchId, reason: 'error' }; }
  const final = FINAL[result];
  if (!final) return { status: 'pending', matchId: record.matchId, reason: 'retry' };
  try { await deps.backend.finish(record.slot, record.matchId, final); } catch { return { status: 'pending', matchId: record.matchId, reason: 'error' }; }
  return result === 'superseded' ? { status: 'superseded', matchId: record.matchId } : result === 'orphaned' ? { status: 'orphaned', matchId: record.matchId } : { status: 'applied', matchId: record.matchId };
}

export async function settleLiveMatch(record: LiveMatchRecord, deps: SettleDeps): Promise<SettleStatus> {
  const verified = verifyLiveRecord(record);
  if (!verified.ok) return { status: 'rejected', reason: verified.reason, recoverable: verified.recoverable };
  const lock = deps.lock ?? webLocksOrNone();
  const now = deps.now ?? (() => Date.now());
  const owner = deps.owner ?? newOwner();
  return lock.run(record.slot, async () => {
    let claim;
    try { claim = await deps.backend.claim(record.slot, record.matchId, record.outcomeDigest, now(), owner); } catch { return { status: 'pending', matchId: record.matchId, reason: 'error' } as const; }
    if (claim.outcome === 'conflict') return { status: 'conflict', matchId: record.matchId, winnerMatchId: claim.row.matchId } as const;
    if (claim.outcome === 'duplicate') return { status: 'duplicate', matchId: record.matchId, applied: claim.row.state === 'applied' } as const;
    return resolveApply(deps, record, verified.outcome);
  });
}

export interface ReconcileDeps extends SettleDeps {
  owner: string;
  career: CareerStore;
  leaseMs?: number;
  load: (row: ClaimRow) => Promise<LiveMatchRecord | undefined>;
}
/**
 * Startup reconciliation. Finishes claims left unfinished by a crash (stale lease only) and reopens 'applied' claims whose
 * receipt is missing from the career (a lost update from a non-cooperating writer). Exactly one caller wins each lease.
 * A claim whose slot was consumed by someone else ends 'superseded' instead of being applied a second time.
 */
export async function reconcile(deps: ReconcileDeps): Promise<{ finished: string[]; superseded: string[]; skipped: number }> {
  const out = { finished: [] as string[], superseded: [] as string[], skipped: 0 };
  const now = deps.now ?? (() => Date.now());
  for (const row of await deps.backend.list()) {
    if (row.state === 'superseded' || row.state === 'orphaned') continue;
    if (row.state === 'applied' && hasReceipt(deps.career, row.matchId)) continue;
    const taken = await deps.backend.takeRecovery(row.slot, deps.owner, now(), deps.leaseMs ?? 15000, true);
    if (!taken) { out.skipped += 1; continue; }
    const record = await deps.load(taken);
    const verified = record && record.matchId === taken.matchId ? verifyLiveRecord(record) : undefined;
    if (!record || !verified?.ok) { out.skipped += 1; continue; }
    const res = await resolveApply(deps, record, verified.outcome);
    if (res.status === 'applied') out.finished.push(taken.matchId);
    else if (res.status === 'superseded') out.superseded.push(taken.matchId);
    else out.skipped += 1;
  }
  return out;
}

/**
 * Atomic live settlement through the shared career-write authority: ONE transaction checks the claim, checks the career guard,
 * writes the career and marks the claim applied. There is no claimed-but-not-applied window and no lost update: a stale
 * writer elsewhere fails closed at the authority, and a non-adopting writer that clobbers the localStorage copy is repaired
 * from the authority by `syncMirror`. `applied` is final, not provisional.
 */
export async function settleLiveAtomic(record: LiveMatchRecord, authority: CareerAuthority, opts: { owner?: string; now?: () => number; kv?: KVLike; mutate?: (record: LiveMatchRecord, outcome: LiveOutcome, points: Extract<VerifyResult, {ok:true}>['points']) => SettleArgs['mutate']; careerId?: string; accepts?: SettleArgs['accepts'] } = {}): Promise<SettleStatus> {
  const verified = verifyLiveRecord(record);
  if (!verified.ok) return { status: 'rejected', reason: verified.reason, recoverable: verified.recoverable };
  let res;
  try {
    res = await authority.settle({ careerId: opts.careerId ?? careerIdentityOf(record.slot), slot: record.slot, matchId: record.matchId, outcomeDigest: record.outcomeDigest,
      owner: opts.owner ?? newOwner(), at: (opts.now ?? Date.now)(), mutate: opts.mutate?.(record, verified.outcome, verified.points) ?? liveMutation(record), accepts: opts.accepts });
  } catch { return { status: 'pending', matchId: record.matchId, reason: 'error' }; }
  if (opts.kv && (res.status === 'applied' || res.status === 'duplicate')) await syncMirror(authority, opts.careerId ?? careerIdentityOf(record.slot), opts.kv);
  switch (res.status) {
    case 'applied': return { status: 'applied', matchId: record.matchId };
    case 'duplicate': return { status: 'duplicate', matchId: record.matchId, applied: res.row.state === 'applied' };
    case 'conflict': return { status: 'conflict', matchId: record.matchId, winnerMatchId: res.row.matchId };
    case 'superseded': return { status: 'superseded', matchId: record.matchId };
    case 'orphaned': return { status: 'orphaned', matchId: record.matchId };
    case 'missing': return { status: 'pending', matchId: record.matchId, reason: 'authority_missing' };
  }
}
