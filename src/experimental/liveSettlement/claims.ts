/**
 * Atomic exactly-once claim ledger.
 *
 * The decision "this match owns this career slot" is made by ONE atomic transaction, not by a read-then-write
 * revision recheck (two tabs that both pass a recheck before either writes both win). Backends:
 *  - IndexedDB: a readwrite transaction on one object store. The IndexedDB spec serialises overlapping readwrite
 *    transactions across tabs of an origin, so get-then-put inside one transaction is atomic without Web Locks.
 *  - Memory: synchronous body per call, used by unit tests and as a model.
 * Web Locks, when present, is an additional serialiser for the apply step; correctness never depends on it.
 *
 * Protocol (outbox style):  claim -> apply (idempotent, keyed by matchId) -> markApplied.
 * A crash between claim and markApplied leaves state 'claimed'; recovery takes a short lease so exactly one tab re-applies.
 */
export type ClaimState = 'claimed' | 'recovering' | 'applied' | 'superseded' | 'orphaned';
/** Terminal states: 'applied' (career holds the receipt), 'superseded' (another writer consumed the slot), 'orphaned' (career identity gone or reset). */
export type FinalState = 'applied' | 'superseded' | 'orphaned';
export interface ClaimRow { slot: string; matchId: string; outcomeDigest: string; state: ClaimState; owner?: string; leaseAt?: number; at: number }
export type ClaimResult =
  | { outcome: 'won'; row: ClaimRow }
  | { outcome: 'duplicate'; row: ClaimRow }   // the same match already owns the slot
  | { outcome: 'conflict'; row: ClaimRow };   // a DIFFERENT match owns the slot: this one lost

export interface ClaimBackend {
  /** The claim carries the claimer's lease: a fresh claim cannot be taken over by recovery until the lease is stale. */
  claim(slot: string, matchId: string, outcomeDigest: string, at: number, owner: string): Promise<ClaimResult>;
  finish(slot: string, matchId: string, state: FinalState): Promise<boolean>;
  /** Take the right to (re)apply. Unfinished claims need a stale lease; `includeApplied` lets reconciliation reopen a claim whose receipt is missing. */
  takeRecovery(slot: string, owner: string, now: number, ttlMs: number, includeApplied?: boolean): Promise<ClaimRow | undefined>;
  get(slot: string): Promise<ClaimRow | undefined>;
  list(): Promise<ClaimRow[]>;
}

function decide(existing: ClaimRow | undefined, slot: string, matchId: string, digest: string, at: number, owner: string): { next?: ClaimRow; result: ClaimResult } {
  if (!existing) { const row: ClaimRow = { slot, matchId, outcomeDigest: digest, state: 'claimed', owner, leaseAt: at, at }; return { next: row, result: { outcome: 'won', row } }; }
  return { result: { outcome: existing.matchId === matchId ? 'duplicate' : 'conflict', row: existing } };
}
function recover(row: ClaimRow | undefined, owner: string, now: number, ttlMs: number, includeApplied: boolean): ClaimRow | undefined {
  if (!row || row.state === 'superseded' || row.state === 'orphaned') return undefined;
  if (row.state === 'applied') return includeApplied ? { ...row, state: 'recovering', owner, leaseAt: now } : undefined;
  if (row.leaseAt !== undefined && now - row.leaseAt <= ttlMs) return undefined;
  return { ...row, state: 'recovering', owner, leaseAt: now };
}

export class MemoryClaims implements ClaimBackend {
  private rows = new Map<string, ClaimRow>();
  async claim(slot: string, matchId: string, digest: string, at: number, owner: string): Promise<ClaimResult> {
    const { next, result } = decide(this.rows.get(slot), slot, matchId, digest, at, owner);
    if (next) this.rows.set(slot, next);
    return result;
  }
  async finish(slot: string, matchId: string, state: FinalState): Promise<boolean> {
    const row = this.rows.get(slot);
    if (!row || row.matchId !== matchId) return false;
    this.rows.set(slot, { ...row, state });
    return true;
  }
  async takeRecovery(slot: string, owner: string, now: number, ttlMs: number, includeApplied = false) {
    const next = recover(this.rows.get(slot), owner, now, ttlMs, includeApplied);
    if (next) this.rows.set(slot, next);
    return next;
  }
  async get(slot: string) { return this.rows.get(slot); }
  async list() { return [...this.rows.values()]; }
}

const STORE = 'claims';
export class IdbClaims implements ClaimBackend {
  private db: Promise<IDBDatabase> | undefined;
  constructor(private readonly name = 'padel_live_settlement_v1', private readonly factory: IDBFactory = indexedDB) {}
  private open(): Promise<IDBDatabase> {
    return this.db ??= new Promise((resolve, reject) => {
      const req = this.factory.open(this.name, 1);
      req.onupgradeneeded = () => { req.result.createObjectStore(STORE, { keyPath: 'slot' }); };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  /** Runs `body` inside one readwrite transaction and resolves with its value only after the transaction COMMITS. */
  private async txn<T>(body: (store: IDBObjectStore, done: (value: T) => void) => void): Promise<T> {
    const db = await this.open();
    return new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      let value: T;
      tx.oncomplete = () => resolve(value);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error ?? new Error('aborted'));
      body(tx.objectStore(STORE), v => { value = v; });
    });
  }
  claim(slot: string, matchId: string, digest: string, at: number, owner: string) {
    return this.txn<ClaimResult>((store, done) => {
      store.get(slot).onsuccess = ev => {
        const { next, result } = decide((ev.target as IDBRequest<ClaimRow | undefined>).result, slot, matchId, digest, at, owner);
        if (next) store.put(next);
        done(result);
      };
    });
  }
  finish(slot: string, matchId: string, state: FinalState) {
    return this.txn<boolean>((store, done) => {
      store.get(slot).onsuccess = ev => {
        const row = (ev.target as IDBRequest<ClaimRow | undefined>).result;
        if (!row || row.matchId !== matchId) { done(false); return; }
        store.put({ ...row, state });
        done(true);
      };
    });
  }
  takeRecovery(slot: string, owner: string, now: number, ttlMs: number, includeApplied = false) {
    return this.txn<ClaimRow | undefined>((store, done) => {
      store.get(slot).onsuccess = ev => {
        const next = recover((ev.target as IDBRequest<ClaimRow | undefined>).result, owner, now, ttlMs, includeApplied);
        if (next) store.put(next);
        done(next);
      };
    });
  }
  async get(slot: string) {
    const db = await this.open();
    return new Promise<ClaimRow | undefined>((resolve, reject) => { const r = db.transaction(STORE).objectStore(STORE).get(slot); r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error); });
  }
  async list() {
    const db = await this.open();
    return new Promise<ClaimRow[]>((resolve, reject) => { const r = db.transaction(STORE).objectStore(STORE).getAll(); r.onsuccess = () => resolve(r.result as ClaimRow[]); r.onerror = () => reject(r.error); });
  }
}

/** Optional serialiser. Falls back to a pass-through when Web Locks is missing; callers must not rely on it. */
export interface LockProvider { run<T>(name: string, fn: () => Promise<T>): Promise<T>; readonly kind: 'web-locks' | 'none' }
type NavLike = { locks?: { request: (name: string, cb: () => Promise<unknown>) => Promise<unknown> } };
/** Pass `null` to force the no-locks path (explicit `undefined` would select the default navigator). */
export function webLocksOrNone(nav: NavLike | null = typeof navigator === 'undefined' ? null : navigator as unknown as NavLike): LockProvider {
  const locks = nav?.locks;
  if (!locks || typeof locks.request !== 'function') return { kind: 'none', run: (_n, fn) => fn() };
  return { kind: 'web-locks', run: <T,>(name: string, fn: () => Promise<T>) => locks.request('padel-live-settle:' + name, fn) as Promise<T> };
}
