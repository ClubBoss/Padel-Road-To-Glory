# Live settlement foundations (isolated, rewards disabled)

Branch `claude/project-thread-99ghns`, stacked on PR79 `9b57594` (Masterclass V). Nothing here writes a career save, changes the economy, or activates persistent live settlement (`REWARDS_ENABLED = false`). Atlas refs: H46 (DEFER direct control), H66 (TEST, real-event Ledger), D08/D32 locked, T06.03 independent, §47.174.

## Reconciliation with PR79 9b57594
- Adopted unchanged: `SportingSetup` v1 (`livePractice/sportingSetup.ts`), `PracticePoint`/`replayPoint` (RULES_VERSION 1), `LiveSet` (already built on the core `tiebreakServer`/`oppositePair` primitives), `setupBuilds`.
- New in `src/experimental/liveSettlement/` only; no PR79 or PR81 file is edited.
- One required PR79 change later: `LivePractice.tsx` seeds points with `16 + matchIndex * 7`. A rewarded record needs `liveSeed(setup.seed, attemptIndex)` (provided here) via `LiveMatchRecorder.next()`, otherwise a player or script could choose seeds.

## What exists
| Priority | Module | Evidence |
|---|---|---|
| Versioned record, truthful identity | `record.ts`: `padel.live-match` v1, `engine: 'live_kernel_v1'`, `rulesVersion`, `setupDigest`, `slot`, `matchId`, `outcomeDigest`. Never a `PracticeMatch`; no `causalExchange`, no `causal_v4`. A record relabelled `causal_v4` is rejected. | `record.test.ts` |
| One scoring implementation | `LiveSet` over core primitives; equivalence proof against `validShortSet` and an independent reference | 3000 random sets, 0 disagreements |
| Outcome verification, bounded logs | `verifyLiveRecord` replays every serve attempt with derived seeds, checks the serve schedule, ticks and outcome digest. Outcome only, never float event hashes. `checkRecordShape` is the cheap launch check (no replay). Limits: 400 attempts, 5400 ticks and 6000 inputs per attempt, 80,000 inputs total. | forged, re-sealed, truncated, extra, tick and schedule tampering all rejected |
| Interrupted matches | `isolation.ts`: own keys, resume by replay of completed attempts, interrupted point restarts, mismatch discards, never `state.draft` | main save bytes unchanged, legacy `deserializeDelta` still loads, quota failure safe |
| Quarantine | bounded (5 entries, 200k chars), keeps invalid, superseded and unsupported-version records; never touches the career | `settle.test.ts` |
| Cup objectives | `objectives.ts` v1: Glass available (both partners, each point once, set must be won, auto and manual identical). Overhead and Precision UNAVAILABLE, not zero | `objectives.test.ts` |
| Exactly-once | `claims.ts`: atomic claim ledger. IndexedDB readwrite transaction (serialised across tabs by the spec), claim then idempotent apply then mark applied, lease-based crash recovery, Web Locks optional | memory-model tests plus the real two-tab browser proof below |

## Real two-tab proof (Chromium, `scripts/live-settlement-race.mjs`, 100 rounds each)
Two pages of one browser context, both released at the same wall-clock instant, a deliberate read-modify-write gap in the stand-in career write.
- Same match settled in both tabs, Web Locks present and removed: 100/100 rounds exactly one `applied`, one `duplicate`, exactly one career write.
- Two distinct matches prepared from the same slot: 100/100 rounds exactly one `applied`, one `conflict`, one career write, with and without Web Locks.
- Control, revision recheck only: 100/100 rounds both tabs believed they had settled (double settlement, one write silently lost). This is why a recheck alone is not enough.

## Cost
Replay per set (about 24 to 28 serve attempts): 20 to 27 ms median, 45 ms p95 in Chromium; 30 to 50 ms in bun. Record size 19 to 25 KB. Records produced in bun (JSC) verify identically in node 22 and node 26 (V8): 30/30. Launch policy proposed: shape and digest check only (O(size)); replay on settlement and on explicit audit or version change.

## Not done, by design
- Rewarded objectives: Overhead needs a real smash/vibora stroke; Precision needs bandeja outcome and unforced-error classification. The kernel emits neither (`chooseStroke` has no smash; high balls are all `bandeja`). Thresholds (3/3/4, error limit 2) are unvalidated against the stabilized kernel.
- Career save integration: `deserializeDelta` still demands `last.match.sportingEngine === state.sportingEngine`. A live engine tag needs a set-membership change there; deliberately not made.
- `apply` is a stub; no reward path is connected. Seed adoption in `LivePractice.tsx` is PR79 work.
- Anti-cheat is out of scope: replay proves legality and consistency, not that inputs were human.
- Gameplay calibration (98% Auto vs 53 to 58% live) is the PR79 thread's work and is not touched.
