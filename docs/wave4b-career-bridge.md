# Wave IV.B/IV.C: disposable career bridge (experimental, default off)

Stacked on PR89 (3657e14) via PR91. No main merge, no deploy, no real-save migration, no new economy.

## What changed
- New record scale `physical-coordination-v1` and kernel `live-kernel-physical-coordination-1`. The live set is played and
  recorded under `racket-coordination-v1` (IV.A2 on IV.A capability): held-at-contact input, preparation/mobility, exact pace cap,
  actor-local absolute builds from the real setup (effective axes already include the equipped items; real partner and rivals).
- `LiveMatchRecorder.newPoint()` hands out the racket-versioned point; `complete()` refuses any point whose racket version differs.
  Replay (`verifyLiveRecord`) replays racket inputs under the frozen kernel replayer. Racket inputs are rejected in legacy-scale records.
  Contextual and physical records are bound to exactly their own kernel; legacy records and `live-kernel-2` replayers are untouched.
- Receipts of physical settlements carry `kernelVersion` and `execution: racket-coordination-v1`; legacy receipts have no new field, so
  their digests and historical saves stay valid (tested).
- Checkpoints accept either scale digest; a checkpoint of the other mode fails restore and is discarded (no guessing).
- Entry: `/?liveCareer=1&physical=1` (EN/RU via `&lang=ru`). Without `physical=1` the disposable career is the PR83/PR89 path.
- Settlement reuses `CandidateCareer.settle` -> `settleLiveAtomic` -> shared IndexedDB authority (claim + career row + receipt in one
  transaction). Candidate namespace is its own database; legacy writers have no path into it. A stale snapshot gets `stale`, and the
  existing test "fences a stale purchase after training" plus the new stale-reservation test cover acknowledged-result loss in the
  candidate namespace. The legacy localStorage stale-writer loss in the production save remains open by design (real-save HOLD).

## Gate B evidence
- Chromium, 393x852, real UI: full Auto set (26 serve attempts, 4-0) played in `?liveCareer=1&physical=1`, settled
  (cash +20.00, 24 XP), reload kept the result, `candidate-seq`=1, receipt kernel `live-kernel-physical-coordination-1`,
  execution `racket-coordination-v1`, next set preparable, 0 page errors. `/mnt/project-files/wave4/b/physical-browser.json`.
  Time acceleration is test-only (+100 ms per rAF callback); fixed step unchanged.
- Chromium, same route, Assisted variant (touch hold/drag pulses on the right half, 703 recorded held-racket inputs, 31 attempts): set lost 1-4, settled as a loss (12 XP, +6.00 cash), reload preserved, next set preparable, 0 page errors. The pulse bot is not a skilled player; this proves the input path, recording, replay verification and settlement, not enjoyment. `physical-browser-assist.json`.
- Unit: `physicalBridge.test.ts` (Auto and Assisted sets verify by replay; exactly-once settle with 3 concurrent claims; reload;
  duplicate; tampered outcome, relabelled kernel, smuggled racket inputs, stale reservation rejected; checkpoint resume with racket inputs;
  historical legacy record still valid). Full suite 526 pass.
- Hosted CI at d307116: verify, race, browser, root-smoke success; benchmark, candidate, deep, delta-browser, w13-session skipped (path/branch-gated).

## IV.C integrated proof (bounded, not a balance pass)
Kernel-level on the real disposable authority (`scripts/wave4b/career-scenarios.ts`, 14 sets each): fresh career, training (axis
cycle), Sport Case purchase and equip, Auto and Assisted-style sets, receipts, next preparation, champion access after the first
clear. Hero axes rose 4/6/5 -> 5/7.9/6.3 through earned training and gear and champion encounters unlocked after a few sets; 1 title
clear in Auto. Wins 4/14, 3/14, 2/14 (assisted bot is a crude input pulse, not a skilled player), legacy reference 4/14.
These win counts are samples of one, not a rate and not tuned.
Paired progression test (`progression-usefulness.ts`, same seeds, hero +/-6 on all three axes, 100 sets per cell, Auto, physical):
early 52 / 53 / 58, intermediate 31 / 44 / 44, advanced 39 / 49 / 47 wins (lift -6 / 0 / +6). Under-training costs about 10 points
at two stages; the upside from +6 is 0-5 points, inside noise (SE about 5). So progression matters downward but is weakly
expressed upward under the first-candidate `physical-v1` curve (saturating) and a one-of-four doubles dilution. Recommended next
milestone: calibrate the projection (separate GO), not changed here.
Not done: assisted human play and device acceptance, EN/RU visual pass beyond existing strings, Safari/Firefox.
