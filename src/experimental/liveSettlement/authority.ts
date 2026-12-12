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
export type CommitResult = { ok: true; rev: number } | { ok: false; reason: 'stale' | 'missing'; currentRev: number | null };

export type Mutation = { payload: string } | { reject: 'superseded' | 'already' };
export interface SettleArgs { careerId: string; slot: string; matchId: string; outcomeDigest: string; owner: string; at: number; mutate: (payload: string) => Mutation }
export type AtomicResult =
  | { status: 'applied'; rev: number }
  | { status: 'duplicate'; row: ClaimRow }
  | { status: 'conflict'; row: ClaimRow }
  | { status: 'superseded' }
  | { status: 'orphaned' };

export function commitDecision(row: CareerRow | undefined, expectedRev: number, payload: string, careerId: string): { next?: CareerRow; result: CommitResult } {
  if (!row) return { result: { ok: false, reason: 'missing', currentRev: null } };
  if (row.rev !== expectedRev) return { result: { ok: false, reason: 'stale', currentRev: row.rev } };
  const next = { careerId, rev: row.rev + 1, payload };
  return { next, result: { ok: true, rev: next.rev } };
}

export function settleDecision(claim: ClaimRow | undefined, career: CareerRow | undefined, a: SettleArgs): { claim?: ClaimRow; career?: CareerRow; result: AtomicResult } {
  if (claim) return { result: claim.matchId === a.matchId ? { status: 'duplicate', row: claim } : { status: 'conflict', row: claim } };
  const base: ClaimRow = { slot: a.slot, matchId: a.matchId, outcomeDigest: a.outcomeDigest, state: 'claimed', owner: a.owner, leaseAt: a.at, at: a.at };
  if (!career) return { claim: { ...base, state: 'orphaned' }, result: { status: 'orphaned' } };
  const m = a.mutate(career.payload);
  if ('reject' in m) {
    return m.reject === 'already'
      ? { claim: { ...base, state: 'applied' }, result: { status: 'applied', rev: career.rev } }
      : { claim: { ...base, state: 'superseded' }, result: { status: 'superseded' } };
  }
  const next: CareerRow = { careerId: a.careerId, rev: career.rev + 1, payload: m.payload };
  return { claim: { ...base, state: 'applied' }, career: next, result: { status: 'applied', rev: next.rev } };
}

export interface CareerAuthority {
  read(careerId: string): Promise<CareerRow | undefined>;
  /** Create the authority row from an existing save, once. Returns the row (existing or new). */
  adopt(careerId: string, payload: string): Promise<CareerRow>;
  commit(careerId: string, expectedRev: number, payload: string): Promise<CommitResult>;
  settle(args: SettleArgs): Promise<AtomicResult>;
  claim(slot: string): Promise<ClaimRow | undefined>;
}

export class MemoryAuthority implements CareerAuthority {
  private careers = new Map<string, CareerRow>();
  private claims = new Map<string, ClaimRow>();
  async read(id: string) { return this.careers.get(id); }
  async adopt(id: string, payload: string) { const cur = this.careers.get(id); if (cur) return cur; const row = { careerId: id, rev: 1, payload }; this.careers.set(id, row); return row; }
  async commit(id: string, expectedRev: number, payload: string) { const { next, result } = commitDecision(this.careers.get(id), expectedRev, payload, id); if (next) this.careers.set(id, next); return result; }
  async settle(a: SettleArgs) {
    const { claim, career, result } = settleDecision(this.claims.get(a.slot), this.careers.get(a.careerId), a);
    if (claim) this.claims.set(a.slot, claim);
    if (career) this.careers.set(a.careerId, career);
    return result;
  }
  async claim(slot: string) { return this.claims.get(slot); }
}

export class IdbAuthority implements CareerAuthority {
  private db: Promise<IDBDatabase> | undefined;
  constructor(private readonly name = 'padel_career_authority_v1', private readonly factory: IDBFactory = indexedDB) {}
  private open(): Promise<IDBDatabase> {
    return this.db ??= new Promise((resolve, reject) => {
      const req = this.factory.open(this.name, 1);
      req.onupgradeneeded = () => { req.result.createObjectStore('career', { keyPath: 'careerId' }); req.result.createObjectStore('claims', { keyPath: 'slot' }); };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  private async txn<T>(stores: ('career' | 'claims')[], body: (s: Record<'career' | 'claims', IDBObjectStore>, done: (v: T) => void) => void): Promise<T> {
    const db = await this.open();
    return new Promise<T>((resolve, reject) => {
      const tx = db.transaction(stores, 'readwrite');
      let value: T;
      tx.oncomplete = () => resolve(value);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error ?? new Error('aborted'));
      body({ career: stores.includes('career') ? tx.objectStore('career') : undefined as never, claims: stores.includes('claims') ? tx.objectStore('claims') : undefined as never }, v => { value = v; });
    });
  }
  private get<T>(store: IDBObjectStore, key: string, cb: (v: T | undefined) => void) { store.get(key).onsuccess = ev => cb((ev.target as IDBRequest<T | undefined>).result); }
  read(id: string) { return this.txn<CareerRow | undefined>(['career'], (s, done) => this.get<CareerRow>(s.career, id, v => done(v))); }
  adopt(id: string, payload: string) {
    return this.txn<CareerRow>(['career'], (s, done) => this.get<CareerRow>(s.career, id, cur => { if (cur) { done(cur); return; } const row = { careerId: id, rev: 1, payload }; s.career.put(row); done(row); }));
  }
  commit(id: string, expectedRev: number, payload: string) {
    return this.txn<CommitResult>(['career'], (s, done) => this.get<CareerRow>(s.career, id, cur => { const { next, result } = commitDecision(cur, expectedRev, payload, id); if (next) s.career.put(next); done(result); }));
  }
  settle(a: SettleArgs) {
    return this.txn<AtomicResult>(['career', 'claims'], (s, done) => this.get<ClaimRow>(s.claims, a.slot, claim => this.get<CareerRow>(s.career, a.careerId, career => {
      const d = settleDecision(claim, career, a);
      if (d.claim) s.claims.put(d.claim);
      if (d.career) s.career.put(d.career);
      done(d.result);
    })));
  }
  async claim(slot: string) {
    const db = await this.open();
    return new Promise<ClaimRow | undefined>((resolve, reject) => { const r = db.transaction('claims').objectStore('claims').get(slot); r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error); });
  }
}

export type KVLike = Pick<Storage, 'getItem' | 'setItem'>;
/**
 * Make the localStorage copy equal the authoritative payload. Idempotent. Returns true when it had to repair the copy
 * (crash after commit, or a non-adopting writer overwrote it). A failed write (quota) leaves the authority intact and retries later.
 */
export async function syncMirror(authority: CareerAuthority, careerId: string, kv: KVLike, key: string): Promise<'same' | 'repaired' | 'unavailable' | 'write_failed'> {
  const row = await authority.read(careerId);
  if (!row) return 'unavailable';
  let cur: string | null = null;
  try { cur = kv.getItem(key); } catch { return 'write_failed'; }
  if (cur === row.payload) return 'same';
  try { kv.setItem(key, row.payload); return 'repaired'; } catch { return 'write_failed'; }
}

/**
 * Commit a mutation as a writer that adopts the authority: read, compute, commit with the revision, mirror. A stale writer
 * never overwrites: it retries on fresh state (the mutation is re-evaluated) up to `attempts`, then fails closed.
 */
export async function mutateCareer(authority: CareerAuthority, careerId: string, mutate: (payload: string) => string | null, kv?: KVLike, key?: string, attempts = 5):
  Promise<{ ok: true; rev: number; retries: number } | { ok: false; reason: 'rejected' | 'stale' | 'missing'; retries: number }> {
  let retries = 0;
  for (let i = 0; i < attempts; i += 1) {
    const row = await authority.read(careerId);
    if (!row) return { ok: false, reason: 'missing', retries };
    const next = mutate(row.payload);
    if (next === null) return { ok: false, reason: 'rejected', retries };
    const res = await authority.commit(careerId, row.rev, next);
    if (res.ok) { if (kv && key) await syncMirror(authority, careerId, kv, key); return { ok: true, rev: res.rev, retries }; }
    if (res.reason === 'missing') return { ok: false, reason: 'missing', retries };
    retries += 1;
  }
  return { ok: false, reason: 'stale', retries };
}
