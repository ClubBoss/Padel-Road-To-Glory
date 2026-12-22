# Premium RPG product completion: TEST handoff

Branch `local/collection-postcrown-f36e617d`. Base: SigmaDot's f36e617d.

Commits:
- ceadd3f5: lower-tier collection and post-Crown collection goals. See `collection-postcrown-handoff.md`.
- 2312c6bf: first-session and Home fixes from a 1–1000-set page review.
- This document.

Everything is TEST-only and gated on `incremental3V1 === 1`, with one exception: the pilot-sponsor copy fix also applies to the challenger, because both profiles keep the original sponsor rates. There is no adoption, no new rule, price, odds, cap, currency or reward, no save change, and no change to sporting authority.

## How the review was done

I played real 3.0 careers through the economy harness (BASE_SEED, returning, collector policy, Peak share 1). At sets 1, 3, 5, 10, 30, 100, 300, 600 and 1000, I wrote each career into the isolated page's IndexedDB and read Home, Athlete and Career at 375 px in EN.

To produce those saves, `REVIEW_PAGE_OPTIONS=1` makes the harness career options match the page. It is env-gated and leaves ordinary runs unchanged. The script is `critical-path/premium-completion-ceadd3f5/review-saves.mts`.

## What changed (2312c6bf)

| Found in the page | Change |
|---|---|
| At sets 1 and 30, "CAREER MILESTONES · 13 EARNED" sat next to "Fame ×4 · 3 career milestones": two counts under the same name. | In 3.0, the fame line now reads "from N unique sporting firsts". The career milestones keep their name. |
| From the first session, Home showed "Trainer upgrades · 5 affordable · 0/5" with a single "Buy Computer Lv N" suggestion. This made five trainers into repetitive one-level purchases. | In 3.0, once two or more trainers are affordable, the existing one-tap "Fund all trainers evenly" offer appears above the upgrades list. The prices and buys are the same as buying one by one. It appears once and is never duplicated inside the list. |
| After the Crown, the 3.0 page promised "Post-Crown achievements · +$0/h · $12/h per distinct achievement". 3.0 and the challenger keep the original sponsor rates, so that bonus never arrives. | The line is hidden when `originalPassiveIncome`. The pilot still shows it. |
| At set 1000, the Career screen said "Bruno & Alba · A real rivalry" on a 296–4 record. | In 3.0, a record of 10 or more sets where one side has at least four times the other's wins reads "You dominate this pairing" or "They dominate this pairing". Ordinary profiles are unchanged. |
| The Athlete screen labelled Merge "Equipment Mastery (local test)". | In 3.0 the label is "Equipment Mastery · Merge". |

Tests: peakMastery.test.tsx and collectionPlan.test.tsx cover each change, including that the old behaviour is kept for the challenger, pilot and ordinary profiles.

## Consolidated economy recommendation (TEST evidence, no adoption)

The medians below come from the existing stage-4 and challenger evidence (`rpg-incremental3-9d44f7c9/stage4-compare.json`, `progression-economy-challenger-2f706e9f/challenger-compare.json`). No new simulation was run.

| Sets · habit | Ordinary | Pilot | Challenger | 3.0, share .6 | 3.0, share 1 |
|---|---|---|---|---|---|
| 100 · active | Home 1 · $2.1k · $60/h | Home 3 · $2.7k · $132/h | Home 3 · $2.7k · $60/h | Home 3 · $2.7k | Home 4 · $63 |
| 300 · active | Home 2 · $12.6k | Home 5 · $14.3k · $168/h | Home 5 · $13.5k | Home 5 · $13.5k | Home 6 · $177 |
| 600 · returning | Home 3 · $79k | Home 7 · $97k · $168/h | Home 7 · $82k | Home 7 · $82k | Home 8 · $604 |
| 1000 · returning | – | – | Home 8 · $193k | Home 8 · $193k | Home 8 · $11.8k |

What this shows:
1. Ordinary stalls at Home 2–3 and builds up unspent Cash. Every TEST profile fixes the pace of the homes. The pilot does it with a sponsor bonus (2.2–2.8× sponsor in these checkpoints). The challenger and 3.0 do it without one, at the original rates.
2. Without a late sink, Cash still accumulates, reaching $63k–$193k by set 1000. 3.0's Peak Mastery and Legacy Wings turn that Cash into visible Home progress. When the player funds evenly (share 1), Cash stays below about $12k at 1000 sets. No stat inflation is involved: the stat authority and cap are untouched.
3. Collection: the 3.0 collector policy, with lawful past-series cases, raises owned gear from 32 to about 60 models and completes 4/4 Basic collections (ceadd3f5). Tier 4 and Legendaries drop slightly, which is a real choice for the player.

**Recommended configuration if the Owner adopts one:** the RPG 3.0 profile. That means challenger rates (original sponsor, 11 SP, the free path) plus Peak Mastery, even funding, the Legendary guarantee, Legacy Wings and the collection pointers. The page should push even funding early, as 2312c6bf now does. Keep the pilot sponsor bonus out.

Open items for the Owner or SigmaDot, none changed here:
- Merge on worn tier-4 gear barely progresses, because copies are rare. Equipment power is SigmaDot's sporting authority.
- Live play could not be reviewed in the hidden pane. Only injected saves were reviewed.

## Evidence

`critical-path/premium-completion-ceadd3f5/`:
- `focused-tests-a.log`: 216 files and 1196 tests pass, covering peakMastery, bplus, economyPilot, incrementalV02, liveSettlement, waveX2, athleteMastery9, v10c, livingWorld7, scripts/economy-pilot and local-career-profile.
- `review-saves.mts`

Typecheck, static lint and the build pass. `dist` was removed.

## Continuation: Peak Mastery payoff tried and rejected on evidence

Elmar asked for substantial playable changes, so I built and tested a 3.0 payoff for Peak Mastery: each shown tier added 2% audience income. Nothing else changed. I measured it with 12 careers to 1000 sets: BASE_SEED+0..2, active and returning, Peak share 1 and .6.

Result (`critical-path/premium-completion-ceadd3f5/peak-audience-compare.json`, compared with stage 4):
- Home and Legacy Wing pace: identical at every checkpoint. Homes are gated by trainer levels, and Peak only starts after the stat cap.
- Unspent Cash rises. Returning, share 1, at 1000 sets: $101k instead of $12k. Share .6: $227k instead of $193k.

The payoff feeds the late Cash surplus, which is the one part of the economy already in excess, and it creates no progress. I did not commit it. The patch is kept as `peak-audience-rejected.patch`.

**Conclusion for the economy:** in 3.0, Cash is not the late-career bottleneck. What is missing late is something worth buying. The levers that would fix that are:
- a deterministic Cash-to-collection route;
- Merge progress for worn gear.

Both touch archive and equipment-power law. SigmaDot owns that law, and a proposal is with them. I have not changed either.

## Commission: a deterministic Cash route into the collection (3.0 TEST)

The coordinator authorised this as a reversible economy solution under Elmar's TEST-GO.

**Original donor rule (not the isolated revised candidate)**:
- Available after the Crown, in 3.0 only.
- Any missing non-Legendary model of a reached tier can be bought for earned Cash: tier 1 $1,500, tier 2 $3,000, tier 3 $6,000, tier 4 $12,000.
- There is no draw, no PP, no duplicate and no new currency. Legendaries stay case-only, behind the Legendary guarantee.
- The purchase goes through `debitCash`, so it counts in lifetime spend. It is recorded as a `commission` archive entry, which `validArchive` replays: wrong price, Legendary, already owned, before the Crown or outside 3.0 all fail. Total commission spend is bounded by lifetime spend.
- Dry counters, Merge copies and PP are untouched.

**Where the player sees it:**
- Gear collection: selecting a missing model shows "Commission for $X" with "No case, no chance: this exact model joins your collection".
- Set view: shows the price and how many models are left.
- Horizon: the collection goal adds "or commission a chosen model for $X".

All of this is in EN and RU.

**Evidence** (`commission-compare.json`): 24 careers to 1000 sets, BASE_SEED+0..2, active and returning, share 1 and .6, comparing collector cases with collector cases plus commissions. The harness commissions the cheapest missing model whenever Cash is at least twice its price.

| At 1000 sets | Owned models (no commission → commission) | Unspent Cash |
|---|---|---|
| active, share .6 | 60 → 76 | $63k → $26k |
| returning, share .6 | 59 → 75 | $190k → $132k |
| returning, share 1 | 61 → 72 | $7k → $17k (no Legacy Wing) |
| active, share 1 | 61 → 61 | no surplus, so no commissions |

The trade-off is real. In this harness, money spent on commissions reduces the trainer budget, so the active share-.6 career ends one Home lower (7 → 6). It is the player's choice between Home and collection, and it is not forced.

Tests: `bplus/commission.test.tsx`. Focused suite: 218 files and 1204 tests pass (`focused-tests-commission.log`). Typecheck, lint and build pass.

**Still waiting on SigmaDot:** worn-gear Merge, which is equipment power.

## SigmaDot integration: Cash Commission standalone TEST (not adoption)
- Baseline be5f4087. Dedicated URL cashCommission1=1 within RPG3, separate _cash_commission_test_v1 DB and top-level/archive marker, incompatible with Duplicate Focus and Assisted Manual. Ordinary RPG3 unchanged.
- Post-Crown reached missing non-Legendary model only. Common keeps $1.5k/$3k/$6k/$12k by tier; Rare twice and Epic four times. A model can be commissioned once; no PP, random draw, Cash receipt or duplicate/Merge progress. Existing chest numbering counts only actual chests; protection/dry/PP and fixed RNG inputs are preserved except the intended changed collection ownership.
- Cash debit is linked to unique monotone archive transaction sequence and exact item/price. While still in the last-200 ledger ring, the corresponding transaction must exist; total costs cannot consume the durable net unrefunded trainer/wing spend. This is a deterministic consistency audit within the existing checksum trust boundary, not a cryptographic proof of all ancient spend.
- One bounded returning BASE_SEED sensitivity (same 60% investment policy, revised rarity prices AND stable case numbering) at 300/600/1000 sets: 44/62/72 models, versus original collector 42/50/59 and original tier-only commission donor 56/74/75. At 1000 revised 23 direct acquisitions cost $244,500; Cash $92,822.53, Home7, 2 Legendaries, all three base axes 30. Original collector $190,187/Home8, old tier-only $132,044/Home8. No wings on these trajectories. Changes co-vary; not causal price-sensitive population estimates.
- Recommendation: KEEP isolated for review, not default. Deterministic earned collection route remains valuable, but aggressive direct shopping competes with Home development and high rarity acquisition needs actual player feedback. No additional policy changes. See critical-path/cash-commission-be5f4087/sensitivity.json.
