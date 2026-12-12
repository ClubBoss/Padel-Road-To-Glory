// Browser-side settlement harness for scripts/qa/live-journey.mjs. Served from the SAME origin as the app, so it shares
// IndexedDB and localStorage with the real UI. Disposable state only; it never touches the real career save key.
import { IdbAuthority, authorityMirrorKey, mutateCareer, syncMirror } from '../src/experimental/liveSettlement/authority';
import { settleLiveAtomic, REWARDS_ENABLED } from '../src/experimental/liveSettlement/settle';
import { verifyLiveRecord, type LiveMatchRecord } from '../src/experimental/liveSettlement/record';
import type { CareerSave } from '../src/experimental/liveSettlement/career';

const authority = new IdbAuthority('padel_journey_authority_v1');
const PENDING = 'journey_pending_record';
type Saved = CareerSave & { counter?: number };
const read = async (id: string) => { const row = await authority.read(id); return row ? { rev: row.rev, save: JSON.parse(row.payload) as Saved } : null; };

(window as unknown as { H: unknown }).H = {
  rewardsEnabled: REWARDS_ENABLED,
  async adopt(model: CareerSave) { await authority.adopt(model.identity, JSON.stringify(model)); return read(model.identity); },
  /** The app persists the finished record before settling, so a crash or reload between the two loses nothing. */
  stage: (record: LiveMatchRecord) => { localStorage.setItem(PENDING, JSON.stringify(record)); },
  hasPending: () => localStorage.getItem(PENDING) !== null,
  verify: (record: LiveMatchRecord) => { const v = verifyLiveRecord(record); return v.ok ? { ok: true, winner: v.outcome.winner, score: v.outcome.finalScore } : v; },
  /** What a freshly loaded app does at startup: settle the pending record, mirror, clear the pending copy on a final status. */
  async settlePending() {
    const raw = localStorage.getItem(PENDING);
    if (!raw) return { status: 'none' };
    const record = JSON.parse(raw) as LiveMatchRecord;
    const res = await settleLiveAtomic(record, authority, { kv: localStorage });
    if (res.status === 'applied' || res.status === 'duplicate' || res.status === 'superseded' || res.status === 'conflict' || res.status === 'orphaned') localStorage.removeItem(PENDING);
    return res;
  },
  async settleRaw(record: LiveMatchRecord) { return settleLiveAtomic(record, authority, { kv: localStorage }); },
  state: read,
  claim: async (slot: string) => (await authority.claim(slot))?.state ?? null,
  mirror: (id: string) => localStorage.getItem(authorityMirrorKey(id)),
  sync: (id: string) => syncMirror(authority, id, localStorage),
  clobberMirror: (id: string, payload: string) => localStorage.setItem(authorityMirrorKey(id), payload),
  clearMirror: (id: string) => localStorage.removeItem(authorityMirrorKey(id)),
  /** A tab holding an old revision writes a whole old snapshot. Must fail closed. */
  async staleCommit(id: string, rev: number, save: Saved) { return authority.commit(id, rev, JSON.stringify({ ...save, counter: 99 })); },
  /** An adopting writer (legacy Auto path through the authority) bumps a counter on fresh state. */
  async autoBump(id: string) { return mutateCareer(authority, id, p => { const s = JSON.parse(p) as Saved; return JSON.stringify({ ...s, counter: (s.counter ?? 0) + 1 }); }, localStorage, 10); },
  /** Legacy Auto settles the same slot first through the authority. */
  async autoSettleSlot(id: string, seq: number) { return mutateCareer(authority, id, p => { const s = JSON.parse(p) as Saved; return s.matchSeq + 1 !== seq ? null : JSON.stringify({ ...s, revision: s.revision + 1, matchSeq: seq, ledger: [...s.ledger, { source: 'auto', matchId: 'auto:' + seq, seq }] }); }, localStorage, 10); },
};
