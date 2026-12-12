import type { LiveMatchRecord, LiveOutcome } from './record';

/**
 * Career application protocol (isolated model; persistent rewards remain HOLD).
 *
 * Why this exists: the claim ledger lives in IndexedDB, the career save in localStorage, and legacy Auto writers take no
 * lock. No JavaScript mechanism makes a read-modify-write of localStorage atomic against a non-cooperating writer in
 * another process. So the career write is made DURABLY IDEMPOTENT and SELF-VERIFYING instead:
 *   1. identity check (a reset or different career never receives the outcome),
 *   2. receipt check by `matchId` (re-apply is a no-op),
 *   3. the same slot guard the real engine uses: `matchSeq + 1 === setup.seq` (a slot consumed by Auto or anything else
 *      is SUPERSEDED, never double-settled),
 *   4. ONE synchronous setItem carrying the receipt and the sequence advance together,
 *   5. read-back verification; a write lost to a concurrent stale writer is retried against fresh state,
 *   6. reconciliation later re-checks claims whose receipt is missing.
 * The production save would need `matchSeq` (exists) plus a receipt list written in the same setItem; that is a later,
 * separately authorised change. This model proves the protocol and its failure semantics, not a production write.
 */
export interface LedgerEntry { source: 'live' | 'auto'; matchId: string; seq: number }
export interface CareerSave { identity: string; revision: number; matchSeq: number; ledger: LedgerEntry[] }
export interface CareerStore { read(): CareerSave | null; write(next: CareerSave): void }
export type ApplyResult = 'applied' | 'already' | 'superseded' | 'orphaned' | 'retry';

export const careerIdentityOf = (setupSeed: string) => setupSeed.split(':delta:')[0] ?? setupSeed;
export const slotSeqOf = (record: LiveMatchRecord) => record.setup.seq;

export class KvCareerStore implements CareerStore {
  constructor(private readonly kv: Pick<Storage, 'getItem' | 'setItem'>, private readonly key: string) {}
  read(): CareerSave | null {
    try {
      const raw = this.kv.getItem(this.key);
      if (!raw) return null;
      const v = JSON.parse(raw) as CareerSave;
      return typeof v?.identity === 'string' && Number.isInteger(v.matchSeq) && Number.isInteger(v.revision) && Array.isArray(v.ledger) ? v : null;
    } catch { return null; }
  }
  write(next: CareerSave): void { this.kv.setItem(this.key, JSON.stringify(next)); }
}

/** What the legacy Auto path does to the same save: same slot guard, no lock, no knowledge of live receipts. */
export function legacyAutoSettle(store: CareerStore, slotSeq: number, tag = 'auto'): boolean {
  const cur = store.read();
  if (!cur || cur.matchSeq + 1 !== slotSeq) return false;
  store.write({ ...cur, revision: cur.revision + 1, matchSeq: slotSeq, ledger: [...cur.ledger, { source: 'auto', matchId: tag + ':' + slotSeq, seq: slotSeq }] });
  return true;
}

export function applyLiveOutcome(store: CareerStore, record: LiveMatchRecord, _outcome: LiveOutcome, maxAttempts = 3): ApplyResult {
  const seq = slotSeqOf(record);
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const cur = store.read();
    if (!cur || cur.identity !== careerIdentityOf(record.slot)) return 'orphaned';
    if (cur.ledger.some(e => e.matchId === record.matchId)) return 'already';
    if (cur.matchSeq + 1 !== seq) return 'superseded';
    // Rewards are disabled in this branch: the entry records the settlement, it grants nothing.
    store.write({ ...cur, revision: cur.revision + 1, matchSeq: seq, ledger: [...cur.ledger, { source: 'live', matchId: record.matchId, seq }] });
    const back = store.read();
    if (back?.ledger.some(e => e.matchId === record.matchId)) return 'applied';
  }
  return 'retry';
}

/** Receipt present for this match? Used by reconciliation without needing the record. */
export const hasReceipt = (store: CareerStore, matchId: string) => store.read()?.ledger.some(e => e.matchId === matchId) ?? false;

/** The live application as a pure payload mutation, for the shared authority (runs inside its transaction). */
export function liveMutation(record: LiveMatchRecord): (payload: string) => { payload: string } | { reject: 'superseded' | 'already' } {
  return payload => {
    let cur: CareerSave;
    try { cur = JSON.parse(payload) as CareerSave; } catch { return { reject: 'superseded' }; }
    if (cur.identity !== careerIdentityOf(record.slot)) return { reject: 'superseded' };
    if (cur.ledger.some(e => e.matchId === record.matchId)) return { reject: 'already' };
    if (cur.matchSeq + 1 !== slotSeqOf(record)) return { reject: 'superseded' };
    return { payload: JSON.stringify({ ...cur, revision: cur.revision + 1, matchSeq: slotSeqOf(record), ledger: [...cur.ledger, { source: 'live', matchId: record.matchId, seq: slotSeqOf(record) }] }) };
  };
}
