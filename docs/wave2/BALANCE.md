# Wave II sporting balance

**Decision requested: keep rewarded Live Auto gated.** This study compares the unchanged canonical and live kernels. The controlled fixtures and both longitudinal policies use B+ rewards and synthetic save identities. They do not write any storage or change economy or sporting parameters.

## Method

- The canonical comparator is the live branch's actual `prepareDeltaMatch → lockDeltaTactic → settleDeltaMatch` path. Live Auto uses the current `LiveMatchRecorder`, pair-relative scale, and zero manual input. Both start with the same frozen draft and slot seed. The kernels derive separate internal random streams from that slot. The comparison pairs whole sets.
- The existing [Masterclass V comparison](../live-practice-masterclass-v.md) supplied the pair-relative scale and showed the prior advanced fixture at 98% canonical and 62% live. The Wave II study extends that comparison using actual recorder schedules and frozen draft seeds.
- The matrix pins both named ordinary opponents and the named champion at each of four frontiers. Its diagnostic variants hold one setup fixed while changing the permanent attribute allocation, equipped tier/slots, partner, tactic, or Control talent/signature. These controlled setups are fixtures, including granted gear and qualification. The slot specializations mix different total bonuses. Only the longitudinal runs establish that a sequence is reachable through normal free choices.
- Discovery uses 16 identities per fixture. Holdout uses 40 disjoint identities per fixture. Progression uses 16 more disjoint identities per policy, run from fresh saves for up to 48 sets. The checked-in runner defines all three seed ranges. The controlled fixtures reuse cohort seeds across cells for matched comparisons, so pooled percentages are descriptive and the cells are correlated.
- The same fixed scripted Assisted Control policy from Wave I is sampled at selected early, middle, and champion fixtures. It pulses lateral movement and aim from the live ball state. Its outcome reflects that driver and the kernel, with no claim about real player skill.
- Longitudinal policies choose Balanced, play the default ordinary rotation until qualified, then attempt the reachable champion. After title four, the runs use canonical ordinary fixtures. Neither route exercises cups or tours. Ordinary runs start one short free Home program and advance the clock 15 minutes between sets, collect income, spend eligible earned PP on one Sport Case, equip the strongest owned item per slot by summed bonus, and spend XP on the lowest permanent axis when affordable. The low-engagement policy does those housekeeping actions once per three sets across an eight-hour clock jump. No paid items, donated resources, preloaded experience or simulated human retention.
- Live progression sends winner and final game score into the existing B+ calculator through the Wave I in-memory test technique. It discards the transient receipt and never supplies legacy events. This study verifies the sporting and reward response, while save and authority need their own evidence. Complete paired rows enter the point, game, set and reward-rate denominators. An unfinished slot stays in the raw evidence and censors its trajectory, with no assumed winner or fallback rewards. Milestone medians are among runs reaching the milestone within the horizon.
- Trace evidence includes one complete matched sample per holdout cell, recording the canonical sequence of point winners, scores and shot types, and replaying the live record to the same point winners, score and outcome digest. Full per-seed scores, outcome counts, rewards, milestone set numbers, and limit failures are in the raw report.

## Reproduce

With repo dependencies installed, run from the candidate worktree:

```sh
npx --no-install tsx scripts/wave2-balance.ts > wave2-balance.json
node scripts/wave2-balance-summary.mjs wave2-balance.json
npx --no-install tsx scripts/wave2-balance-replay.ts wave2-balance.json > wave2-balance-replay.json
```

The first runner accepts `--quick` for a smoke sample. The replay command checks whether captured out-of-bounds points do finish on the same kernel after the current verification limit. Replaying past the limit is diagnostic and does not mint or pay a record. Values below use a full run on Node.js 24.2.0.

## Match record limit

The recorder accepts at most 5,400 ticks for a single attempt. Crown title fixture `1796800405045:delta:1` (setup digest `1b7d1b166a69f7`) reproduced the boundary in pure Auto. Attempt index 27 starts from point seed `2739249336` with Alex serving first from deuce. It has 109 racket contacts at tick 5,400 and legally ends at tick 5,540 with contact 111 and a far direct-wall result. Completing the set outside the report's settlement path produced 32 attempts, a 1–4 loss and record ID `037744db469daf`. `verifyLiveRecord` rejected it as `limits`, with `recoverable: false`.

This completion boundary is separate from outcome calibration. Before rewarded activation, decide how to represent or recover unusually long legitimate attempts within the verification budget. Keep the recorded result and replay validation truthful, and budget CPU and memory before changing the bound.

A second occurrence censored low-engagement trajectory `1796820414159` before the settlement of set 18. Its point seed `339637495` replayed to tick 6,119 with 127 contacts and a far direct-wall result. The long-point diagnostic reproduced both cases under the frozen kernel. Discovery completed 479 of 480 paired Auto sets, holdout 1,200 of 1,200. The affected low-engagement run remains in the denominator for milestone attainment.

## Sporting and career decisions

- **Live compresses the strength response.** The regional-title weak, balanced and strong fixtures moved from 0% / 20% / 95% canonical wins to 5% / 37.5% / 70% live. Point rates also compressed, from 28.7% / 43.5% / 61.3% to 40.3% / 46.1% / 53.1%. The signal appears in discovery and holdout. At the same permanent attribute total, Control specialization led Power and Agility in this regional fixture. The kit and talent probes do not establish a general attribute ranking.
- **The aggregate hides opposing swings.** Ordinary match win rate falls 11.6 percentage points across the eight baseline rivals while title win rate rises 10.6 points across the four champions. Nora & Sam are a notable exception to the ordinary-match pattern. The two samples disagree on the direction for that one fixture, so the reversal needs its own independent check. Regional and Coastal title fixtures both become easier across cohorts. A universal win-rate boost or B+ reward adjustment would move some of these fixtures in the wrong direction.
- **Free early progression still worked in the tested policies, with a slower gear cadence in the ordinary policy.** All 32 live trajectories reached a first win and an earned case. Ordinary first purchased Sport Case was two sets later, title three 3.5 sets later by the reached-only median, and title-four attainment by set 48 was 13/16 live versus 8/16 canonical. Low-engagement first purchased case remained at 13 sets by median, title-four attainment was 2/16 live versus 0/16 canonical, and one live career could not settle set 18. These cohorts and the 48-set horizon cannot establish the complete free path under live rewards.
- **Smallest follow-up candidate.** After the attempt-boundary decision, compare one steeper pair-relative projection against the current mapping in a disposable experiment using fresh discovery and holdout ranges. Recheck the weak-to-strong slope, kit acquisition, and stage-specific ordinary/title samples. Preserve B+ payouts and the kernel. If the rival or tactic differences survive that comparison, isolate the style interaction using fixed setups before proposing changes. Current court-side preference and selected talents are stored in setup metadata, but the live driver does not apply side fit or talent effects.

## Evidence

The benchmark ran at `a8175c4` with an empty diff in runtime and dependency files against `150af1763a88261692450a1ffcb5e55035d736e9`. Thirty live holdout samples plus three Assisted samples verified by replay with matching per-point winners. Typecheck and static lint passed. The full run and replay diagnostic exited zero with limit cases preserved separately.

| Artifact in the local Wave II Balance evidence folder | SHA-256 |
| --- | --- |
| `wave2-balance.json` | `52125fa371b6d0aedc3f41d45ba9a1bfbbf108d90ef1e849265482fdc9403da4` |
| `wave2-balance-replay.json` | `72d2b1b56256cdf02ff552dad9bef160d8e6311b12be7b7f2e92286fdf5dec51` |
| `wave2-balance-limit-log.txt` | `ed38abd2094541ab30ee4b93a7a26242a877adb70800505ef7c3361f5b5a42b1` |

C denotes canonical Auto. L denotes Live Auto. Pair gap is the mean of the three hero-weighted effective pair deltas, in career attribute units. Discordance lists canonical-only wins and live-only wins on the same slot identities.

### Matched sporting cells

| Fixture | Rival | Pair gap | Discovery sets C / L | Holdout point / game / set C | Holdout point / game / set L | Assist point / game / set | Holdout pairs | Discordant C / L | Most common scores C | Most common scores L |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| s1-0 | Mia & Leo | 1.3 | 81.3% / 50.0% | 57.6% / 65.9% / 85.0% | 53.3% / 59.2% / 67.5% | 55.5% / 60.8% / 75.0% | 40 | 12 / 5 | 4-2 × 10, 4-1 × 9, 4-0 × 8 | 4-1 × 10, 4-2 × 8, 4-0 × 6 |
| s1-1 | Nora & Sam | -0.1 | 50.0% / 43.8% | 49.2% / 49.0% / 50.0% | 54.7% / 59.3% / 70.0% | — | 40 | 6 / 14 | 1-4 × 9, 4-2 × 6, 5-3 × 4 | 4-2 × 9, 4-1 × 7, 4-5 × 5 |
| s1-champion | Inez & Dani | -2.4 | 6.3% / 6.3% | 35.9% / 24.8% / 2.5% | 40.1% / 30.2% / 7.5% | — | 40 | 1 / 3 | 1-4 × 19, 2-4 × 13, 0-4 × 6 | 1-4 × 19, 2-4 × 5, 0-4 × 5 |
| s2-0 | Lina & Hugo | 1.5 | 87.5% / 68.8% | 59.4% / 71.6% / 90.0% | 54.5% / 58.3% / 72.5% | — | 40 | 10 / 3 | 4-1 × 13, 4-0 × 10, 4-2 × 8 | 4-2 × 10, 5-4 × 6, 5-3 × 5 |
| s2-1 | Rafa & Bea | 1.1 | 93.8% / 93.8% | 58.1% / 67.6% / 85.0% | 55.6% / 60.5% / 72.5% | — | 40 | 9 / 4 | 4-1 × 10, 4-2 × 9, 4-0 × 9 | 4-2 × 11, 4-0 × 9, 5-4 × 6 |
| s2-champion | Camila & Diego | -1.5 | 31.3% / 43.8% | 43.5% / 37.8% / 20.0% | 46.1% / 42.3% / 37.5% | — | 40 | 3 / 10 | 2-4 × 12, 1-4 × 9, 4-5 × 5 | 1-4 × 13, 4-2 × 6, 2-4 × 5 |
| s3-0 | Marcos & Elena | 1.9 | 100.0% / 87.5% | 64.1% / 81.1% / 100.0% | 53.4% / 57.1% / 75.0% | 56.2% / 60.8% / 82.5% | 40 | 10 / 0 | 4-0 × 18, 4-1 × 11, 4-2 × 8 | 5-4 × 9, 4-2 × 9, 4-0 × 5 |
| s3-1 | Nadia & Victor | 1.2 | 100.0% / 75.0% | 58.4% / 67.9% / 80.0% | 53.4% / 57.7% / 70.0% | — | 40 | 12 / 8 | 4-1 × 12, 4-0 × 10, 4-2 × 6 | 4-2 × 11, 4-1 × 8, 5-3 × 4 |
| s3-champion | Valeria & Tomas | -1.1 | 50.0% / 68.8% | 46.8% / 44.7% / 35.0% | 48.7% / 50.2% / 52.5% | — | 40 | 8 / 15 | 4-2 × 7, 1-4 × 7, 3-5 × 6 | 4-2 × 10, 1-4 × 8, 3-5 × 6 |
| s4-0 | Bruno & Alba | 1.6 | 100.0% / 81.3% | 62.8% / 77.2% / 92.5% | 56.1% / 61.5% / 80.0% | — | 40 | 7 / 2 | 4-1 × 15, 4-0 × 14, 4-2 × 5 | 4-2 × 11, 4-0 × 7, 5-4 × 6 |
| s4-1 | Santi & Clara | 1.2 | 100.0% / 75.0% | 61.0% / 72.9% / 90.0% | 54.5% / 60.3% / 72.5% | — | 40 | 8 / 1 | 4-0 × 14, 4-1 × 9, 4-2 × 7 | 4-2 × 9, 4-0 × 8, 4-1 × 6 |
| s4-champion | Helena & Marco | -1.4 | 53.3% / 33.3% | 46.4% / 44.5% / 32.5% | 48.2% / 44.5% / 35.0% | — | 40 | 9 / 10 | 4-5 × 8, 1-4 × 6, 2-4 × 6 | 1-4 × 8, 2-4 × 7, 4-2 × 6 |
| weak | Camila & Diego | -3.9 | 0.0% / 0.0% | 28.7% / 11.6% / 0.0% | 40.3% / 29.4% / 5.0% | — | 40 | 0 / 2 | 0-4 × 20, 1-4 × 19, 2-4 × 1 | 1-4 × 12, 0-4 × 8, 2-4 × 8 |
| strong | Camila & Diego | 1.5 | 100.0% / 56.3% | 61.3% / 75.1% / 95.0% | 53.1% / 57.3% / 70.0% | — | 40 | 11 / 1 | 4-1 × 14, 4-0 × 11, 4-2 × 9 | 4-2 × 12, 5-3 × 6, 2-4 × 5 |
| power | Camila & Diego | -1.5 | 31.3% / 12.5% | 42.6% / 34.5% / 15.0% | 44.1% / 38.2% / 22.5% | — | 40 | 6 / 9 | 2-4 × 15, 1-4 × 10, 0-4 × 5 | 1-4 × 11, 2-4 × 9, 4-5 × 6 |
| agility | Camila & Diego | -1.5 | 12.5% / 12.5% | 42.1% / 33.2% / 10.0% | 45.9% / 41.0% / 30.0% | — | 40 | 3 / 11 | 1-4 × 17, 4-5 × 6, 3-5 × 5 | 4-5 × 8, 1-4 × 8, 0-4 × 7 |
| control | Camila & Diego | -1.5 | 31.3% / 62.5% | 44.8% / 40.3% / 25.0% | 51.0% / 51.6% / 52.5% | — | 40 | 6 / 17 | 2-4 × 12, 4-5 × 5, 0-4 × 5 | 4-2 × 11, 3-5 × 7, 4-5 × 4 |
| bare | Camila & Diego | -3.6 | 0.0% / 6.3% | 31.5% / 17.3% / 0.0% | 39.8% / 29.0% / 10.0% | — | 40 | 0 / 4 | 1-4 × 20, 0-4 × 14, 2-4 × 4 | 1-4 × 16, 0-4 × 8, 2-4 × 7 |
| tier1 | Camila & Diego | -2.2 | 6.3% / 37.5% | 38.9% / 27.1% / 5.0% | 44.4% / 37.6% / 25.0% | — | 40 | 2 / 10 | 1-4 × 15, 2-4 × 14, 0-4 × 7 | 2-4 × 8, 1-4 × 8, 4-2 × 8 |
| mobility | Camila & Diego | -2.9 | 6.3% / 6.3% | 34.7% / 19.0% / 0.0% | 41.1% / 32.4% / 20.0% | — | 40 | 0 / 8 | 1-4 × 16, 0-4 × 14, 2-4 × 8 | 1-4 × 14, 0-4 × 10, 4-2 × 6 |
| racket | Camila & Diego | -2.5 | 12.5% / 12.5% | 37.3% / 24.4% / 5.0% | 45.0% / 40.1% / 25.0% | — | 40 | 2 / 10 | 1-4 × 19, 0-4 × 9, 2-4 × 7 | 2-4 × 12, 1-4 × 7, 4-2 × 4 |
| sofia-defense | Camila & Diego | -1.4 | 6.3% / 12.5% | 39.1% / 25.8% / 5.0% | 44.8% / 39.6% / 30.0% | 51.3% / 54.0% / 55.0% | 40 | 2 / 12 | 1-4 × 13, 0-4 × 12, 2-4 × 8 | 1-4 × 10, 3-5 × 6, 2-4 × 6 |
| sofia-balanced | Camila & Diego | -1.4 | 31.3% / 31.3% | 41.0% / 32.5% / 10.0% | 47.1% / 44.1% / 37.5% | — | 40 | 3 / 14 | 1-4 × 13, 2-4 × 7, 3-5 × 6 | 1-4 × 9, 4-2 × 6, 2-4 × 6 |
| mateo-defense | Camila & Diego | -1.5 | 18.8% / 31.3% | 40.4% / 30.6% / 10.0% | 44.2% / 36.9% / 20.0% | — | 40 | 4 / 8 | 1-4 × 15, 2-4 × 13, 0-4 × 5 | 1-4 × 10, 0-4 × 7, 2-4 × 5 |
| mateo-pressure | Camila & Diego | -1.5 | 31.3% / 43.8% | 42.7% / 36.4% / 15.0% | 47.9% / 45.8% / 42.5% | — | 40 | 3 / 14 | 2-4 × 12, 1-4 × 11, 3-5 × 6 | 4-2 × 9, 2-4 × 7, 1-4 × 6 |
| control-talent | Camila & Diego | -1.5 | 31.3% / 43.8% | 43.8% / 38.8% / 22.5% | 46.1% / 42.3% / 37.5% | — | 40 | 4 / 10 | 1-4 × 11, 2-4 × 10, 4-2 × 6 | 1-4 × 13, 4-2 × 6, 2-4 × 5 |
| lucas-pressure | Valeria & Tomas | -1.0 | 12.5% / 75.0% | 45.9% / 40.2% / 27.5% | 52.0% / 51.8% / 52.5% | — | 40 | 8 / 18 | 2-4 × 11, 1-4 × 11, 4-2 × 5 | 2-4 × 9, 4-2 × 6, 5-3 × 5 |
| lucas-balanced | Valeria & Tomas | -1.0 | 31.3% / 68.8% | 45.1% / 40.0% / 22.5% | 49.2% / 48.7% / 45.0% | — | 40 | 8 / 17 | 1-4 × 9, 2-4 × 7, 4-5 × 6 | 2-4 × 7, 1-4 × 6, 5-4 × 5 |
| coastal-mateo-pressure | Valeria & Tomas | -1.1 | 25.0% / 37.5% | 47.2% / 43.6% / 32.5% | 49.1% / 48.1% / 45.0% | — | 40 | 8 / 13 | 2-4 × 10, 1-4 × 10, 4-5 × 4 | 1-4 × 10, 4-5 × 5, 5-3 × 5 |
| s4-top-gear | Helena & Marco | -0.8 | 50.0% / 62.5% | 51.9% / 55.7% / 62.5% | 49.8% / 51.3% / 55.0% | — | 40 | 13 / 10 | 4-1 × 8, 5-3 × 8, 2-4 × 6 | 5-3 × 8, 2-4 × 8, 4-2 × 8 |

All 12 baseline rival fixtures. C 53.1% / 57.7% / 63.5%, L 51.7% / 53.6% / 59.4%. Cash cents / XP / earned cases / PP / eligibility per set C 4676.46 / 22.67 / 0.64 / 7.28 / 0.96, L 4762.75 / 22.62 / 0.59 / 6.54 / 0.95.
Eight ordinary baseline rivals. C 58.5% / 68.6% / 84.1%, L 54.5% / 59.2% / 72.5%. Cash cents / XP / earned cases / PP / eligibility per set C 3818.00 / 21.95 / 0.84 / 9.52 / 0.98, L 3379.13 / 20.39 / 0.72 / 7.93 / 0.97.
Four baseline title opponents. C 43.7% / 38.7% / 22.5%, L 45.9% / 42.2% / 33.1%. Cash cents / XP / earned cases / PP / eligibility per set C 6393.38 / 24.13 / 0.22 / 2.81 / 0.91, L 7530.00 / 27.08 / 0.33 / 3.75 / 0.93.
One trace per completed fixture: 30 live samples. Median 7.3 minutes of kernel time at 1×, range 4.9–14.4. Match presentation delays and clock, input and device overhead are outside that tally.

### Progression milestones

**ordinary**

| Milestone | Canonical reached (median sets) | Live reached (median sets) |
| --- | --- | --- |
| firstWin | 16/16 (1) | 16/16 (1) |
| qualification | 16/16 (2) | 16/16 (3) |
| title1 | 16/16 (7) | 16/16 (8) |
| title2 | 16/16 (16.5) | 16/16 (17) |
| title3 | 16/16 (25) | 16/16 (28.5) |
| title4 | 8/16 (44) | 13/16 (41) |
| earnedCase | 16/16 (1) | 16/16 (1) |
| sportCase | 16/16 (10) | 16/16 (12) |
| threeOwned | 16/16 (6.5) | 16/16 (8) |
| sixEquipped | 15/16 (19) | 16/16 (23.5) |
| tier2Owned | 16/16 (9) | 16/16 (11) |

| Sets | Mode | Runs | Stage | Wins | Cash cents | XP | Eligible sets | PP spent | Earned / purchased cases | Unique items |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 12 | canonical | 16 | 1.1 | 4.7 | 26560.0 | 246.3 | 11.0 | 15.8 | 4.7 / 0.8 | 5.4 |
| 12 | live | 16 | 0.9 | 4.3 | 24236.3 | 235.3 | 11.0 | 10.5 | 4.3 / 0.6 | 4.8 |
| 24 | canonical | 16 | 2.4 | 8.3 | 74930.0 | 489.4 | 21.7 | 57.8 | 8.3 / 2.0 | 10.0 |
| 24 | live | 16 | 2.3 | 7.8 | 67008.8 | 469.1 | 21.7 | 46.5 | 7.8 / 1.8 | 9.3 |
| 48 | canonical | 16 | 3.5 | 13.8 | 177353.5 | 853.3 | 37.6 | 124.5 | 11.5 / 3.4 | 14.0 |
| 48 | live | 16 | 3.8 | 15.9 | 176602.9 | 865.9 | 39.6 | 140.3 | 11.8 / 3.8 | 14.2 |

**low-engagement**

| Milestone | Canonical reached (median sets) | Live reached (median sets) |
| --- | --- | --- |
| firstWin | 16/16 (1) | 16/16 (1) |
| qualification | 16/16 (2) | 16/16 (2.5) |
| title1 | 16/16 (8) | 15/16 (7) |
| title2 | 16/16 (19) | 15/16 (21) |
| title3 | 13/16 (38) | 15/16 (38) |
| title4 | 0/16 | 2/16 (45.5) |
| earnedCase | 16/16 (1) | 16/16 (1) |
| sportCase | 16/16 (13) | 16/16 (13) |
| threeOwned | 16/16 (8) | 16/16 (7) |
| sixEquipped | 13/16 (22) | 14/16 (28) |
| tier2Owned | 16/16 (11) | 15/16 (11) |

| Sets | Mode | Runs | Stage | Wins | Cash cents | XP | Eligible sets | PP spent | Earned / purchased cases | Unique items |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 12 | canonical | 16 | 1.1 | 4.3 | 24017.5 | 238.5 | 10.7 | 3.0 | 4.3 / 0.3 | 4.5 |
| 12 | live | 16 | 0.9 | 3.9 | 22371.3 | 228.2 | 10.7 | 3.8 | 3.9 / 0.3 | 4.1 |
| 24 | canonical | 16 | 1.9 | 6.8 | 57972.5 | 447.4 | 20.4 | 42.0 | 6.8 / 1.6 | 8.3 |
| 24 | live | 15 | 1.7 | 6.4 | 56414.7 | 446.1 | 21.3 | 40.8 | 6.4 / 1.6 | 7.9 |
| 48 | canonical | 16 | 2.8 | 9.8 | 138963.8 | 815.2 | 38.5 | 98.3 | 9.8 / 3.1 | 12.1 |
| 48 | live | 15 | 3.1 | 10.5 | 149480.0 | 844.0 | 40.8 | 96.8 | 10.5 / 3.0 | 12.9 |
