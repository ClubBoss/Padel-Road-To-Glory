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
