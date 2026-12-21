# Pick the first useful QA checks from a committed diff

```sh
node scripts/qa/affected-checks.mjs <base-commit> [head-commit]
```

Use the exact rollback and candidate commits. The default head is HEAD. The JSON lists those resolved IDs, changed paths, suggested existing checks, and the existing consolidated gates. It reads Git only: no checks launch, no artifacts or saves are opened, and no files change. It does not judge uncommitted work. Use the full/manual route for meaningful uncommitted changes or cross-domain risks even if the committed slice is narrow.

- **targeted:** start with the listed suites. Static, exact path ownership only; the map does not infer impact from imports or prove that the checks cover the change.
- **full-manual:** use the existing full workflow and review the reported reasons. Any unknown/shared path, deletion, move, type change, or unavailable targeted check at the requested head prevents narrowing the entire slice.
- **no-committed-changes:** there is no new committed diff to triage, not a waiver or pass.

The `mandatory` section stays the same in every mode. Follow the existing consolidated CI/FAST/DEEP and exact-candidate acceptance contracts wherever they apply. The suggested FAST and career browser entries use the existing setup and isolated environment; a browser smoke run does not substitute for an exact changed-route check or any external gate. Do not use this report as readiness or acceptance evidence.

Examples from existing local checkpoints:

| Base → head | Suggested first pass |
|---|---|
| `ceab4c09 → 6890cf04` | Career/World tests, existing FAST smoke and applicable existing Career browser route. |
| `4572c3d0 → ef22ab21` | Archived ordinary-contact tests only; no game or browser startup. |
| `6890cf04 → 67ee40b7` | Full/manual: the candidate-sealing entry changed alongside evidence helpers. |

## One repeatable wave

Use [rival challenge authoring](rival-challenge-authoring.md) for a reusable review question,
[the private fixture vault](fixture-vault.md) to select existing evidence, and this planner to find
affected tests. Update a draft or manifest rather than branching on an athlete's name. Put report
generation after the existing runner assertions. If a comparison is absent, record the missing
condition, not a fabricated witness or a reason to replay a whole set. Prioritize a new player
decision, a real defect, or a shared dependency over a marginal repeat. Run consolidated existing
gates before acceptance; local tooling never attests device, human, V, or release acceptance.
