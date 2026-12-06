# V10.A2 — Athlete-Centric Living World (experimental)

Exact comparator: `4955c12477b0ec1f6a6da3e2f6b2e71bfc49c30f` (V10.A).
This is a bounded presentation challenger, not an accepted product redesign.

| Build | Fresh earned-frame career |
| --- | --- |
| Control | `/delta/?v10a=1&gear=earned&prep=auto&reveal=bag` |
| Challenger | `/delta/?v10a2=1&gear=earned&prep=auto&reveal=bag` |

The challenger has a distinct route and storage namespace. Start with separate
fresh browser profiles. Optional `lang=ru` remains supported. Use the exact
control checkout for comparisons. Do not merge this branch or migrate saves.

The scene and goal now share a continuous composition, navigation moves below
the primary content, the athlete and equipped racket are larger and directly
accessible, and home preparation is progressively disclosed. Match, settlement,
reveal, equipment comparison, ownership, and all action functions remain the
same. The result reaction and racket artwork receive a candidate-only layout.
No economy values, outcomes, save schema, odds, or mechanics are changed.

## Reproduce locally

```sh
bun install --frozen-lockfile
bun run typecheck
bun run lint
bun run test
bun run balance:sim
bun run build
bun run preview --host 127.0.0.1 --port 4173
```

Use a separate exact V10.A checkout and preview port 4174. Install Playwright
and Chromium, then run the inherited comparison harness with
`V10A_CHALLENGER=1`, `PADEL_BROWSER_ROOT`, `SMOKE_URL` and
`V10A_BASELINE_URL`. The dedicated Actions workflow reproduces this sequence
and uploads evidence if available. Fixtures remain explicitly labelled.

No improvement in enjoyment, retention, commercial value or accessibility is
established by implementation alone. Technical and visual acceptance require
the actual completed run, screenshot inspection and a separate human test.
