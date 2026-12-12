// Browser-side harness for the real two-tab race proof. Bundled by scripts/live-settlement-race.mjs.
import { stageSetup } from '../src/experimental/livePractice/careerSetup';
import { IdbClaims, webLocksOrNone } from '../src/experimental/liveSettlement/claims';
import { playLiveSet } from '../src/experimental/liveSettlement/driver';
import { verifyLiveRecord, type LiveMatchRecord } from '../src/experimental/liveSettlement/record';
import { settleLiveMatch } from '../src/experimental/liveSettlement/settle';

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
const backend = new IdbClaims();
const wait = async (t0: number) => { while (Date.now() < t0) await Promise.resolve(); };

/** Stand-in for a career save: a read-modify-write on localStorage with a deliberate gap, so lost updates are visible. */
async function applyToCareer(slot: string, matchId: string) {
  const key = 'career:' + slot;
  const cur = JSON.parse(localStorage.getItem(key) ?? '{"applied":[]}') as { applied: string[] };
  await sleep(Math.random() * 6);
  if (!cur.applied.includes(matchId)) cur.applied.push(matchId);
  localStorage.setItem(key, JSON.stringify(cur));
}

function make(slotId: string, salt: number): LiveMatchRecord {
  const base = stageSetup('intermediate').setup;
  return playLiveSet({ ...base, seed: slotId } as typeof base, 'field-relative', 'wander', salt);
}

const api = {
  locks: () => webLocksOrNone().kind,
  /** Settle through the claim ledger. */
  async settle(slotId: string, salt: number, t0: number) {
    const rec = make(slotId, salt);
    await wait(t0);
    const res = await settleLiveMatch(rec, { backend, apply: r => applyToCareer(r.slot, r.matchId) });
    return { matchId: rec.matchId, status: res.status };
  },
  /** Control: revision recheck only, no atomic claim. This is the mechanism the Manager rejected. */
  async naive(slotId: string, salt: number, t0: number) {
    const rec = make(slotId, salt);
    const key = 'career:' + slotId;
    await wait(t0);
    const seen = JSON.parse(localStorage.getItem(key) ?? '{"applied":[]}') as { applied: string[] };
    if (seen.applied.length > 0) return { matchId: rec.matchId, status: 'stale' };
    await applyToCareer(slotId, rec.matchId);
    return { matchId: rec.matchId, status: 'applied' };
  },
  career: (slotId: string) => (JSON.parse(localStorage.getItem('career:' + slotId) ?? '{"applied":[]}') as { applied: string[] }).applied,
  async replayCost(n: number) {
    const out: number[] = [];
    for (let i = 0; i < n; i += 1) { const r = make('cost:' + i, i); const v = verifyLiveRecord(r, () => performance.now()); if (v.ok) out.push(v.replayMs); }
    return out;
  },
};
(window as unknown as { H: typeof api }).H = api;
