# RPG & Incremental 3.0 TEST: Peak Mastery, even Home funding and the Legendary guarantee

- **Baseline:** SigmaDot integration `9d44f7c98daae0152097e06e13325a6454666dc4` (tree 8b7fb742).
- **Branch:** `local/late-career-proposal-9d44f7c9`. Local only, not pushed.
- **Status:** an isolated, reversible TEST candidate. Making it permanent needs a separate Owner GO.
- **Unchanged:** the ordinary economy, the full Unified profile, the Premium Economy pilot and the conservative challenger. All existing saves are unchanged too.

## The 3.0 profile

- **Flags:** `premiumEconomyTest1=1&rpgIncremental3=1` on the dedicated Unified URL. It is refused together with `premiumEconomyChallenger1`.
- **Launcher:** `--unified-rpg-incremental3`, port 5948 (isolated convergence; port 5946 remains reserved for the visual control).
- **Save database:** `…_premium_economy_test_v1_rpg_incremental3_test_v1`.
- **Archive mark:** `incremental3V1:1`. It is valid only with `economyPilotV1:1` and never together with `economyChallengerV1`, and it is set only on a fresh career.
- **Config:** `phase2-200-rpg-incremental3-v1`, pin `1a9f38b548f270`. This is the challenger config plus `peakMasteryV1: true`. Prices, trainer taper and the earned PP ledger are identical to the challenger.
- **Sponsor:** the original passive income, with no achievement supplement (`originalPassiveIncome`).
- **Isolation:** the ordinary, pilot and challenger profiles all refuse a 3.0 save, and 3.0 refuses theirs. This is covered by tests and by every harness checkpoint.

## Stage 1: Peak Mastery fixes the 300-set plateau

**Problem.** At about 300 sets all three attributes reach 30. Home then refused drills entirely: `startHomeProgram` returned early for a capped attribute. Trainer effort froze from 300 to 1000 sets, staying at 3134 for an active challenger player.

**Change, in 3.0 only.**
- A capped attribute still trains. The drill completes at the cap and changes no rank: development effort stays 0, the same as today's capped state.
- The trainer share of each drill is already recorded per attribute in `inc.bonusEffort`. That share feeds Peak Mastery.
- Peak Mastery is read-only (`peakMastery/peakMastery.ts`).
  - It has tiers I–VIII at 600 / 1200 / 1800 / 2600 / 3500 / 4600 / 6000 / 8000 trainer effort per attribute, so each tier costs more than the last.
  - Tiers count only on a maxed attribute.
  - The current home bounds the tier: Home N reaches tier N.
  - It is recognition only. There is no stat, rank, PP, Cash or item reward. The 11 SP and the stat authority are unchanged.

**Where the player sees it.**
- The drill sheet shows Peak progress, the gain ("+N Peak"), and when the home is limiting the tier.
- The Home training entry stays open at the cap.
- Horizon shows the next Peak tier as a career goal. The next-home goal says which tier the next home unlocks.
- Career milestones show each tier per attribute, plus a specialist identity named by the most mastered attribute. Return summaries then announce new tiers.
- The Home trainer summary shows "Peak Mastery · this home reaches N".

## Stage 2: even Home funding addresses Cash and repetitive trainer buying

**Problem.** A home needs 5 trainers × 25 levels, bought one by one. Late Cash also sat idle: $33k–82k at 600 sets.

**Change, in 3.0 only.** A one-tap "Fund all trainers evenly: +N levels for $X" button sits in Trainer upgrades.
- It buys the lowest trainers first, through the existing exact-count `buy` op, one purchase per trainer. Prices, ledger and validation are unchanged.
- It shows the Cash left, and whether the next home becomes affordable.
- There is no new currency, no randomness, and nothing is mandatory.

Combined with Peak Mastery, Cash now has a reason to be spent. Trainers speed up Peak drills, and each home raises the Peak ceiling, so all eight homes stay milestones.

## Stage 3: the Legendary guarantee fixes the collection plateau

**Problem.** After the Crown, cases are bought at tier 4 with earned PP.
- The collection stopped at 29 of 84 models from about 600 to 1000 sets. The only gaps left at tier 4 were the Legendaries, at a 1% chance per case.
- In the challenger, 17 more cases between 600 and 1000 sets added only duplicates.

**Change, in 3.0 only.**
- At tiers 3 and 4, the next bought sport case after 14 consecutive bought sport cases without a Legendary guarantees a Legendary while any unowned Legendary remains. If the natural roll is not Legendary, the forced draw selects a missing Legendary and is marked "Legendary guarantee". Any natural Legendary at the tier, including a duplicate or a Legendary earned in another case, resets the dry counter; there is no promise of a new item every 15 cases. This is the unchanged TEST law.
- It is finite: six Legendaries per tier, twelve in all.
- It is paid with earned PP only. There is no Cash, no new currency and no paid randomness.
- The archive replay validates the guarantee exactly, and it is gated by `incremental3V1`.
- Horizon shows "Legendary guarantee: N/15 tier 4 cases without a Legendary" as a legacy goal, with Legendaries owned out of 6.

**Evidence** (medians, challenger / 3.0):
- Owned models at 600 sets: 29 / 31. At 1000 sets: 29 / 32.
- Legendaries at 1000 sets: 1 / 4.
- Merge progress is unchanged.

**Tradeoff.** Legendaries are stronger gear (factor 1.9 against 1.6 for Epic). This is a bounded power gain on at most 6 worn slots, so it needs Owner review before adoption. To retune, change `LEGENDARY_GUARANTEE` (15).

## Stage 4: Legacy Wings give late Cash a purpose after Home 8

**Problem.** Returning players who finish Home 8 held about $87k by 1000 sets with nothing meaningful to buy.

**Change, in 3.0 only.**
- At the final home with every trainer complete, Home offers an optional "Build Legacy Wing" for $75,000, then a second for $150,000.
- Each wing raises the Peak Mastery ceiling by one tier (IX, then X). It gives no stats, PP, Cash or items, so finite power stays finite.
- It is one-time and finite: two wings. It is paid through the existing incremental ledger (`v02-wing-N`), counted in `spentCents` and the refund authority, and rejected on tamper (an unpaid wing, a wing below the final home, or a wing outside 3.0).
- Horizon shows "Build Legacy Wing N: $have/$price" as a legacy goal, and each built wing becomes a career milestone.

**Evidence** (`stage4-compare.json`, medians; challenger / 3.0 / 3.0 with even funding):
- Returning players at 1000 sets: Cash $192,757 / $192,757 / $11,752, and 0 / 0 / 1 wings.
- Active players never reach the final home by 1000 sets, so nothing changes for them.
- The second wing is out of reach by 1000 sets on purpose: it is a goal past 1000 sets.

**Limits.**
- Not seen in the browser: a fresh career cannot reach Home 8. The reducer, validation, Horizon and milestone tests cover it.
- To retune, change `LEGACY_WING_CENTS` in `incrementalV02/economy.ts`.

## Evidence: actual reducer careers to 1000 sets

The runs cover 3 seeds × active/returning habits. Every checkpoint reloads and is refused by the other three profiles. The producer is `node --import tsx scripts/economy-pilot/incremental3.ts <out>`.
- `critical-path/rpg-incremental3-9d44f7c9/stage1-compare.json`: SHA-256 `c672af9e9c8f77a210a26c1189677a73efb9b350c9fa24d2e93c8f8d46ab4473`.
- `critical-path/rpg-incremental3-9d44f7c9/stage2-compare.json`: SHA-256 `f3c6e2788c641f0c25923957650f17deb4c395cc5142078915b2d5d51d78a42a`.
- `critical-path/rpg-incremental3-9d44f7c9/stage3-compare.json`, with the Legendary guarantee and collection columns: SHA-256 `ff5d0b8516662f9e77aeca7d91dc24ee621b13f0cc5f62efae4cb0550090741e`.

The table shows medians as challenger / 3.0 / 3.0 with even funding of all Cash. The "Peak" column applies to 3.0 only and gives the sum of tiers, then the best tier.

| sets | habit | Home | Cash $ | Peak tiers (sum, best) | Stats sum | Earned PP |
|---|---|---|---|---|---|---|
| 300 | active | 5 / 5 / 6 | 13,527 / 13,527 / 177 | 6, II | 90 / 90 / 90 | 144 |
| 300 | returning | 6 / 6 / 7 | 26,236 / 26,236 / 242 | 6, II | 90 | 144 |
| 600 | active | 6 / 6 / 7 | 33,054 / 33,054 / 272 | 12, IV | 90 | 216 |
| 600 | returning | 7 / 7 / 8 | 81,657 / 81,657 / 604 | 12–15, IV–V | 90 | 216 |
| 1000 | active | 7 / 7 / 8 | 63,646 / 63,646 / 537 | 18, VI | 90 | 216 |
| 1000 | returning | 8 / 8 / 8 | 192,757 / 192,757 / 86,752 | 19–21, VII | 90 | 216 |

Drills after the cap: 41 in the challenger against 166 in 3.0 by 1000 sets. The sponsor rate is $60/h everywhere.

## Cap and Cash proposal (Owner decision)

I compared three options.

1. **Bounded stat extension past 30.** Rejected. It changes the stat authority and the 11 SP balance, and it inflates power.
2. **Peak Mastery: recognition-only, bounded by Home.** Implemented above.
   - Payoff: drills and trainers matter again after 300 sets, there is an identity and there are milestones.
   - Tradeoff: no power reward, so some players will feel less pull from it.
3. **Voluntary Cash investment through existing Home buys (even funding), with Home gating Peak.** Implemented above.
   - Payoff: idle Cash at 600 sets falls from $33k–82k to under $1k, and players are one home further.
   - Tradeoff: a returning player at 1000 sets who has finished Home 8 still holds about $87k. That is the next dead zone.

**Recommended:** adopt options 2 and 3 together as the 3.0 TEST candidate. The bounds are:
- 8 tiers;
- the Home N cap;
- no stat, PP, Cash or item reward;
- the original sponsor rates;
- challenger prices.

**Stop criteria.** Revert by removing the flag; nothing else depends on it. Stop or retune if any of these happen:
- any stat, rank, PP or sponsor change shows up in the 3.0 checkpoints;
- the median active player reaches tier VIII before 1000 sets, or has no tier by 600 sets;
- idle Cash at 600 sets goes back above $10k with funding available;
- playtesters report Peak drills as a chore rather than a goal.

## Checks

- `npx tsc --noEmit -p .` is clean.
- `node scripts/lint-static.mjs`: 0 issues (952 + 72 files).
- Stage 4 focused vitest, which adds the Legacy Wing tests: 193 files passed, 1 skipped; 1058 tests passed. Log `focused-tests-stage4.log`, SHA-256 `a65cffd3f818d6d1843aa2d5248051282179a936297f4c9fd0be692fad3a1d94`. Evidence `stage4-compare.json`, SHA-256 `5b1174dc5cdb2945aee0418658a136ea73c9a6e44f6781996f11f1279253640d`.
- Stage 3 focused vitest, which adds bplus and the new `scripts/economy-pilot/incremental3.test.ts`: 193 files passed, 1 skipped; 1056 tests passed. Log `focused-tests-stage3.log`, SHA-256 `00853a2242ea7c3fb7caa56caf7575418c0968a362e80f5dc16cb8b3498d3d31`. Typecheck, lint and build pass again.
- Stages 1–2 focused vitest over peakMastery, economyPilot, incrementalV02, liveSettlement, waveX2, athleteMastery9, v10c, scripts/economy-pilot and the launcher: 181 files passed, 1 skipped; 988 tests passed. This includes 7 new tests in `peakMastery/peakMastery.test.tsx`. The launcher test file also passes (27 tests).
- The log is `focused-tests.log`, SHA-256 `4c1070992dc05128868fc1ec8fb176eec88d4cc855c78a67252cc38c703f5528`.
- `npx vite build` passed, and `dist` was removed afterwards.
- Browser check at 375 px:
  - A fresh 3.0 career shows the banner in EN and RU with no overflow, using its own IndexedDB.
  - "Fund all trainers evenly: +29 levels for $181.74" bought trainers to 7/7/7/7/6 and left exactly the quoted $3.26.
  - Not seen in the browser: Peak Mastery at the cap, because a fresh career is not capped. It is covered by render and reducer tests.

## Shared files (SigmaDot)

- `v10c/development.ts`: the drill start at the cap, gated by the 3.0 mark.
- `bplus/archive.ts`: the marker, plus the Legendary guarantee in `settleCase` and its replay (gated by the 3.0 mark).
- `bplus/ArchivePanels.tsx`: the draw label.
- `economyPilot/profileMarker.ts` and `economyPilot/rewards.ts`.
- `incrementalV02`: `economy.ts`, `state.ts`, `IncHomePanel.tsx`, `incV02.css`, and the new `homeFunding.ts`.
- `liveSettlement`: `candidateSave.ts`, `candidateCareer.ts`, `UnifiedCareer.tsx`.
- `athleteMastery9/techniqueMasteryFlag.ts`.
- `waveX2`: `HomeDrill.tsx`, `homeDrill.css`, `WaveX2Home.tsx`, `WaveX2CareerView.tsx` (the drill-sheet prop), `careerHorizonPlan.ts`, `careerMilestones.ts`.
- New `peakMastery/`.
- Scripts: `scripts/economy-pilot/playable.ts`, the new `incremental3.ts`, and the launcher.

Every change is gated by the 3.0 mark or profile.

## Next stages (not done here)

- Lower-tier collections stay incomplete after the Crown: tiers 1–3 hold 11 of 60. These are collectible only by choosing lower-tier cases.
