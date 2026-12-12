# Career ↔ live gameplay convergence — integration proof and migration plan (Wave I, P0)

Base: `experiment/unified-premium-playable` @ `d2aff92`. Proof: `src/experimental/liveSettlement/careerLiveIntegration.test.ts`
(test-only; no production file changed). Persistent live rewards and real `DeltaState` migration remain **HOLD**.

Run: `bunx vitest run src/experimental/liveSettlement/careerLiveIntegration.test.ts`
Local evidence (no `node_modules`; Bun runner, no install): `bun test --no-install <file>` → 12 pass, 1 todo, 0 fail (~5 s).
Key outcomes re-checked under Node/V8: same kernel fingerprint (`0e0feb447bb848`), identical match ids and scores.

## 1. Current path map

| Step | Rewarded career today (Auto) | Unrewarded live exhibition today |
| --- | --- | --- |
| Entry | `DeltaView.play` → `prepareDeltaMatch` persisted via `commit` (`w19/DeltaView.tsx:419`, `:289-299`) | `career-live-entry` link, shown only when **no draft** (`w19/DeltaView.tsx:812-813`) |
| Preparation | `prepareDeltaMatch` freezes draft `seq = matchSeq+1`, three canonical continuations (`w19/deltaEngine.ts:766`) | `unifiedCareerSetup` → `sportingSetupFromCareer` projects an **in-memory** draft, never persisted (`livePractice/careerSetup.ts:41`, `livePractice/sportingSetup.ts:109`) |
| Play | canonical `simulatePracticeMatch` playback; `lockDeltaTactic` (`deltaEngine.ts:779`) | PR79 kernel point by point through `LiveMatchRecorder` (`LivePractice.tsx:287`, `:387`; `liveSettlement/record.ts:105`) |
| Outcome | `draft.choices[tactic]` | `recorder.build()` → DOM audit attribute only (`LivePractice.tsx:390`); label "Exhibition · no career rewards" (`:471`) |
| Verification | save validator regenerates draft choices (`w19/deltaStorage.ts:192-193`) | `verifyLiveRecord` replay (`record.ts:194`) — not called by the UI |
| Settlement | `settleDeltaMatch` → `settleEncounter` (`deltaEngine.ts:784`, `:719`), seq guard, `archiveSportReward` (`:694`), `settleArchiveMatch` | none (`REWARDS_ENABLED = false`, `liveSettlement/settle.ts:12`) |
| Persistence | `localStorage.setItem` with `lastWritten` stale check (`DeltaView.tsx:289-299`) | none; PR82 authority/claims exist but are unwired (`authority.ts`, `claims.ts`) |

Reward inputs actually read by `settleEncounter` for a B+ `sport-stable` career: `match.winner`, `finalScore.gamesPlayer/gamesOpponent`,
`match.seed`, `match.plan/tacticalShift`. Legacy rally **events** are read only by arena cups/tour mastery (`deltaEngine.ts:702`, `:742`, `:166-174`)
and by technique mastery when `!s.development` (`:735`; B+ careers always have `development`, so not reached).

## 2. Proven path (synthetic, disposable state only)

1. **Prepare**: `createArchiveCareer(NOW,'sport-stable')` (the default player constructor) → `prepareDeltaMatch` → `sportingSetupFromCareer`.
   The exhibition projection and the persisted draft produce the same `setupDigest`; projection is read-only.
2. **Play**: real kernel via the recorder, **Auto** (no input; zero recorded inputs) and **Assisted Control** (movement + aim inputs; manual
   `authority` events in replay).
3. **Verify**: `verifyLiveRecord` replays every record; outcome equals the recorded one; deterministic match ids.
4. **Settle**: unchanged `settleLiveMatch` (claims, duplicate/conflict, verify-before-claim) with an injected apply; the apply is the
   test-only adapter `settleWithLiveOutcome` = `lockDeltaTactic` + replace the selected continuation by `rewardInput(outcome)` + **unchanged**
   `settleDeltaMatch`. Guard `decideLive`: identity → receipt → slot (`matchSeq+1 === setup.seq`, draft present) → setup digest of the
   persisted draft.
5. **Progress**: consecutive live wins advance `matchSeq`, `localWins`, archive eligibility, and unlock the champion match; today's Auto still
   runs afterwards.

Cases covered: Auto win, Auto loss (champion), Assisted win, Assisted loss; 6 concurrent + 1 late duplicate settle → one write;
interruption (checkpoint after 5 points, crash, resume by replay → same match id → settles once; discard → today's Auto settles the slot and a
late live record is superseded + quarantined; checkpoint from an older preparation is discarded); stale preparation (other tactic), no
persisted draft, slot consumed by today's Auto, reset identity (orphaned), conflicting playthrough (conflict), forged winner (rejected, no
claim), crash before write (stale-lease reconcile applies exactly once); atomic `MemoryAuthority.settle` over a B+ payload (one applied of three
concurrent, stale tab commit fails closed, mirror only to `acareer:<id>`, `resetCareer` fences the old generation → orphaned); real save key
byte-identical, no other key written, global storage untouched.

**Parity (i)**: for every plan, on a fresh career (canonical wins) and a champion-qualified career (canonical losses), the live adapter fed today's
own outcome gives a field-identical reward (cash, lifetime earned, XP, `archiveReward`, PP, carry, eligible sets, cases, chemistry, rival record,
wins/localWins/cleared/titles, cleared draft). On **real verified kernel sets** with the same score as today's Auto set (found by deterministic search,
e.g. ordinary balanced 5-3 win with aim-assisted play, champion patient-defense 0-4 loss with movement), the full pipeline reward equals today's.
Parity therefore holds by construction for B+ ordinary/champion matches: reward is a function of winner + games.

## 3. Gaps (found, not faked)

- **G1 — save validator (blocks persistence).** `deserializeDelta` requires `last.match` to be a canonical rally log
  (`deltaStorage.ts:130-131` → `validRecordedMatch` requires non-empty legacy events, `core/match/recordedMatchValidation.ts:17`). A live-settled
  career becomes **unloadable**. Localised by the test: the same state with a canonical `last.match` loads. Needs a save-format change (HOLD).
- **G2 — no persisted reservation for live.** The exhibition never persists the draft and the live entry is hidden while a draft exists
  (`DeltaView.tsx:812`). Without a persisted draft a live record must be (and is) rejected as superseded.
- **G3 — event-based objectives.** Arena cup mastery, tour mastery (cleared = 4) read legacy events; the live equivalent is
  `liveCupObjective` (`liveSettlement/objectives.ts:30`) and is unwired (`it.todo`). Until wired, cups/tours must stay canonical-only.
- **G4 — authority not adopted.** Production writes go to `localStorage` directly; `settleLiveAtomic` hard-codes the PR82 model mutation
  (`settle.ts:102`, `career.ts:67`) and cannot take a B+ mutation without a one-parameter change.
- **G5 — receipt.** `CareerSave.ledger` is a model. Minimal B+ receipt: optional `last.live = { matchId, kernelVersion, outcomeDigest }`
  (one open slot at a time, so the latest receipt is sufficient). Without it a crash between career write and claim finish is classified
  `superseded` instead of `applied` (never double-paid — the seq guard holds — but misreported).
- **G6 — bot inputs.** Replay proves legality, not human authorship (local single-player save; accepted limitation in `record.ts:189-192`).

## 4. Smallest migration / activation scope (ordered)

| # | Change | Owner | Flag / HOLD |
| --- | --- | --- | --- |
| 1 | Promote `settleWithLiveOutcome` + `decideLive` into `liveSettlement/deltaAdapter.ts` (pure, tested here) | PR82 settlement | no runtime effect |
| 2 | `settleLiveAtomic(record, authority, { mutate? })` optional mutation factory (default unchanged) | PR82 | no runtime effect |
| 3 | Save schema: optional `last.live` receipt; validator branch accepting `last.match` with empty events **only** when `last.live` is present and outcome fields match (`deltaStorage.ts:130-136`); round-trip + old-save fixtures | this branch (career owner) | **HOLD: real DeltaState migration** |
| 4 | Live entry on a **persisted draft** ("Play this set live" beside "See result"), `/practice/live?entry=career` reads `state.draft`, exhibition label kept when flag off | PR81 career UI | flag `liveCareer=1`, default off |
| 5 | On set end: `verifyLiveRecord` → claim → apply through existing `commit`/`lastWritten` guard (or authority after #7); checkpoint/resume on reload; quarantine superseded | this branch + PR79 UI hook | flag, rewards gated by `REWARDS_ENABLED` |
| 6 | Arena/tour objectives from `liveCupObjective`, or keep cups canonical-only | PR79 kernel (reader) + PR82 (policy) | keep canonical-only until decided |
| 7 | Adopt `IdbAuthority` for all career writers (Auto, shop, training, live) + `syncMirror` to the real key | PR82 + career owner | **HOLD**, separate GO |
| 8 | Flip `REWARDS_ENABLED` for live sets, private playtest only | Manager GO | **HOLD: persistent live rewards** |

Steps 1–2 and 4 (flag off) are safe now. Activation needs 3 + 5 (+ 8); 7 is hardening, not a prerequisite for single-tab play.

## 5. Risks

- Kernel balance: live outcomes differ from canonical (fresh career: Auto live 4-0 vs canonical 5-3; random movement loses 0-4). Same
  reward table, different win rate → progression pace changes; needs balance review before #8 (no economy change implied here).
- Cross-engine replay relies on outcome-level verification (`TICK_TOLERANCE`); a kernel behaviour change must ship as a new kernel version.
- Validator relaxation (#3) widens what a save may claim; keep it bound to a verifiable receipt and the seq/seed checks.
- Two writers (DeltaView `commit` vs settlement) without #7: covered by seq guard + stale check, misclassification only (G5).

## 6. Stays HOLD

Persistent live rewards (`REWARDS_ENABLED`), real `DeltaState`/save migration (#3, #7), economy coefficients, monetization, sporting physics,
public deployment. Exhibition remains unrewarded; today's rewarded Auto career is untouched and proven operational on the same states.

## 7. Decision required from the Manager

1. Approve steps **1, 2, 4 (flag off)** now as zero-risk preparation (no save, reward or default-UX change)?
2. GO / NO-GO on the **save-format change #3** (adds `last.live`, validator branch) — the single blocker to any persistent live career result.
3. Scope of first activation: **ordinary + champion matches only**, cups/tours canonical-only (recommended), or wait for G3?
4. Whether a live-rate balance review is required before a private rewarded playtest (#8).
