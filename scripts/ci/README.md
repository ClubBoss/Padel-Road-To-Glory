# Unit CI partition efficiency

Baseline: `1b2fc060f9a045a5f37aeeee6057318b3e62c441` (PR315). Changes here are CI-only; no product runtime, existing Vitest suite, daily-career simulation, test timeout, job names, required verify gate, browser tests, or assertions change.

## Why this planner

Vitest's default six shards are equal-count SHA-1 partitions. Two recent green Actions runs showed a large tail: PR314 unit durations (Vitest reported wall seconds) **126.04 / 56.75 / 84.11 / 77.10 / 156.15 / 62.01**; PR315 **123.88 / 56.80 / 99.38 / 71.04 / 116.24 / 64.12**. Each shard discovered 130 files. The long rarity authority file was 153.329s and 113.998s respectively, containing three genuinely independent 36-set tests (PR314 child timings: 62.472s, 45.943s, 43.811s; PR315: 46.776s, 33.885s, 32.499s). Its independently verified split must be integrated separately.

`unit-shard-sequencer.mjs` receives the original Vitest-discovered specifications (the daily file retains the original exclusion and separate full gate). `unit-shard-planner.mjs` assigns every current specification exactly once, largest weight first to the lightest of six shards. It checks the complete membership before returning any shard, and preserves project/isolation ordering when scheduling expensive files first. Every unmeasured, new, renamed or missing-timing file receives a positive default. Old timing entries cannot add files, and no timing cache or historical manifest can remove tests. The CI-only config imports and merges the existing normal Vite config with only the custom sequencer; local/default Vitest and the daily gate are untouched.

The checked-in advisory timing weights use the maximum reported file duration from both runs for files >=2s, with a 200ms default and 200ms per-file overhead estimate. The split adjustment uses the observed individual child durations; the old file only receives the small remnant estimate once all three new discovered paths are present. They affect assignment only. Update weights only if actual CI logs expose substantial sustained imbalance; no per-PR manual maintenance or extra CI job is required.

## Reproducible discovery check

After the existing frozen-lockfile install, run:

```sh
node scripts/ci/check-unit-shards.mjs
```

This asks Vitest for file-only discovery (not test execution), verifies exact union of the six weighted shards against normal unsharded discovery, and verifies the original daily separation. No files are identified using a hand-maintained regex or filename allowlist. On the isolated CI candidate before integrating the independent rarity split: total 782, ordinary 781, daily 1, weighted counts 123/133/129/133/130/133, exact coverage. The one additional file is the planner regression test. The existing parallel static CI job also runs this discovery-only check, so a future config or discovered-file mismatch fails the gate without skipping actual unit tests or adding a runner. On the combined split commit, total 785, ordinary 784, daily 1, weighted counts 130/130/130/129/131/134: exact union, no duplicates. Five planner regression tests and both real small weighted Vitest shards passed.

## Projection, not measured new CI

With the three loop files split and actual historical child timings, the weighted planning work estimates are approximately 218.5–218.9s of serial file work per shard rather than equal file counts. A simple greedy model with three workers and 200ms/file overhead predicts old/new maximum per-shard wall times of 154/71s (PR314) and 114/79s (PR315). A two-worker sensitivity predicts new maxima 106/109s. These are not new GitHub CI timings or a speed commitment: transform/import cost, runner scheduling, CPU contention and changed file durations vary. Measure the first integrated CI once. The root browser journey may become the overall PR bottleneck; it still must run in full.

Sources (all successful jobs): [PR314 CI](https://github.com/ClubBoss/Padel-Road-To-Glory/actions/runs/52999627726), [PR315 CI](https://github.com/ClubBoss/Padel-Road-To-Glory/actions/runs/53004037170). Detailed projection and exact timing provenance are in the private evidence packet.

## Browser setup: deliberately unchanged

The slow PR314 Practice setup was 151s: apt provisioning about 142s, including 52s refreshing signed Ubuntu indices and 78s downloading 22.7MB DEBs. Chromium/FFmpeg/headless build downloads were only 6.65s. PR315 root/Practice setup was 26.25/36.83s, with apt package download 0s or 1s and browser download 8.37/6.20s. All four traces installed nine previously missing system packages (including fonts), upgraded thirteen, and retained the same pinned Playwright 1.51.1/Chromium 1161 and Axe version.

- [Playwright's official CI guide](https://playwright.dev/docs/ci) does not recommend caching browser binaries, since restore time is comparable to downloading them and Linux native dependencies still need installation. An exact browser-only cache cannot solve the observed slow apt path.
- [GitHub cache scope](https://docs.github.com/en/actions/reference/workflows-and-actions/dependency-caching) prevents PR merge-ref caches from warming unrelated PRs. Main-only seeding would require an additional job or trigger; given the samples, apt archive cache restoration could add common-case delay and would not remove the signed index refresh. Do not cache installed system dependencies or a runner filesystem. A trusted archive-cache experiment remains possible only if repeated slow package fetches justify it; verify actual cold/warm durations before adoption.
- Inspection of the exact installed Playwright 1.51.1 source established that `install-deps --dry-run` only prints the apt commands, not a package/dependency readiness check. A Chromium launch-only probe does not prove installed fonts and other native dependencies. Therefore keep `install --with-deps chromium` in root, Practice and live settlement unchanged.
- Root `unified-career-browser.mjs` uses one strictly sequential signed career, including real touch/manual handoff, persisted interrupted checkpoint, actual resume/settlement and exact replay. The current virtual-clock continuation already runs every timer and animation frame, yields for real IndexedDB writes, and fails closed; no additional timing, speed or assertion changes are justified.

Browser sources: [PR314 Practice](https://github.com/ClubBoss/Padel-Road-To-Glory/actions/runs/52999627562), [PR314 root](https://github.com/ClubBoss/Padel-Road-To-Glory/actions/runs/52999627480), [PR315 Practice](https://github.com/ClubBoss/Padel-Road-To-Glory/actions/runs/53004037152), [PR315 root](https://github.com/ClubBoss/Padel-Road-To-Glory/actions/runs/53004037150).

## Optional fast local feedback (not an acceptance gate)

Before pushing a candidate, after the existing frozen-lockfile dependency install, use exact repository-relative test files relevant to your current change, for example:

```sh
npm run preflight -- tests/unit/moduleNameCase.test.ts src/experimental/careerWorld/collectionMilestones.test.tsx src/experimental/careerWorld/careerNotebook.test.tsx src/experimental/careerWorld/sealedCases.test.tsx
```

The underlying entry point is `node scripts/ci/preflight.mjs <exact files...>`, which may also be called directly. The preflight checks source module names against both the full Git index and existing working files before starting Vitest. This catches case-only import spellings such as the PR361 failure even when the local filesystem hides a tracked spelling. Stage intentional renames/deletions if an old indexed spelling still conflicts. It rejects an empty list, flags, directories, missing files and selections whose actual Vitest discovery does not match the requested files exactly. It runs these tests with the normal timeout, then the existing full static lint (which already includes strict TypeScript checking, so no duplicate separate typecheck is necessary). Any failed step stops the command.

This is **selected-file feedback only**. Select all directly affected tests and relevant dependency/contract tests yourself; it is not a changed-file coverage predictor and cannot prove completeness, browser behavior, save/replay integrity across unrelated paths, or readiness. Larger selections may take longer. No CI job, timeout, assertion, test skip, required gate or merge rule is replaced.

Measured on the exact 87097d9b baseline with warm locked dependencies in the Dot cloud: existing commands together took 28.3s (17.3s lint, 11.0s focused tests). The preflight on its isolated QA-only change took 23.8s for four selected files / 52 passing tests, including case-path checks and full lint. These are observed local wall times, not a guarantee or a replacement for full CI.

## Signed-career artifacts on failed-job reruns

PR372's workflow run 53158739963 exposed a verified artifact freshness defect: attempt 1 had cross-write 35/36 after WebKit's internal navigation error. Attempt 2 ran the failed phase successfully (36/36) but the aggregate downloaded attempt 1's artifact ID 18409526548, so the exact union remained red. Same-name downloads across attempts are ambiguous.

Phase artifacts now have immutable attempt-qualified names. No overwrite, no deletion of earlier failed evidence. The aggregate uses the current-run, read-only Actions job-attempt endpoint to establish the most recent actual execution of each known phase (a still-valid history execution can legitimately be older than cross-write). It then selects exactly those attempt-qualified directories; missing, conflicting, future or failed latest phase is a hard failure. It never falls back to old PASS evidence. Existing merge-signed-career-reports.mjs is unchanged: exact candidate SHA, same release-index hash, pinned engines, 90+36 proof keys and all original assertions remain mandatory. Combined artifacts also carry attempt-qualified names and phase-attempts.json identifies the exact source jobs and attempts. Use the passing aggregate artifact for the desired run attempt, not an ambiguous name without attempt.

Only the aggregate has read-only actions and contents permissions, with its standard token scoped to current-run metadata; no token printing or write credential. No extra browser setup or testing, no whole workflow rerun requirement. Normal first attempts use one metadata page; subsequent attempts read their small job lists (strict pagination). If metadata cannot be verified, the gate fails closed.

Focused test: `node --test scripts/ci/signed-career-artifact-attempts.node-check.mjs` (also run by the aggregate before download). It covers normal and partial reruns, reused metadata, old failure vs new success, latest failure, missing latest artifact, numeric attempt order, wrong run and duplicate/future metadata. Real cross-attempt replay still needs a genuine retry; don't intentionally break the full browser suite for it.

Official action input contract: https://github.com/actions/download-artifact/blob/v4/action.yml ; GitHub job-attempt REST contract: https://docs.github.com/en/rest/actions/workflow-jobs#list-jobs-for-a-workflow-run-attempt ; immutable artifact handling: https://github.com/actions/upload-artifact/blob/v4/README.md .
