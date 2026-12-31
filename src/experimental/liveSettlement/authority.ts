import type { ClaimRow } from './claims';

/**
 * Shared career-write authority (smallest safe design, isolated model).
 *
 * Problem (P0): the career save is a localStorage string that Auto, live settlement and other mutations all rewrite whole,
 * from in-memory copies, with no lock. A stale tab can overwrite a newer settlement; a revision RE-READ cannot prevent that
 * because the lost update happens between the read and the write, in another process.
 *
 * Design: ONE IndexedDB database is the authority; localStorage stays the materialised copy that legacy readers use.
 *  - `career` store: { careerId, rev, payload }. `payload` is the opaque save string exactly as today.
 *  - `claims` store: the settlement claim ledger, in the SAME database, so a live settlement is ONE transaction that checks the
 *    claim, checks the career guard, writes the new career and marks the claim applied. No two-phase gap, no crash window.
 *  - Every writer commits with `expectedRev`. A stale writer FAILS CLOSED (`stale`) and must reload; it never overwrites.
 *  - `syncMirror` copies the authoritative payload to localStorage (idempotent). A crash after commit, or a non-adopting
 *    writer clobbering the copy, is repaired from the authority at the next load, focus or storage event.
 * IndexedDB serialises overlapping readwrite transactions across tabs of an origin, so this needs neither Web Locks nor a
 * storage migration of the save format.
 */
export interface CareerRow { careerId: string; rev: number; payload: string }
type StoredCareer = CareerRow & { retired?: true };
type ResetResult = 'reset' | 'stale' | 'missing' | 'generation_conflict';
export type AuthorityIssue = 'blocked' | 'version' | 'unavailable';
class AuthorityError extends Error {
  constructor(readonly issue: AuthorityIssue) { super(issue); }
}
function authorityIssue(error: unknown): AuthorityIssue {
  if (error instanceof AuthorityError) return error.issue;
  return error instanceof DOMException && error.name === 'VersionError' ? 'version' : 'unavailable';
}
export type CommitResult = { ok: true; rev: number } | { ok: false; reason: 'stale' | 'missing'; currentRev: number | null };

export type Mutation = { payload: string } | { reject: 'superseded' | 'already' };
export interface SettleArgs { careerId: string; slot: string; matchId: string; outcomeDigest: string; owner: string; at: number; accepts?: (payload: string) => boolean; mutate: (payload: string) => Mutation }
export type AtomicResult =
  | { status: 'applied'; rev: number }
  | { status: 'duplicate'; row: ClaimRow }
  | { status: 'conflict'; row: ClaimRow }
  | { status: 'superseded' }
  | { status: 'orphaned' }
  | { status: 'missing' };

export function commitDecision(row: CareerRow | undefined, expectedRev: number, payload: string, careerId: string): { next?: CareerRow; result: CommitResult } {
  if (!row) return { result: { ok: false, reason: 'missing', currentRev: null } };
  if (row.rev !== expectedRev) return { result: { ok: false, reason: 'stale', currentRev: row.rev } };
  const next = { careerId, rev: row.rev + 1, payload };
  return { next, result: { ok: true, rev: next.rev } };
}

export function settleDecision(claim: ClaimRow | undefined, career: CareerRow | undefined, a: SettleArgs): { claim?: ClaimRow; career?: CareerRow; result: AtomicResult } {
  if (!career) return { result: { status: 'missing' } };
  if (a.accepts && !a.accepts(career.payload)) return { result: { status: 'orphaned' } };
  // A v1 orphaned claim never committed a mutation. It can be attempted after recovery.
  if (claim && claim.state !== 'orphaned') return { result: claim.matchId === a.matchId ? { status: 'duplicate', row: claim } : { status: 'conflict', row: claim } };
  const base: ClaimRow = { slot: a.slot, matchId: a.matchId, outcomeDigest: a.outcomeDigest, state: 'claimed', owner: a.owner, leaseAt: a.at, at: a.at };
  const m = a.mutate(career.payload);
  if ('reject' in m) {
    return m.reject === 'already'
      ? { claim: { ...base, state: 'applied' }, result: { status: 'applied', rev: career.rev } }
      : { claim: { ...base, state: 'superseded' }, result: { status: 'superseded' } };
  }
  const next: CareerRow = { careerId: a.careerId, rev: career.rev + 1, payload: m.payload };
  return { claim: { ...base, state: 'applied' }, career: next, result: { status: 'applied', rev: next.rev } };
}

type AdoptionGuard = Readonly<{
  /** For a dedicated single-career database only. A remaining settlement means
   * missing progress, not first launch. Never use the ledger as a backup. */
  rejectIfLedgerExists:true;
}>;

export interface CareerAuthority {
  read(careerId: string): Promise<CareerRow | undefined>;
  /** Create the authority row from an existing save, once. Returns the row (existing or new). */
  adopt(careerId: string, payload: string, guard?:AdoptionGuard): Promise<CareerRow>;
  commit(careerId: string, expectedRev: number, payload: string): Promise<CommitResult>;
  settle(args: SettleArgs): Promise<AtomicResult>;
  claim(slot: string): Promise<ClaimRow | undefined>;
  /** The player's own replacement of the whole career, in one transaction. The settlement ledger belongs to the replaced career
   * (the restored one plays the same set numbers again), so it is cleared with it. `keep` holds what was replaced.
   * An identical payload is not a replacement: retain ledger and earlier undo while fencing stale tabs. */
  restore(args: RestoreArgs): Promise<CommitResult>;
}
export interface RestoreArgs { careerId: string; /** null: there was no row. */ expectedRev: number | null; payload: string; keep?: { careerId: string; payload: string } }

function active(row: StoredCareer | undefined): CareerRow | undefined {
  return row?.retired ? undefined : row;
}

function resetDecision(old: StoredCareer | undefined, target: StoredCareer | undefined, expectedRev: number, nextId: string, payload: string): { result: ResetResult; rows?: StoredCareer[] } {
  if (!old || old.retired) return { result: 'missing' };
  if (old.rev !== expectedRev) return { result: 'stale' };
  if (target) return { result: 'generation_conflict' };
  return { result: 'reset', rows: [{ ...old, retired: true }, { careerId: nextId, rev: 1, payload }] };
}

function restoreDecision(cur: StoredCareer | undefined, a: RestoreArgs): { rows?: CareerRow[]; clearClaims?: boolean; result: CommitResult } {
  if ((cur?.rev ?? null) !== a.expectedRev) return { result: { ok: false, reason: 'stale', currentRev: cur?.rev ?? null } };
  const rev = (cur?.rev ?? 0) + 1;
  // Re-importing exactly the current save is not a replacement. Keep the player's
  // earlier undo copy and settlement ledger, but still fence stale tabs by revision.
  const replacing = cur?.payload !== a.payload;
  return { rows: [{ careerId: a.careerId, rev, payload: a.payload }, ...(replacing && a.keep ? [{ careerId: a.keep.careerId, rev: 1, payload: a.keep.payload }] : [])], clearClaims: replacing, result: { ok: true, rev } };
}

export class MemoryAuthority implements CareerAuthority {
  private careers = new Map<string, StoredCareer>();
  private claims = new Map<string, ClaimRow>();
  async read(id: string) { return active(this.careers.get(id)); }
  async adopt(id:string,payload:string,guard?:AdoptionGuard) {
    const cur=this.careers.get(id);
    if (cur?.retired) throw new AuthorityError('unavailable');
    if (cur) return cur;
    if (guard?.rejectIfLedgerExists && this.claims.size) throw new AuthorityError('unavailable');
    const row={careerId:id,rev:1,payload};
    this.careers.set(id,row);
    return row;
  }
  async commit(id: string, expectedRev: number, payload: string) { const { next, result } = commitDecision(active(this.careers.get(id)), expectedRev, payload, id); if (next) this.careers.set(id, next); return result; }
  async settle(a: SettleArgs) {
    const current = this.careers.get(a.careerId);
    if (current?.retired) return { status: 'orphaned' } as const;
    const { claim, career, result } = settleDecision(this.claims.get(a.slot), current, a);
    if (claim) this.claims.set(a.slot, claim);
    if (career) this.careers.set(a.careerId, career);
    return result;
  }
  async claim(slot: string) { return this.claims.get(slot); }
  async restore(a: RestoreArgs) {
    const { rows, result, clearClaims } = restoreDecision(this.careers.get(a.careerId), a);
    if (rows) { if (clearClaims) this.claims.clear(); for (const row of rows) this.careers.set(row.careerId, row); }
    return result;
  }
  async resetCareer(id: string, rev: number, nextId: string, payload: string): Promise<ResetResult> {
    const decision = resetDecision(this.careers.get(id), this.careers.get(nextId), rev, nextId, payload);
    for (const row of decision.rows ?? []) this.careers.set(row.careerId, row);
    return decision.result;
  }
}

type Store = 'career' | 'claims';

export class IdbAuthority implements CareerAuthority {
  private db: Promise<IDBDatabase> | undefined;
  constructor(private readonly name = 'padel_career_authority_v1', private readonly factory: IDBFactory = indexedDB) {}
  private open(): Promise<IDBDatabase> {
    if (this.db) return this.db;
    const opening = new Promise<IDBDatabase>((resolve, reject) => {
      const req = this.factory.open(this.name, 1);
      let blocked = false;
      req.onupgradeneeded = () => {
        if (blocked) { req.transaction?.abort(); return; }
        req.result.createObjectStore('career', { keyPath: 'careerId' });
        req.result.createObjectStore('claims', { keyPath: 'slot' });
      };
      req.onblocked = () => { blocked = true; reject(new AuthorityError('blocked')); };
      req.onsuccess = () => {
        const db = req.result;
        if (blocked) { db.close(); return; }
        const release = () => { if (this.db === opening) this.db = undefined; };
        db.onclose = release;
        db.onversionchange = () => { release(); db.close(); };
        resolve(db);
      };
      req.onerror = () => reject(req.error);
    });
    this.db = opening;
    void opening.catch(() => { if (this.db === opening) this.db = undefined; });
    return opening;
  }
  private async transaction(stores: Store[], mode: IDBTransactionMode): Promise<IDBTransaction> {
    const opening = this.open();
    const db = await opening;
    try { return db.transaction(stores, mode); }
    catch (error) {
      // Only retry when opening the transaction failed. The body has never run.
      if (!(error instanceof DOMException) || error.name !== 'InvalidStateError') throw error;
      if (this.db === opening) this.db = undefined;
      return (await this.open()).transaction(stores, mode);
    }
  }
  private async txn<T>(stores: Store[], body: (s: Record<Store, IDBObjectStore>, done: (v: T) => void) => void, mode: IDBTransactionMode = 'readwrite'): Promise<T> {
    const tx = await this.transaction(stores, mode);
    return new Promise<T>((resolve, reject) => {
      let value: T;
      tx.oncomplete = () => resolve(value);
      tx.onabort = () => reject(tx.error ?? new AuthorityError('unavailable'));
      try {
        body({ career: stores.includes('career') ? tx.objectStore('career') : undefined as never, claims: stores.includes('claims') ? tx.objectStore('claims') : undefined as never }, v => { value = v; });
      } catch (error) {
        // Rejecting the caller is insufficient: a synchronous failure after a
        // request was queued must roll that request back, not let it commit.
        try { tx.abort(); } catch { /* transaction already ended */ }
        reject(error);
      }
    });
  }
  private get<T>(store: IDBObjectStore, key: string, cb: (v: T | undefined) => void) {
    store.get(key).onsuccess = ev => {
      try { cb((ev.target as IDBRequest<T | undefined>).result); }
      catch { store.transaction.abort(); }
    };
  }
  read(id: string) { return this.txn<CareerRow | undefined>(['career'], (s, done) => this.get<StoredCareer>(s.career, id, v => done(active(v))), 'readonly'); }
  adopt(id:string,payload:string,guard?:AdoptionGuard) {
    // Read the missing slot and surviving ledger in the same transaction as
    // creation, so competing opens cannot slip between the check and write.
    const guarded=guard?.rejectIfLedgerExists===true;
    return this.txn<CareerRow>(guarded?['career','claims']:['career'],(s,done)=>
      this.get<StoredCareer>(s.career,id,cur=>{
        if (cur?.retired) throw new AuthorityError('unavailable');
        if (cur) { done(cur); return; }
        const create=()=>{
          const row={careerId:id,rev:1,payload};
          s.career.put(row);
          done(row);
        };
        if (!guarded) { create(); return; }
        const cursor=s.claims.openKeyCursor();
        cursor.onsuccess=()=>{
          try {
            if(cursor.result) s.career.transaction.abort();
            else create();
          } catch { s.career.transaction.abort(); }
        };
      }));
  }
  commit(id: string, expectedRev: number, payload: string) {
    return this.txn<CommitResult>(['career'], (s, done) => this.get<StoredCareer>(s.career, id, cur => { const { next, result } = commitDecision(active(cur), expectedRev, payload, id); if (next) s.career.put(next); done(result); }));
  }
  settle(a: SettleArgs) {
    return this.txn<AtomicResult>(['career', 'claims'], (s, done) => this.get<ClaimRow>(s.claims, a.slot, claim => this.get<StoredCareer>(s.career, a.careerId, career => {
      if (career?.retired) { done({ status: 'orphaned' }); return; }
      const d = settleDecision(claim, career, a);
      if (d.claim) s.claims.put(d.claim);
      if (d.career) s.career.put(d.career);
      done(d.result);
    })));
  }
  claim(slot: string) {
    return this.txn<ClaimRow | undefined>(['claims'], (s, done) => this.get<ClaimRow>(s.claims, slot, done), 'readonly');
  }
  restore(a: RestoreArgs) {
    return this.txn<CommitResult>(['career', 'claims'], (s, done) => this.get<StoredCareer>(s.career, a.careerId, cur => {
      const { rows, result, clearClaims } = restoreDecision(cur, a);
      if (rows) { if (clearClaims) s.claims.clear(); for (const row of rows) s.career.put(row); }
      done(result);
    }));
  }
  async resetCareer(id: string, rev: number, nextId: string, payload: string): Promise<ResetResult | { error: AuthorityIssue }> {
    try {
      return await this.txn<ResetResult>(['career'], (s, done) => this.get<StoredCareer>(s.career, id, old => this.get<StoredCareer>(s.career, nextId, target => {
        const decision = resetDecision(old, target, rev, nextId, payload);
        for (const row of decision.rows ?? []) s.career.put(row);
        done(decision.result);
      })));
    } catch (error) { return { error: authorityIssue(error) }; }
  }
}

export type KVLike = Pick<Storage, 'getItem' | 'setItem'>;
export const authorityMirrorKey = (careerId: string) => 'acareer:' + careerId;
function mirrorIdentity(payload: string): unknown {
  try { return JSON.parse(payload)?.identity; } catch { return undefined; }
}

export type MirrorResult = 'same' | 'repaired' | 'unavailable' | 'write_failed' | 'identity_conflict' | { error: AuthorityIssue };

/** Repair only the mirror for this exact career generation. Foreign data is left available for recovery. */
export async function syncMirror(authority: CareerAuthority, careerId: string, kv: KVLike): Promise<MirrorResult> {
  let row: CareerRow | undefined;
  try { row = await authority.read(careerId); }
  catch (error) { return { error: authorityIssue(error) }; }
  if (!row) return 'unavailable';
  if (mirrorIdentity(row.payload) !== careerId) return 'identity_conflict';
  const key = authorityMirrorKey(careerId);
  try {
    const current = kv.getItem(key);
    if (current === row.payload) return 'same';
    if (current !== null && mirrorIdentity(current) !== careerId) return 'identity_conflict';
    kv.setItem(key, row.payload);
    return 'repaired';
  } catch { return 'write_failed'; }
}

type MutationResult =
  | { ok: true; rev: number; retries: number; mirror?: MirrorResult }
  | { ok: false; reason: 'rejected' | 'stale' | 'missing' | 'mutation_error'; retries: number }
  | { ok: false; reason: 'authority_error'; error: AuthorityIssue; retries: number };

/** Re-evaluate a stale semantic mutation against the fresh row. A committed mutation stays committed if mirroring fails. */
export async function mutateCareer(authority: CareerAuthority, careerId: string, mutate: (payload: string) => string | null, kv?: KVLike, attempts = 5): Promise<MutationResult> {
  let retries = 0;
  try {
    for (let i = 0; i < attempts; i += 1) {
      const row = await authority.read(careerId);
      if (!row) return { ok: false, reason: 'missing', retries };
      let next: string | null;
      try { next = mutate(row.payload); }
      catch { return { ok: false, reason: 'mutation_error', retries }; }
      if (next === null) return { ok: false, reason: 'rejected', retries };
      const res = await authority.commit(careerId, row.rev, next);
      if (res.ok) {
        const mirror = kv && await syncMirror(authority, careerId, kv);
        return { ok: true, rev: res.rev, retries, ...(mirror ? { mirror } : {}) };
      }
      if (res.reason === 'missing') return { ok: false, reason: 'missing', retries };
      retries += 1;
    }
  } catch (error) { return { ok: false, reason: 'authority_error', error: authorityIssue(error), retries }; }
  return { ok: false, reason: 'stale', retries };
}
