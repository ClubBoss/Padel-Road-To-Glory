# Wave IV handoff (compact)

Branch `claude/project-thread-t4hptu`, draft PR 91 (base `experiment/wave-iv-a-sporting-capability` = PR89 3657e14d0c6b5d3e17adfd7e65ab6936abbe1029).
Controls untouched: PR83 bec11be, initial PR88 c43268d, final PR88 4b1b950, PR89 3657e14.

| Stage | Result | Commit |
|---|---|---|
| IV.A2 coordination | Gate A2 PASS with limits (docs/wave4a2-coordination-v1.md) | dc33f74 |
| IV.B career bridge | Gate B PASS (docs/wave4b-career-bridge.md) | d307116 |
| IV.C/IV.D | see final commit on the branch | HEAD |

Rollback points: dc33f74 (A2 only), 3657e14 (baseline).
Launch: `bun run build && bun run preview -- --host 127.0.0.1 --port 4197`, then `/?liveCareer=1&physical=1` (fresh IndexedDB `padel_wave2_disposable_v1`).
Practice route with coordination only: `/practice/live?wave3=physical-v1&setup=early&mode=scenario&pace=1&prep=c&capability=2`.
Evidence: /mnt/project-files/wave4/{a2,b,c}/ with SHA256SUMS. Reproduce: scripts/wave4a2/*, scripts/wave4b/*, scripts/qa/wave4b-physical-browser.mjs.
Open: human/device acceptance; Safari/Firefox; upside of progression is weak under physical-v1 (needs separate calibration GO);
legacy localStorage stale-writer loss in the real save still open (real-save HOLD); Atlas not written.

Browser proof SHA-256: see /mnt/project-files/wave4/{a2,b,c}/SHA256SUMS.
