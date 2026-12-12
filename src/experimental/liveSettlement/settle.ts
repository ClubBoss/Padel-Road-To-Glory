import { type ClaimBackend, type ClaimRow, type LockProvider, webLocksOrNone } from './claims';
import { verifyLiveRecord, type LiveMatchRecord, type LiveOutcome, type RejectReason } from './record';

/**
 * Settlement orchestration. In THIS branch persistent live rewards are disabled: `apply` is supplied by the caller
 * (tests pass a recording stub) and nothing here imports or writes any career save.
 */
export const REWARDS_ENABLED = false as const;

export type SettleStatus =
  | { status: 'applied'; matchId: string }
  | { status: 'duplicate'; matchId: string; applied: boolean }       // same match already claimed; only the claim winner applies
  | { status: 'conflict'; matchId: string; winnerMatchId: string }   // a different match owns the slot: quarantine as superseded
  | { status: 'rejected'; reason: RejectReason; recoverable: boolean };

export interface SettleDeps {
  backend: ClaimBackend;
  /** Idempotent by `matchId`. In this branch it must not write real career rewards. */
  apply: (record: LiveMatchRecord, outcome: LiveOutcome) => Promise<void> | void;
  lock?: LockProvider;
  now?: () => number;
}

export async function settleLiveMatch(record: LiveMatchRecord, deps: SettleDeps): Promise<SettleStatus> {
  const verified = verifyLiveRecord(record);
  if (!verified.ok) return { status: 'rejected', reason: verified.reason, recoverable: verified.recoverable };
  const lock = deps.lock ?? webLocksOrNone();
  const now = deps.now ?? (() => Date.now());
  return lock.run(record.slot, async () => {
    const claim = await deps.backend.claim(record.slot, record.matchId, record.outcomeDigest, now());
    if (claim.outcome === 'conflict') return { status: 'conflict', matchId: record.matchId, winnerMatchId: claim.row.matchId } as const;
    if (claim.outcome === 'duplicate') return { status: 'duplicate', matchId: record.matchId, applied: claim.row.state === 'applied' } as const;
    await deps.apply(record, verified.outcome);
    await deps.backend.markApplied(record.slot, record.matchId);
    return { status: 'applied', matchId: record.matchId } as const;
  });
}

/** Startup recovery of claims left unfinished by a crash. Exactly one tab wins each lease. */
export async function recoverUnfinished(deps: SettleDeps & { owner: string; leaseMs?: number; load: (row: ClaimRow) => Promise<LiveMatchRecord | undefined> }): Promise<string[]> {
  const done: string[] = [];
  const now = deps.now ?? (() => Date.now());
  for (const row of await deps.backend.unfinished()) {
    const taken = await deps.backend.takeRecovery(row.slot, deps.owner, now(), deps.leaseMs ?? 15000);
    if (!taken) continue;
    const record = await deps.load(taken);
    const verified = record && record.matchId === taken.matchId ? verifyLiveRecord(record) : undefined;
    if (!record || !verified?.ok) continue;
    await deps.apply(record, verified.outcome);
    await deps.backend.markApplied(taken.slot, taken.matchId);
    done.push(taken.matchId);
  }
  return done;
}
