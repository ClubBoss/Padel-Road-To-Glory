// Browser-side harness for the real multi-tab proofs. Bundled by scripts/live-settlement-race.mjs.
import { stageSetup } from '../src/experimental/livePractice/careerSetup';
import { IdbClaims, webLocksOrNone } from '../src/experimental/liveSettlement/claims';
import { applyLiveOutcome, KvCareerStore, legacyAutoSettle, type CareerSave } from '../src/experimental/liveSettlement/career';
import { playLiveSet } from '../src/experimental/liveSettlement/driver';
import { verifyLiveRecord, type LiveMatchRecord } from '../src/experimental/liveSettlement/record';
import { reconcile, settleLiveMatch } from '../src/experimental/liveSettlement/settle';

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
const backend = new IdbClaims();
const wait = async (t0: number) => { while (Date.now() < t0) await Promise.resolve(); };
const store = (id: string) => new KvCareerStore(localStorage, 'career:' + id);

function make(identity: string, salt: number): LiveMatchRecord {
  const base = stageSetup('intermediate').setup;
  return playLiveSet({ ...base, seed: identity + ':delta:1', seq: 1 } as typeof base, undefined, 'wander', salt);
}

const api = {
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
