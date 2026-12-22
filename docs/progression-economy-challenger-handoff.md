# Progression & economy finalization: conservative challenger

Baseline `2f706e9f97507352c7590d6fa0d6e2b0db910fd7` (tree 945071e2). Branch `local/progression-economy-challenger-2f706e9f`, one local commit, not pushed. This is a local TEST candidate. Making it permanent needs a separate Owner GO. The ordinary economy is unchanged, and so are the Premium Economy pilot (integrated in 89502cfb) and its existing 30/100/300/600-set evidence.

## What the challenger is

The challenger is an isolated variant of the Premium Economy pilot. Open it with `premiumEconomyTest1=1&premiumEconomyChallenger1=1` on the dedicated Unified URL, or with the launcher option `--unified-premium-economy-challenger` (default port 5945; the already serving 5944 ordinary review stays untouched). The sealed launcher also accepts this explicit profile.

- **Accessible Home.** Home prices are the same guarded prices as the pilot (`homePilotV1`).
- **Bounded trainers.** This is the new pinned config `phase2-200-economy-challenger-v1`, pin `116c1744c9b4c5`, built as `PHASE2_ECONOMY_CHALLENGER_V1 = pilot + yieldTaperV1 {fromTier:2, everyTiers:2}`.
  - Homes 1–2 match the pilot.
  - After that, the per-level gain halves every two homes: Homes 3–4 at +50, 5–6 at +25, 7–8 at +12 permille per level.
  - Every level still adds. The last level reaches about 11.1x, against 21.75x in the pilot.
  - `validIncConfig` accepts only this exact taper, and only together with `homePilotV1`.
- **Earned PP milestones.** These are unchanged: the same elite and late milestones, +24 PP each, capped at 216, with the same fail-closed replay ledger.
- **Original passive income.** There is no achievement sponsor supplement. `pilotSponsorBonusCentsH` returns 0 for a challenger archive. No new sponsor rate is activated.
- **Isolation.**
  - The challenger has its own DB suffix: `…_premium_economy_test_v1_premium_economy_challenger_v1`.
  - Its archive carries the mark `economyChallengerV1:1`. That mark is valid only together with `economyPilotV1:1` and is set only on a fresh career.
  - The inc configId and pin must match the challenger.
  - The ordinary profile and the pilot refuse a challenger save, and the challenger refuses theirs. A relabelled or stripped save is refused too.
  - The `EconomyProfile = boolean | 'challenger'` type is threaded through incrementalV02 state, extension, candidateSave, CandidateCareer (option `economyChallenger`), UnifiedCareer and the URL gate.

## Player-facing improvements

1. **The challenger profile itself.** Home moves are as accessible as in the pilot, trainers are bounded so late drills don't snowball, PP is earned through milestones, and the sponsor income is the original one. A banner in EN and RU says what the career is.
2. **The athlete-at-peak dead zone is named where the player plans.** Both isolated economy profiles get this; the ordinary profile is untouched.
   - Once Power, Agility and Control are all 30, the next-home Horizon goal leads with "Athlete at peak (30/30/30): trainer levels now build the home, not rank".
   - The Home trainer summary shows "Athlete at peak · builds the home N/5", or "· final home", instead of nothing.
3. **Long-term goals for the challenger.** It inherits the pilot's post-Crown goals with no new system: the earned-PP legacy goals in Horizon and the elite PP line.

## Evidence: actual reducer careers, 600 sets

Evidence is in `critical-path/progression-economy-challenger-2f706e9f/`:
- `challenger-compare.json`, SHA-256 `d6ad1b28dc4a5ad082633069e83c959f8d814e53f0f0db535227eb49665a6eb5`.
- Producer: `node --import tsx scripts/economy-pilot/challenger.ts <out>`.
- Method: 3 seeds × active/returning habits × baseline/pilot/challenger, using the `playable.ts` policy. Every checkpoint reloads the career and is refused by the other two profiles.

The table shows medians as baseline / pilot / challenger.

| sets | habit | Home | Cash $ | Sponsor ¢/h | Trainer bonus effort | Earned PP |
|---|---|---|---|---|---|---|
| 30 | active | 1/1/1 | 509/515/515 | 4200/4200/4200 | 21/103/103 | 0/0/0 |
| 100 | active | 1/3/3 | 2139/2707/2659 | 6000/13200/6000 | 270/779/760 | 0/0/0 |
| 100 | returning | 2/4/4 | 3945/4834/4445 | 6000/13200/6000 | 389/977/895 | 0/0/0 |
| 300 | active | 2/5/5 | 12559/14254/13527 | 6000/16800/6000 | 2921/3906/3134 | 0/144/144 |
| 300 | returning | 3/6/6 | 24980/32373/26236 | 6000/16800/6000 | 4086/4745/3458 | 0/144/144 |
| 600 | active | 3/6/6 | 32296/35017/33054 | 6000/16800/6000 | 2921/3906/3134 | 0/216/216 |
| 600 | returning | 3/7/7 | 78933/96735/81657 | 6000/16800/6000 | 4086/4745/3458 | 0/216/216 |

What the numbers show:
- The challenger keeps the pilot's Home pace: Home 5–7 by 300–600 sets, against 2–3 at baseline.
- It earns the same 216 PP.
- Passive income stays at the original rate of $60/h, against $168/h in the pilot.
- Trainer effort lands between baseline and pilot.

## Dead zones found, and what remains

- **Axes reach 30/30/30 by about 300 sets in every profile.** After that, drills and trainers add no rank, and the trainer bonus effort stops growing; this is the flat 300→600 column. The challenger now says so on Home and in Horizon. It does not invent a new sink.
- **Idle cash.** Cash still piles up late: $33k–82k at 600 sets in the challenger. Turning it into something meaningful would need either a new sink or more value per Home. Both are economy changes, so they are left for an Owner decision.

## Checks

- `npx tsc --noEmit -p .` is clean.
- `node scripts/lint-static.mjs`: 0 issues.
- Focused vitest over economyPilot, incrementalV02, liveSettlement, waveX2, athleteMastery9, scripts/economy-pilot and scripts/local-career-profile.test.mjs: 177 files passed, 1 skipped; 966 tests passed, 10 skipped. This includes the new `liveSettlement/economyChallengerProfile.test.ts` (5 tests) and a launcher test. The log is at `focused-tests.log`, SHA-256 `1d6ad1964a2aca81d42e49fc2933707d7c42640f2b43034c357422ef6df2bc4f`.
- `npx vite build` passed, and `dist` was removed afterwards.
- Browser check at 375 px:
  - Fresh challenger career in EN and RU: the banner shows, the page width is 375 with no overflow, and the IndexedDB name is separate.
  - Not seen in the browser: the peak cue, because a fresh career is not at peak. Unit tests cover it.

## Integration boundaries (SigmaDot)

Shared files touched:
- `bplus/archive.ts`: optional marker and validation.
- `liveSettlement/candidateSave.ts`, `candidateCareer.ts` and `UnifiedCareer.tsx`: profile binding.
- `incrementalV02/state.ts`, `economy.ts`, `extension.ts` and `IncHomePanel.tsx`: the summary cue.
- `waveX2/careerHorizonPlan.ts`: the next-home brings line.
- `economyPilot/*` and `athleteMastery9/techniqueMasteryFlag.ts`.

In each of these, the ordinary and pilot behaviour is unchanged, which the existing pilot tests confirm. There is no new save schema for existing careers.
