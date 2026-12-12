# Live settlement integration handoff (final)

Branch `claude/project-thread-99ghns`, draft PR 82 (base: PR79 branch). Verified code commit **`6bced505ea1b328f15d3780c45d7f24f66abf851`**, which contains a single reconciliation merge of the accepted PR79 checkpoint **`70d505c`** (kernel `live-kernel-2`). A docs-only commit follows it. Persistent rewards remain HOLD. Nothing here is a production migration, a main merge or a deployment.

## 1. Hosted CI at `6bced50`
verify (typecheck, static lint, 456 tests): success. Practice browser smoke: success. Live Settlement Proof (two-tab race, 30 rounds per scenario on the runner): success. Local: `tsc` clean, lint 0 issues (236 src + 55 test), 456 tests also pass with `KERNEL_PIN_STRICT=1`; 60-round Chromium evidence is in `docs/live-settlement-race-evidence.json` (taken before the last PR79 merge; the authority code did not change in the merge, the CI proof re-ran on the merged tree).

## 2. Architecture (accepted): shared IndexedDB career authority
One IndexedDB database holds `career` rows `{ careerId, rev, payload }` and the settlement `claims`. `payload` is the opaque save string exactly as today. localStorage stays the materialised copy for legacy readers.
- **Atomic settlement** (`authority.settle`): in ONE transaction, check the claim, check the career guard, write the new career row (rev + 1) and mark the claim applied. No claimed-but-unapplied window.
- **Revision commits** (`authority.commit`): every other writer commits with `expectedRev`. A stale writer gets `stale` and never overwrites (fail closed).
- **Recoverable mirror** (`syncMirror`): copies the authoritative payload to localStorage, idempotent. Repairs a crash after commit, a full localStorage, or a non-adopting writer that clobbered the copy.
- **Stale retries reapply the semantic mutation to fresh state** (`mutateCareer`): on `stale` it re-reads the row and calls the mutation again with the FRESH payload. It never writes an old snapshot. Test: another writer commits between read and commit; the mutator sees `[0, 10]`, the result is `11`, nothing overwritten.

Measured (Chromium, three tabs, 60 rounds): all writers adopting, 0 lost settlements, 0 lost other mutations, 16 stale commits retried; with one non-adopting stale writer the live result survived 60/60 (the previous protocol lost it in 47/60 and 51/60). Detail and the comparison table are in `docs/live-settlement-foundations.md`.

## 3. Minimal migration of the real career mutations (not done; needs a separate GO)
Only one place writes the delta career: the autosave effect at `src/experimental/w19/DeltaView.tsx` line 296 (`localStorage.setItem(DELTA_SAVE_KEY, raw)`), which serialises the whole in-memory state after every change. Steps:
1. **Adopt once.** On load, `authority.adopt(careerId, rawSave)` (idempotent in one transaction, safe when two tabs race). `careerId` = the career identity (athlete `createdAtMs`).
2. **Replace the autosave** by a mutation commit. The UI must stop treating its in-memory snapshot as authoritative. Each state transition becomes a semantic mutation `(payload) => payload'` applied through `mutateCareer`; for a React reducer this means: on `stale`, reload the fresh payload, re-run the pending action on it, and commit again. A snapshot overwrite is never retried.
3. **Settlement.** Replace the two-phase claim and apply by `settleLiveAtomic`; its `mutate` function runs the real settlement on the parsed career (`matchSeq + 1 === setup.seq` guard, receipt list written with the sequence advance in the same payload). Rewards stay disabled until a GO.
4. **Mirror.** Call `syncMirror` after every commit and on load, focus and `storage` events. First paint may read the mirror synchronously, then confirm the revision against the authority and reload if it differs.
5. **Legacy Auto path.** It must go through the same commit. A writer that does not adopt is the one case with data loss, and it is the writer's own stale progress that is discarded, never the committed one.

Failure handling, all fail closed and covered by tests:
- **Reset.** A new career has a new identity and its own row. An old tab only ever writes its own old row, and an old record cannot settle on the new career (identity guard returns `superseded`).
- **Storage failure.** localStorage quota or blocked: the authority is untouched and the mirror returns `write_failed`, retried later. IndexedDB failure: settlement returns `pending`, nothing is applied, no exception. If IndexedDB is unavailable (some private modes), live settlement stays off and play continues unrewarded.
- **Eviction.** Authority row missing: commit returns `missing` and settlement is `orphaned`. Re-adopt from the mirror; tabs holding a higher revision get `stale`, not trust.
- **Stale clients.** `stale` means reload fresh state; the stale tab's uncommitted work is not written over newer progress.
- **Safe recovery.** The settlement transaction makes crash recovery unnecessary for settlement itself. A killed tab leaves nothing half-applied. The earlier claim and reconcile path (`settleLiveMatch`, `reconcile`) remains for a localStorage-only deployment but is superseded by the authority.

## 4. Replay tolerance (120 ticks): justification and limits
`TICK_TOLERANCE = 120` frames (2 s at 60 Hz). Replay verification compares OUTCOMES (winner, score, schedule) and accepts the recorded end tick within the tolerance. Measured (`scripts/replay-tolerance.ts`, `docs/live-settlement-replay-tolerance.txt`, 804 serve points from 30 records minted under bun/JavaScriptCore, kernel `live-kernel-2`):
| Replay | Points with end-tick difference | Max difference |
|---|---|---|
| Same engine and node 22 (V8), no perturbation | 0 | 0 |
| V8, Math.hypot/atan2 noise 1e-10 | 0 | 0 |
| 1e-8 | 1 | 21 |
| 1e-6 | 1 | 18 |
| 1e-4 | 10 | 560 |
Natural cross-engine drift measured here is zero. At float-noise levels up to 1e-6 the worst case was 21 ticks, so 120 is a safety margin of about five times that, not a derived bound. Limits: only bun/JSC versus node 22/V8 were compared (earlier research also covered Chromium and node 26, outcomes agreed); tolerance does not make a diverged replay valid, because a changed outcome fails `outcome_mismatch`; at 1e-4 noise the end tick can move by hundreds of frames, which would be rejected. The tolerance also loosens the tick as an integrity check, which is acceptable because the tick is no longer relied on: the outcome is recomputed from inputs and derived seeds.

## 5. Immutable kernel-version requirements
- A record names `kernelVersion` and is replayed ONLY by the replayer registered for that version. `registerKernelVersion` refuses to re-register a version.
- Rule: once a version has shipped and any record of it can still be unsettled, its kernel code is frozen. A kernel behaviour change ships as a NEW version, and the old replayer stays registered as a frozen copy of the old kernel (ball, simulation, stroke code and the `setupBuilds` mapping it depends on).
- `live-kernel-1` (PR79 `b94c1f8`) was retired when `70d505c` changed behaviour; it never persisted a record, so no frozen copy exists or is needed. Current: `live-kernel-2`.
- The behavioural fingerprint is only a diagnostic (`kernelDrifted()`). It is outcome-only, it differed between hosted CI and local engines in one earlier version, and it never selects a replayer. The drift test warns by default and fails only with `KERNEL_PIN_STRICT=1`. When PR79 changes behaviour, add `live-kernel-3`, re-pin, and decide whether unsettled `live-kernel-2` records can exist; if so freeze a copy first.
- Unknown versions are kept as recoverable `kernel_mismatch`, never reinterpreted.

## 6. Reusable tests and proofs
- Unit (vitest, `src/experimental/liveSettlement/`): `record.test.ts` (identity, tamper and forgery, recorder-owned seeds, kernel versions, 3000-set scoring equivalence), `objectives.test.ts` (cup policy over the PR79 reader), `authority.test.ts` (fail-closed, stale retry on fresh state, atomic settlement, mirror repair, reset, eviction, failures), `settle.test.ts` (claim ledger, career protocol, crash and lease recovery, isolation, quarantine).
- Browser: `scripts/live-settlement-race.mjs` plus `scripts/live-settlement-harness.ts` (Chromium multi-tab proofs, with and without Web Locks, including a killed tab, stale legacy writer, non-adopting writer and the revision-recheck control) and the `Live settlement proof` workflow. Run locally: `ROUNDS=60 node scripts/live-settlement-race.mjs` (needs Playwright via `PADEL_BROWSER_ROOT`).
- Measurements: `scripts/replay-tolerance.ts`.

## 7. Decisions recorded
Overhead Cup is smash-only for the isolated live candidate (genuine terminal smash winners by either partner, distinct won points, set win required, threshold 3 experimental, no vibora built). Glass and Precision use the PR79 reader's counts with the existing experimental thresholds (3 and 4 with at most 2 unforced errors). PR79's own report gives Glass 40/41, Overhead 41/41 and Precision 23/41 among won sets, so all three thresholds still need calibration against the stabilized kernel and real cup opponents. Legacy objective versions and receipts are untouched.

## 8. Remaining blockers before any persistent settlement
1. A separate GO for the production migration in section 3, including the real `DeltaState` settlement in the `mutate` function (the proofs use a model save with `matchSeq`, `ledger`, `counter`).
2. PR79 UI adoption of `LiveMatchRecorder.newPoint()` and `complete()` (recorder-owned seeds, styles, builds and serve); PR79 still seeds points itself.
3. Cup threshold calibration and the Precision definition against the stabilized kernel.
4. Frozen replayer policy when the kernel next changes, if any unsettled record can exist.
5. Provisional-applied UI is no longer needed with the authority, but a stale tab needs a clear "reload" state.
6. Unverified: physical phone behaviour; Safari and Firefox IndexedDB cross-tab transaction behaviour (only Chromium was run); Web Locks is not required.
