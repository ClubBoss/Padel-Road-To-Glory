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
