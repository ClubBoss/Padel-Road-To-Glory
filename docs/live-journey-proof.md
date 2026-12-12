# Career-to-live settlement journey proof (disposable state)

Branch `claude/project-thread-u73i75`, base draft PR83 `experiment/unified-premium-playable` at `d2aff92`. Rollback is that SHA. This is a proof only: `REWARDS_ENABLED` stays false, no real migration, no persistent payout, no economy change, and no production source file is changed (new files are `liveSettlement/journey.ts`, `journey.test.ts`, `scripts/live-journey-harness.ts`, `scripts/qa/live-journey.mjs`, plus one line in `scripts/qa/deep.sh`).

## What is proven
Career setup (a real synthetic B+ `DeltaState` from `createArchiveCareer`, projected by `sportingSetupFromCareer`) -> live set (recorder-owned serves, Auto or assisted input) -> result -> exactly one settlement through the PR82 shared career authority.

1. `bun run test -- src/experimental/liveSettlement/journey.test.ts` (29 tests, headless kernel, `MemoryAuthority`): Auto and assisted play, each with a win and a loss on fixed synthetic careers; replay verification of inputs; parallel and repeated settlement is one `applied` plus `duplicate`; a rematch of the same slot is `conflict` or `superseded`; reload mid-match resumes by replay to the identical `matchId`; a cleared or clobbered localStorage mirror is repaired; a stale tab cannot overwrite (`stale`), its semantic retry keeps the settlement; Auto settling the slot first makes live `superseded`; forged, tampered or foreign-career records change nothing; the real career save is byte-identical.
2. `bun run build && node --import tsx scripts/qa/live-journey.mjs` (Chromium, real UI at `/practice/live?entry=career`, real IndexedDB authority in a separate database): Auto win, Auto loss with a reload in the middle of the set, and an assisted run driven by real touch pointers (218 recorded inputs). Each UI record equals the headless replay for Auto (same `matchId`), verifies in the browser, is staged, survives a page reload, settles once, is `duplicate` on redelivery, refuses a rematch, fails a stale tab closed, repairs the mirror, and leaves the real career key untouched.

Frame time is compressed by scaling `requestAnimationFrame` timestamps (default 4x). The kernel steps at a fixed 1/60 s, so outcomes are unchanged, but this is not a normal-speed or device measurement.

## Known limits
- The production UI does not call `settleLiveAtomic` or `saveCheckpoint` yet (rewards HOLD). A reload during a set restarts the set with no penalty and no record; checkpoint resume is proven headless only. The proof stages and settles through a harness in the same origin.
- Settlement target is the PR82 model save (`identity`, `matchSeq`, `ledger`), aligned to the real career's `matchSeq`; the real `DeltaState` settlement mutation is the separate GO.
- Chromium only. Firefox and WebKit could not be installed in this environment; their IndexedDB cross-tab behaviour stays unverified.
- Win and loss are fixed-seed synthetic careers, not calibration of cup thresholds.
