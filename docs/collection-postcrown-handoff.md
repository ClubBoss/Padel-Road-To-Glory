# 3.0 TEST: lower-tier collection and post-Crown collection goals

Branch `local/collection-postcrown-f36e617d`, from SigmaDot's integrated review `f36e617d` (tree `c19230ca`). Everything is gated by the `incremental3V1` archive mark. Ordinary, pilot, challenger and conservative profiles are unchanged.

## The dead zone

- In the 3.0 career, a player who keeps buying cases at their highest tier owns only 11 of the 60 tier 1–3 models at 1000 sets.
- Their whole collection stops at about 32 of 84 models.
- Lower-tier Sport cases have been lawful all along, through the existing past-series case flow (`pastSeriesCase`).
- The cause: nothing told the player that a cheaper reached series is far more likely to add a model they don't own.

## What changed

There are no new rules. Nothing changes a draw, price, drop rate, stat, currency, reward or save field.

- **`bplus/collectionPlan.ts`** reads the published Sport-case odds and the existing duplicate protection (missing slot, two dry cases, and the 3.0 Legendary guarantee). From them it computes:
  - a lower bound on the chance that a case's first draw is a model you don't own, for every reached tier;
  - the best reached tier for the collection, per PP;
  - the next distinct accomplishment: the Basic collection closest to complete, then the exact-rarity series closest to complete.
- **Collection panel (Gear).**
  - Each reached series shows its count, "at least N% chance of a model you don't own" (or "each case adds a model you don't own"), its Basic count, and that duplicates of a lower tier only advance that tier's Merge.
  - After the Crown, a "Best for the collection" button opens the existing past-series case review for that series. The purchase is still the existing reviewed, compare-and-commit `applyPastSeriesCase`.
- **Horizon, after the Crown.** One legacy goal names the next Basic collection or exact-rarity series, with the case to buy, its PP price and the new-model chance, paid with earned PP only. It replaces the generic "Collection aim" record in 3.0, so the two don't duplicate.
- **Career milestones.** Each completed tier Basic collection and each completed exact-rarity series becomes a named accomplishment, not a counter.

## Evidence

Actual reducer careers, seeds BASE_SEED+0..2, 3.0 profile, 60% Cash share. The only difference is the case tier chosen after the Crown:
- **top**: as before, always the highest tier.
- **collector**: the tier the new "Best for the collection" pointer names.

Medians:

| Habit · sets | Owned (top → collector) | Tiers 1–3 owned | Tier 4 owned | Basic collections complete | Legendaries |
|---|---|---|---|---|---|
| active · 600 | 31 → 53 | 11 → 41 | 20 → 11 | 1 → 4 | 3 → 2 |
| active · 1000 | 32 → 60 | 11 → 47 | 22 → 13 | 1 → 4 | 4 → 2 |
| returning · 600 | 31 → 50 | 11 → 40 | 21 → 10 | 1 → 4 | 3 → 1 |
| returning · 1000 | 32 → 59 | 11 → 45 | 22 → 13 | 1 → 4 | 4 → 2 |

**Tradeoff.** PP spent on lower tiers is PP not spent at tier 4. Tier 4 ownership and Legendaries grow more slowly, and duplicates feed lower-tier Merge only. The UI says this, and the choice stays with the player.

**Files.** All under `critical-path/collection-postcrown-f36e617d/`.
- `collector-compare.json`: SHA-256 `ef10149a22f7e384d847b007c689f439813200d302b4c67d65ff233dc5b470c0`.
- `collector-compare.mts`, the script that generated it: SHA-256 `eafb0df87b070146dd38168fc6cfc388d2c6da07b9c853f548ecf0517d622bee`.
- `focused-tests.log`: SHA-256 `c58a706b4c667e4c01546abd82cf18f838251c958c410dd576c095b08f5ef6fc`.

## Checks

- **Typecheck and lint:** typecheck clean; lint 0 issues (958 + 72 files).
- **Focused vitest** over peakMastery, bplus, economyPilot, incrementalV02, liveSettlement, waveX2, athleteMastery9, v10c, scripts/economy-pilot and the launcher test: 194 files passed, 1 skipped; 1064 tests passed.
- **New `bplus/collectionPlan.test.tsx`** covers:
  - the chance math;
  - the crowned dead zone;
  - the Horizon goal and that it is 3.0-only;
  - the panel pointer and facts in EN and RU;
  - collector careers still passing `validArchive` and completing all four Basic collections.
- **Build:** passes; `dist` removed.
- **Browser, 375 px.** On a fresh 3.0 career on a private port 5891 (5948 is in use for review), EN shows "Collection 0/18 · each case adds a model you don't own · Basic 0/6" and RU "Коллекция 0/18 · каждый кейс даёт новую модель · базовая 0/6". The line is 328 px wide, with no horizontal overflow.
- **Not seen in the browser:** the post-Crown pointer, because a fresh career is not crowned. Static render tests cover it.

## Limits and stop criteria

- **Lower bound.** The chance is a lower bound: Tier 1 wardrobe pacing can only raise it.
- **Harness only.** The collector policy exists only in the harness (`playCareer(..., cases='collector')`).
- **Reversible.** Remove `collectionPlan.ts` and its three call sites.
- **Stop if** Owner review finds the tier-4 tradeoff confusing. In that case, keep the facts line and drop the "Best for the collection" pointer.
