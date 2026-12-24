# Current project context — 2026-12-25

## Start here: one shared line

- On 25.12.2026 the owner approved bringing `main` up to date. `main` on GitHub is the shared base again: it contains the recommended local line `b73a94e7`, its three follow-ups (`d85b33cd`, `bb39b30f`, `08068eb0`) and Career World court law 1 (`8d590f35`).
- Start new work from this line, not from `b73a94e7` or an older local branch. On the owner's Mac it is the branch `local/main-line-20261225`.
- This was a source integration only: no deployment, no save migration, no production default. `/` still opens the older app. Career World opens only through `--unified-premium-career-world-v1`.
- World Draw and Rarity Overlap are already inside this line (`36275f72`, `f8f391aa`, `5a8b8c3d`). Their old standalone branches `e4bc0406` and `78af51cf` are comparison copies; do not merge them again.
- Later merges into `main` still need the owner's explicit approval. Human and physical phone acceptance stay OPEN. The Atlas remains authoritative.
- Handoff: [career-world-handoff.md](career-world-handoff.md) and [court-law-1.md](court-law-1.md).

The rest of this page is the 12 December snapshot, kept as history. Where it disagrees with this section, this section wins.

## Snapshot of 12 December

This is a dated navigation snapshot, not a second masterplan or a live status counter. The live project Atlas (provided through project context) is authoritative for decisions, hypotheses and Tasks. See Atlas §47.174, §47.153 and Tasks 69–84. Do not infer authorization from this file. Check latest Manager instructions, branch HEAD and exact CI before each handoff. If Atlas access is unavailable, use this snapshot, latest explicit instructions and verified source; flag conflicts.

## Product and accepted baseline

Padel: Road to Glory is a single-athlete doubles career RPG, mobile-first, sport-first, pixel-art/2.5D, incremental progression with guided freedom. Authenticity first, spectacle second. Competent Auto, optional agency, earned progression, no mandatory repetitive chores, no real stakes or cash-out.

Accepted functional working baseline: `d67ece5b4ad3dbcc5b4819627827e6b8fbbb3336` (PR78, C+; CI passed). Documentation-only successors may be on main without changing this runtime baseline. Main is not a production-release approval. Current authoritative next DoD: T06.03 private phone-playtest readiness, independent of experimental branches; human/physical acceptance OPEN. Tasks 69–84 are the sole queue. Do not turn research hypotheses into gates.

Current B+ working economy (experimental accepted working candidate, not final coefficients): permanent collection ownership; Cash-only duplicate compensation; renewable earned PP and eligible permanent archive case pools; Sport-only preferred, Focus deferred; six functional equipment slots; three additive shared match axes Power/Agility/Control. Permanent athlete attributes alone qualify talents; gear contributes to match strength, not talent eligibility. Historical V10.F trade-in/reacquisition failures and Carbon D90 saturation are not current B+ evidence. No new economy implementation authorized.

D32 v2: research transparent voluntary known-value functional purchases, solo convenience/progression and opt-in rewarded offers. Paid randomized cases, paid PP into random pools and ad-for-random functional gear are separate risk-review hypotheses, not implementation permission. No purchased wins/rank, paid competitive advantage, artificial grind/waits, forced advertising, real stakes/cash-out, payment or ad SDK/pilot now. Preserve complete free career and base offline behavior. D33 TEST; no chosen commercial model or prices.

## Parallel workstreams (verified checkpoint snapshot, not latest live HEAD)

| Claude thread | Branch / PR | Verified checkpoint | Scope |
| --- | --- | --- | --- |
| Improve game feel of assisted control | claude/project-thread-6awhnt / [PR79](https://github.com/ClubBoss/Padel-Road-To-Glory/pull/79) | ab9044407e7f075d41e63ffd4b7c97aceb0a5774 | Sporting Masterclass IV; isolated live practice /practice/live |
| Build premium art and animation lab | claude/project-thread-tkytlg / [PR80](https://github.com/ClubBoss/Padel-Road-To-Glory/pull/80) | 179f964a2ac29c1738a345ac1b0f80119981eaae | Authored Animation Masterclass II; isolated assets and preview |
| Build premium career experience challenger | claude/project-thread-fejb85 / [PR81](https://github.com/ClubBoss/Padel-Road-To-Glory/pull/81) | 10206c4fd32f73875838674162aa0c7f0f4630e9 | Career Masterclass II; opt-in ?premium=1 |
| Research product longevity and career depth | No implementation PR required | Research report provisionally accepted | Read-only integration readiness; disposable compatibility proofs |

All three PRs draft, unmerged; CI and Practice browser smoke passed at the above exact checkpoints. Human/physical/visual acceptance remains open. PR79 is based on d180e6f (dynamic-assisted-control proof), PR80/81 on accepted functional main. Do not rebase or switch active worktrees merely to read documentation.

PR79 owns live sporting runtime and authoritative match result. Masterclass III improved point termination (reported discovery 29% unreached winners, 69% faults, 2% timeouts), but player agency, anticipation/pressure threshold, build expression and real touch remain unresolved. IV addresses these plus bounded unrewarded match-like flow, natural dead-ball closure and selective spectacle. No career adoption GO. PR80 owns art assets, previews and reusable presentation helpers; existing C+ deformation proof is not authored premium animation. Do not create another point-closure engine. PR81 owns out-of-match presentation, preserves existing rewards/progression and flag isolation. Integration thread maps contracts and identifies conflicts; no competing implementation.

## Execution and acceptance

One writer per isolated scope. Strategic Manager is sole Atlas writer; Claude Project Manager delegates and consolidates. Reuse accepted assets/contracts and previous research; compare meaningful alternatives, prefer reversible changes, stop at diminishing returns. No runtime merge, public deployment, spending, economy change or commercial implementation without separate explicit owner GO. Integration is HOLD, preparation is authorized. Presentation-only score timing never controls authoritative settlement. Keep deterministic replay, exactly-once settlement, save compatibility, EN/RU, mobile and reduced motion. Record exact SHA, invocation, seeds and CI; distinguish scripted outcomes and emulator evidence from human enjoyment and device acceptance. Do not claim retention or EV percentages without evidence.

## Historical documentation

README's P00 material, docs/MASTERPLAN.md v1.0, docs/BACKLOG.md and docs/DECISION_LOG.md are preserved historical records. Uploaded Atlas v2.2 is also a snapshot, not live authority. Do not use these to reopen superseded architecture or create a second queue. Use current Atlas decisions and verified runtime.
