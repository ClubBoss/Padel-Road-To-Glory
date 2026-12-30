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
| Outcome verification, bounded logs | `verifyLiveRecord` replays every serve attempt with derived seeds, checks the serve schedule, ticks and outcome digest. Outcome only, never float event hashes. `checkRecordShape` is the cheap launch check (no replay). Limits (`live-limits-4`, 30 Dec 2026): 400 attempts, 54,000 ticks (15 minutes) and as many inputs per attempt, 2.16 million ticks and 80,000 inputs total. A set inside the older `live-limits-3` (14,400 ticks) is still recorded as such. | forged, re-sealed, truncated, extra, tick and schedule tampering all rejected |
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


## Hardening round (after PR79 b94c1f8; rewards still HOLD)
Merged PR79 `b94c1f8` into this branch. What changed and was proven:

- **One objective reader.** PR79 now owns `readLiveObjectives` (real strokes plus point `terminal`). `objectives.ts` is only the cup policy on its counts (thresholds 3/3/4, error limit 2, set win). Glass and Precision are available. Overhead is smash-only (the kernel plays no vibora): reported unavailable until the owner accepts smash-only (`overheadSmashOnlyAccepted`).
- **Kernel identity.** PR79 changed kernel behaviour while `RULES_VERSION` stayed 1, so a version number cannot say whether an old record still replays. Records now pin a behavioural kernel fingerprint (outcomes of 9 fixed points, same on JSC and V8). A mismatch is kept as recoverable `kernel_mismatch`; `registerKernel` lets an old kernel's replayer be supplied later.
- **Recorder-owned seeds.** `LiveMatchRecorder.newPoint()` hands out the point; `complete()` refuses any point with a foreign seed, styles, builds or serve. PR79's UI (`16 + matchIndex * 7`) must switch to `newPoint()` before any rewarded record. Default scale follows PR79 (`pair-relative`).
- **Career application is not just the claim** (`career.ts`, `settle.ts`). Identity check, receipt check by `matchId`, the engine's own slot guard (`matchSeq + 1 === setup.seq`), one synchronous write carrying receipt and sequence together, read-back verification with bounded retry, and `reconcile` for crashed or lost claims. Claims carry a lease, so recovery cannot preempt a fresh active apply; stale leases are retaken by exactly one caller. Terminal states: `applied`, `superseded` (slot consumed by Auto or another writer), `orphaned` (reset or missing career). Storage failure and claim-store failure leave a recoverable pending claim and never throw.
- **Important limit.** localStorage read-modify-write cannot be made atomic against a legacy writer that takes no lock. The protocol makes the outcome safe instead (never double-settled), but a live tab can be told `applied` and later superseded when a stale legacy tab overwrites the whole save. In the 60-round stale-writer proof this happened in 41 rounds (with Web Locks) and 40 (without). The final career was always correct; the live result was simply dropped. So the UI must treat `applied` as provisional until reconciliation confirms, and the production change must make the legacy Auto writer re-read before writing and preserve the receipt list.

### Multi-tab evidence (Chromium, 60 rounds per scenario, with and without Web Locks)
Invariant checked on the career save after both tabs reconcile: exactly one settlement (`matchSeq` advanced once, one ledger entry), and the claim row agrees with the winner.
| Scenario | Live won | Auto won | Rounds not exactly one settlement | Claim disagreements |
|---|---|---|---|---|
| live vs live, distinct matches (locks / none) | 60 / 60 | 0 / 0 | 0 / 0 | 0 / 0 |
| live vs cooperative legacy Auto (locks / none) | 44 / 41 | 16 / 19 | 0 / 0 | 0 / 0 |
| live vs STALE legacy overwrite (locks / none) | 0 / 1 | 60 / 59 | 0 / 0 | 0 / 0 |
| tab killed after claim, before career write (none) | 60 | 0 | 0 | 0 |
| control: revision recheck only | both tabs believed they settled in 60/60 rounds | | | |

Unit tests (37) cover crash before and after the career write, recovery against a slow active apply, stale leases, Auto consuming the slot first, lost updates re-applied or superseded, read-back retry, identity mismatch and reset, missing save, storage failure, claim-store failure and sequence advance.

## Still open before any persistent settlement
- Production changes (separately authorised): `matchSeq` plus a receipt list in the career save in the same write, and a re-read-before-write legacy Auto path.
- Policy: accept or reject smash-only Overhead; decide how to show a provisional `applied`.
- PR79 UI adoption of `newPoint()`; PR79 kernel stabilisation (the fingerprint will change when it does, which is intended).


## P0 round: shared career-write authority (decision review, rewards still HOLD)
Decisions applied: Overhead is smash-only for the isolated live candidate (genuine terminal smash winners by either partner, distinct won points, set win, threshold 3 as an experimental comparator, no vibora fabricated or built; `DEFAULT_POLICY.overheadSmashOnlyAccepted = true`). Kernel identity is now an explicit immutable version (`live-kernel-1`); a record selects its replayer by version, versions cannot be re-registered, and the behavioural fingerprint is only a drift diagnostic (`kernelDrifted()`, plus a test that fails when the kernel changes without a new version). PR79 was not re-merged: `49d4475` is not merged here; reconcile once on the stabilized checkpoint, then bump or re-pin the version deliberately.

### The blocker, measured
With the PR82 protocol (claim ledger in IndexedDB, career in localStorage, read-back verify) a stale legacy tab that rewrites the whole save from memory dropped the live result in **47/60 rounds (Web Locks) and 51/60 (no Web Locks)**: the live tab was told `applied`, the final career held the Auto result. The final save was always consistent, but the result was lost. A revision reread cannot fix this: the loss happens between the read and the write, in another process. The control that only rechecks a revision double-settled 60/60.

### Where the career is actually written
One site: the autosave effect in `src/experimental/w19/DeltaView.tsx` (line 296) serialises the whole in-memory state into `DELTA_SAVE_KEY` after every change. That is the stale-overwrite mechanism and also the single chokepoint to fix. (`saveStorage.ts` is the main career, `ProgressionHome` writes a UI preference only.)

### Alternatives compared
| Approach | Stale client | Live result lost | Crash window | Format and boot change | Measured |
|---|---|---|---|---|---|
| A. PR82 protocol: IDB claims plus localStorage career, read-back | not prevented | yes, 47/60 and 51/60 | closed by reconcile | none | yes |
| B. Web Locks around writers plus revision check | only cooperating writers, only where Locks exists | yes for any non-adopting writer | not covered | small | reasoned, not measured |
| **C. IDB career authority plus claims in one transaction, localStorage as mirror** | **fails closed (`stale`), re-reads, never overwrites** | **0/60, with and without a non-adopting writer** | **none (one transaction); mirror repaired from authority** | **save string unchanged; one write path adopts `mutateCareer`; load adds one async read** | **yes** |
| D. Career stored only in IDB (no mirror) | fails closed | none | none | every reader becomes async; legacy readers change; bigger | reasoned: C minus the mirror |
| E. IDB fencing token only, payload in localStorage | token fails closed for adopters | rogue writer undetected | write after token bump can be lost | small | reasoned, rejected |
C is the smallest design that closes the blocker. D is C without the compatibility mirror.

### C: results (Chromium, 60 rounds each, 3 tabs, real contention)
| Scenario | Settlement not exactly one | Live told applied but lost | Other mutations lost (counter) | Mirror wrong after sync | Notes |
|---|---|---|---|---|---|
| All writers adopt: live + Auto + 6 other mutations | 0 | 0 | 0 | 0 | live won 31, Auto won 29; 16 stale commits retried against fresh state |
| One NON-adopting stale writer present | 0 | 0 | 0 | 0 | live won 60/60; the rogue copy was repaired from the authority in 40 rounds (the rest were already repaired by the live commit's mirror sync) |
The rogue writer's own stale progress is discarded; that is the fail-closed semantics for a writer that does not adopt the authority, and it is why every write path must adopt it.

### Smallest production change (not made; needs a separate GO)
1. Add the authority module (`authority.ts`, about 150 lines already written and tested here) and adopt the existing save into it on first run (idempotent, safe if two tabs race).
2. Replace the single autosave `setItem` in `DeltaView.tsx` by `mutateCareer`, with the state merged against the fresh authoritative row when the commit is stale; on a stale result the tab fails closed and reloads fresh state instead of overwriting.
3. Run `syncMirror` on load, focus and `storage` events, so the localStorage copy that legacy readers use is always the authoritative payload.
4. Replace the live `claim` plus apply two-phase path by `settleLiveAtomic`, which is one transaction.
5. If IndexedDB is unavailable (some private modes), live settlement stays off and play continues unrewarded.
Residual risks: a storage eviction of IDB (re-adopt from the mirror, stale tabs fail closed), the load path gains one async read (read the mirror synchronously for first paint, confirm revision after), and the real `DeltaState` save format must replace the model payload used in these proofs.


### Kernel identity: what hosted CI taught us
The first push of the drift guard failed on the CI runner although it passed on three local engines (bun, node 22, node 26). The behavioural fingerprint, even over only 9 points, differs by environment. That confirms it can only be a diagnostic. Changes: the fingerprint now covers outcomes only (winner, finish reason); the drift test is a warning unless `KERNEL_PIN_STRICT=1`; replay verification compares outcomes and accepts the end tick within `TICK_TOLERANCE` (120 frames) instead of exactly. Identity is solely the explicit `kernelVersion`. A kernel behaviour change must ship as a new version with the old replayer frozen.
