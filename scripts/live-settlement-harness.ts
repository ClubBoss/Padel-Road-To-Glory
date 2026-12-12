// Browser-side harness for the real multi-tab proofs. Bundled by scripts/live-settlement-race.mjs.
import { stageSetup } from '../src/experimental/livePractice/careerSetup';
import { IdbClaims, webLocksOrNone } from '../src/experimental/liveSettlement/claims';
import { applyLiveOutcome, KvCareerStore, legacyAutoSettle, type CareerSave } from '../src/experimental/liveSettlement/career';
import { playLiveSet } from '../src/experimental/liveSettlement/driver';
import { verifyLiveRecord, type LiveMatchRecord } from '../src/experimental/liveSettlement/record';
import { reconcile, settleLiveMatch, settleLiveAtomic } from '../src/experimental/liveSettlement/settle';
import { IdbAuthority, authorityMirrorKey, mutateCareer, syncMirror } from '../src/experimental/liveSettlement/authority';

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
const backend = new IdbClaims();
const wait = async (t0: number) => { while (Date.now() < t0) await Promise.resolve(); };
const store = (id: string) => new KvCareerStore(localStorage, 'career:' + id);

function make(identity: string, salt: number): LiveMatchRecord {
  const base = stageSetup('intermediate').setup;
  return playLiveSet({ ...base, seed: identity + ':delta:1', seq: 1 } as typeof base, undefined, 'wander', salt);
}

const authority = new IdbAuthority();
const aKey = authorityMirrorKey;
type ACareer = CareerSave & { counter: number };

const api = {
  // ---- shared career-write authority (IndexedDB) ----
  async aInit(identity: string) {
    const s: ACareer = { identity, revision: 0, matchSeq: 0, ledger: [], counter: 0 };
    await authority.adopt(identity, JSON.stringify(s)); localStorage.setItem(aKey(identity), JSON.stringify(s));
  },
  async aLive(identity: string, salt: number, t0: number) {
    const rec = make(identity, salt); await wait(t0); await sleep(Math.random() * 30);
    const res = await settleLiveAtomic(rec, authority, { owner: 'live' + salt, kv: localStorage });
    return { matchId: rec.matchId, status: res.status };
  },
  /** Adopting Auto writer: read, compute, commit with the revision; a stale commit re-reads (fails closed, never overwrites). */
  async aAuto(identity: string, t0: number) {
    await wait(t0); await sleep(Math.random() * 60);
    const r = await mutateCareer(authority, identity, p => { const s = JSON.parse(p) as ACareer; return s.matchSeq + 1 !== 1 ? null : JSON.stringify({ ...s, revision: s.revision + 1, matchSeq: 1, ledger: [...s.ledger, { source: 'auto', matchId: 'auto:1', seq: 1 }] }); }, localStorage, 20);
    return { status: r.ok ? 'auto' : 'auto-' + r.reason, retries: r.retries };
  },
  /** Other career mutations (training, purchases...): n counter increments. */
  async aOther(identity: string, t0: number, n: number) {
    await wait(t0); let ok = 0, retries = 0;
    for (let i = 0; i < n; i += 1) { await sleep(Math.random() * 12); const r = await mutateCareer(authority, identity, p => { const s = JSON.parse(p) as ACareer; return JSON.stringify({ ...s, counter: s.counter + 1 }); }, localStorage, 30); if (r.ok) ok += 1; retries += r.retries; }
    return { ok, retries };
  },
  /** NON-adopting legacy writer: stale in-memory copy written blindly over the localStorage copy. */
  async aRogue(identity: string, t0: number) {
    const copy = JSON.parse(localStorage.getItem(aKey(identity))!) as ACareer;
    await wait(t0); await sleep(Math.random() * 70);
    localStorage.setItem(aKey(identity), JSON.stringify({ ...copy, revision: copy.revision + 1, matchSeq: 1, ledger: [...copy.ledger, { source: 'auto', matchId: 'auto:1', seq: 1 }] }));
    return { status: 'rogue' };
  },
  async authorityProbes() {
    const name = 'integration-authority-probes';
    const connections: IDBDatabase[] = [];
    const trackingFactory = { open(name: string, version: number) {
      const request = indexedDB.open(name, version);
      request.addEventListener('success', () => connections.push(request.result));
      return request;
    } } as IDBFactory;
    const model = new IdbAuthority(name, trackingFactory);
    const other = new IdbAuthority(name);
    const old = 'generation-1';
    const next = 'generation-2';
    const payload = (identity: string, counter = 0) => JSON.stringify({ identity, counter, revision: 0, matchSeq: 0, ledger: [] });
    await model.adopt(old, payload(old));
    connections[0]!.close();
    const reconnected = (await model.read(old))?.rev === 1 && connections.length === 2;
    const reset = await model.resetCareer(old, 1, next, payload(next));
    const stale = await other.commit(old, 1, payload(old, 99));
    localStorage.setItem(aKey(next), payload('foreign-generation'));
    const conflict = await syncMirror(other, next, localStorage);
    const remote = await other.read(next);

    const rawOpen = (name: string, v: number) => new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open(name, v);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    const upgrade = await rawOpen(name, 2);
    const typed = await mutateCareer(model, next, p => p);
    const typedSync = await syncMirror(model, next, localStorage);

    const blockedFactory = { open: (name: string) => indexedDB.open(name, 3) } as IDBFactory;
    const blocked = await syncMirror(new IdbAuthority(name, blockedFactory), next, localStorage);
    upgrade.close();
    return {
      reconnected,
      resetFencesStale: reset === 'reset' && !stale.ok && stale.reason === 'missing' && remote?.payload === payload(next),
      conflictingMirror: conflict === 'identity_conflict' && localStorage.getItem(aKey(next)) === payload('foreign-generation'),
      versionChange: !typed.ok && typed.reason === 'authority_error' && typed.error === 'version' && typeof typedSync === 'object' && typedSync.error === 'version',
      blockedUpgrade: typeof blocked === 'object' && blocked.error === 'blocked',
    };
  },
  aSync: (identity: string) => syncMirror(authority, identity, localStorage),
  async aFinal(identity: string) {
    const row = await authority.read(identity);
    return { authority: JSON.parse(row!.payload) as ACareer, mirror: JSON.parse(localStorage.getItem(aKey(identity))!) as ACareer, claim: (await authority.claim(identity + ':delta:1'))?.state };
  },

  locks: () => webLocksOrNone().kind,
  /** A fresh career whose next slot is seq 1. */
  init(identity: string) { const s: CareerSave = { identity, revision: 0, matchSeq: 0, ledger: [] }; localStorage.setItem('career:' + identity, JSON.stringify(s)); },
  /** Settle live through the claim ledger and the real career protocol. `crashAfterClaimMs` keeps the claim and stalls before the career write. */
  async live(identity: string, salt: number, t0: number, stallMs = 0) {
    const rec = make(identity, salt);
    localStorage.setItem('rec:' + rec.slot + ':' + rec.matchId, JSON.stringify(rec));   // pending-record store (a real build keeps this in the live store)
    await wait(t0);
    const res = await settleLiveMatch(rec, { backend, owner: 'live-' + salt, apply: async (r, o) => { if (stallMs) await sleep(stallMs); return applyLiveOutcome(store(identity), r, o); } });
    return { matchId: rec.matchId, status: res.status };
  },
  /** Legacy Auto path, cooperative: re-reads right before its synchronous write. */
  async legacy(identity: string, t0: number) { await wait(t0); await sleep(Math.random() * 70); return { status: legacyAutoSettle(store(identity), 1) ? 'auto' : 'auto-rejected' }; },
  /** Legacy Auto path with STALE in-memory state: the whole save is written from a copy taken before the race (lost-update hazard). */
  async legacyStale(identity: string, t0: number) {
    const copy = store(identity).read()!;
    await wait(t0); await sleep(Math.random() * 70);
    localStorage.setItem('career:' + identity, JSON.stringify({ ...copy, revision: copy.revision + 1, matchSeq: 1, ledger: [...copy.ledger, { source: 'auto', matchId: 'auto:1', seq: 1 }] }));
    return { status: 'auto-stale' };
  },
  /** Startup reconciliation as another tab would run it later. */
  async reconcile(identity: string, owner: string) {
    const r = await reconcile({ backend, owner, leaseMs: 0, career: store(identity), apply: (rec, o) => applyLiveOutcome(store(identity), rec, o),
      load: async row => { const raw = localStorage.getItem('rec:' + row.slot + ':' + row.matchId); return raw ? JSON.parse(raw) as LiveMatchRecord : undefined; } });
    return { finished: r.finished.length, superseded: r.superseded.length };
  },
  career: (identity: string) => store(identity).read(),
  claim: async (identity: string) => (await backend.get(identity + ':delta:1'))?.state,
  /** Control: revision recheck only, no atomic claim. This is the mechanism the Manager rejected. */
  async naive(identity: string, salt: number, t0: number) {
    const rec = make(identity, salt);
    await wait(t0);
    const key = 'naive:' + identity;
    const seen = JSON.parse(localStorage.getItem(key) ?? '{"applied":[]}') as { applied: string[] };
    if (seen.applied.length > 0) return { matchId: rec.matchId, status: 'stale' };
    await sleep(Math.random() * 6);
    seen.applied.push(rec.matchId);
    localStorage.setItem(key, JSON.stringify(seen));
    return { matchId: rec.matchId, status: 'applied' };
  },
  naiveCareer: (identity: string) => (JSON.parse(localStorage.getItem('naive:' + identity) ?? '{"applied":[]}') as { applied: string[] }).applied,
  async replayCost(n: number) {
    const out: number[] = [];
    for (let i = 0; i < n; i += 1) { const r = make('cost' + i, i); const v = verifyLiveRecord(r, () => performance.now()); if (v.ok) out.push(v.replayMs); }
    return out;
  },
};
(window as unknown as { H: typeof api }).H = api;
