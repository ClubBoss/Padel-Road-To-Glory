# Agent instructions

Start with [docs/CURRENT_STATE.md](docs/CURRENT_STATE.md), then the live Atlas and latest explicit Manager assignment. This file is navigation, not authorization.

- Verify the exact working branch, HEAD, baseline, ownership, current DoD and constraints before substantive work. Read current main documentation without rebasing or modifying another active branch.
- Atlas is the single source of truth; Tasks 69–84 are the sole queue. Strategic Manager alone writes Atlas. Historical P00 documents and Atlas v2.2 snapshots can be stale. Report contradictions rather than silently restoring superseded decisions.
- Respect one writer per isolated scope; coordinate through Claude Project Manager. No overlapping sporting implementation, no cross-branch edits or unapproved merge.
- Preserve locked decisions, B+ working economy, three shared attributes, permanent-only talent prerequisites, D32 v2, and complete free career. Research permission is not implementation permission.
- Use relevant actual available skills, plugins, tools and browser evidence; reuse prior work, compare alternatives, keep reversible checkpoints and stop at diminishing returns. No fabricated evidence or EV/retention.
- Before pushing a candidate, run the shared fast local preflight with warm frozen-lockfile dependencies: `npm run preflight -- <exact affected test file> [<related test file> ...]` (see [scripts/ci/README.md](scripts/ci/README.md)). Select the actual affected tests and relevant dependency/contract tests; this command checks indexed module casing, exact selected-file discovery, those tests and strict static lint. Missing selection or any failure stops preflight; report any environment blocker honestly. This is scoped developer feedback, never full test coverage or a replacement for required CI, builds, browser checks or acceptance gates.
- Run applicable Bun typecheck, lint, test, build and targeted balance/browser checks. Preserve save/replay/settlement, EN/RU and accessibility. Report exact SHA, CI, limitations and human gates.
- No production deployment, spending, monetization SDKs, runtime merge or material scope change without explicit owner approval. Human acceptance cannot be replaced by tests.
