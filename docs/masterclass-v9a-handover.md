# Masterclass V9.A handover

The experiment starts at accepted V8.D `e45b0e3415218133379627ab6640258c7e7d5915`. V8.C control is `bea2f65a417610361c883e2810bd90a0efe97299`. The experiment uses four separate save routes. Exact V8.D and V8.C comparisons use their original builds.

| Preparation | Rewards | Route |
| --- | --- | --- |
| Single reviews | Existing rewards | `/delta?v9a=1` |
| Batch available | Existing rewards | `/delta?v9a=1&prep=auto` |
| Single reviews | Earned equipment | `/delta?v9a=1&gear=earned` |
| Batch available | Earned equipment | `/delta?v9a=1&prep=auto&gear=earned` |

Add `&reveal=bag` to an earned equipment route for the optional bag, `&reward=cash` for the cash comparator without keepsakes, `&guided=0` for manual XP allocation, and `&lang=ru` for Russian.

## Checkpoints

1. Route isolation and exact ancestry verified. Preparation and equipment mechanics, contextual presentation and acceptance evidence follow.
2. A three-review batch is opt-in, paused/cancelled as a unit and finite across offline reload. Each review snapshots its own duration and yield. Targeted route, parity and pause/resume tests pass. Earned frame settlement and UI remain next.
3. Sporting awards, duplicate retention, explicit equip, localized kit/receipt and the three scoped V8.D corrections are implemented. Five targeted tests pass. Exact-build browser comparison, economy analysis and inherited CI remain next.
4. Browser matrix, economy experiment and inherited CI routing are in place. The economy simulation compares 12 matched seeds over three specified policies for 90 simulated days. Browser mode covers exact V8.D, the four test cells, an optional bag and a cash comparator. It also supports actual elapsed sessions at 5/15/30/60 minutes through `V9A_REAL_MINUTES`. The exact-head CI and final archive evidence are the remaining acceptance checks.

## Run the evidence

```sh
bun run test
bun scripts/masterclass-v9a-economy.mjs
PADEL_BROWSER_ROOT=/path/to/browser-tooling V9A_BASELINE_URL=http://127.0.0.1:4174 SMOKE_URL=http://127.0.0.1:4173 bun scripts/smoke-masterclass-v9a.mjs
PADEL_BROWSER_ROOT=/path/to/browser-tooling SMOKE_URL=http://127.0.0.1:4173 V9A_TOURS=1 bun scripts/smoke-masterclass-v6-tours.mjs
```

## Future art integration

`careerAppearance` in `src/experimental/v9a/equipment.ts` exposes character, outfit, racket and the equipped equipment slots as semantic IDs. It also derives the existing racket color profile and champion-shirt flag for today's renderer. The earned catalog distinguishes three Club profiles and two Academy Carbon profiles. Reward ownership is independent of any filename. The current pose, court placement, image assets and silhouette are supplied by the inherited renderer.

Shared UI touchpoints are `DeltaView`, `PracticeMatchView`, `RallyCourt`, `MasterclassResultScene` and the existing `DeltaLocation` inputs. For future integration, map the semantic profile into the new art adapter and keep the save, settlement and equipment code on this branch. V9.A displays the currently equipped kit during replay; it does not store historical outfit snapshots. Existing match score, point trace and reward receipt remain historical.
5. The first CI run found an optional review field present as an own property with an undefined value. JSON removed the field on reload, which broke strict legacy benchmark roundtrips. Completion and cancellation now remove the field explicitly. The roundtrip regression asserts structural equality for both preparation modes.
