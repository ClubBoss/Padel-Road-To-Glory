# Meaningful long-term progression: payoff wave (Claude), handoff

- **Checkout:** `alpha-payoff-claude-109d3d0f`.
- **Branch:** `local/alpha-payoff-claude-109d3d0f`.
- **Baseline and rollback:** 109d3d0f769a70b57e32e104a635da508559a8f1 (tree 88898917cbc4ae72413f5d2966983a84857dff8a). I verified it before starting.
- **Candidate:** the single local commit that contains this file.

Nothing was pushed, deployed, or written to Atlas/HQ.

No XP, price, reward, PP, cap, eligibility, economy or sporting rule changed. Saves, settlement, ordinary/default/Quick/protected/frozen replay and the free path are untouched. Every new number is read from the rule that already decides it.

## Where long careers run dry (read from the current rules, not estimated)

| System | What pays off | Where it stops | Source |
|---|---|---|---|
| Development points | Long Athlete level 12, 25, 45 | About **74 sets** (809 XP at ~11 XP a set). Levels 46–100 (until ~300 sets) bring rank names only. | `LONG_ATHLETE_POINT_LEVELS` |
| Partner growth | 4 ranks; Live axis bonus up to +2/+2/+1 | Rank 4 needs 94 chemistry, 15 sets, 9 wins: about **15–25 sets per partner** (+2 chemistry a set). With 3 partners that is about 60 sets in all. | `partnerGrowth.ts`, `deltaEngine.ts:809` |
| Elite tour cases | One earned case per elite tour | **9 cases** in all (`ELITE_CASE_CAP`). After that, elite tours pay nothing new. | `v10b/rewards.ts`, `v10d/career.ts` |
| Sponsor | $6 → $60/h, one step per club title | **Flat at the Crown** ($60/h). | `deltaEngine.ts` RATES |
| Audience | Fans^0.85 | About $30/h at 1,000 fans, $108/h at 4,500, $300/h at 15,000. | `audienceRate` |
| Set purse | Post-Crown ordinary win | $68. | FRONTIERS |
| Home | 8 homes × 5 trainers × 25 levels; the move needs all five maxed | Cumulative cost (trainers plus move): home 2 **$5.5k**, home 3 **$29k**, home 4 **$132k**, home 5 **$573k**, home 6 **$2.5M**, home 7 **$10.6M**, home 8 **$45M**, all trainers in home 8 **$184M**. With ~$170/h of passive income, reaching home 5 takes about 3,400 hours. | `PHASE2_V2` r = 1.06 |

These numbers come from a throwaway script over the economy functions, deleted before the commit. The real 16-set save matches them: the Home card reads "$5,007 more", which is $5,486 of trainers and move minus the cash and bank on hand, at $16.52/h.

## What changed for the player (one candidate)

1. **Partner development has a visible, exact payoff.**
   - The partner goal now states the Live bonus the next rank actually adds. The number comes from asking the same `getPartnerGrowth` rule that the Live setup reads, for example "+1 Power for Mateo in every set together".
   - Its progress bar moves with every set together: chemistry, sets and wins all count toward it, not wins alone.
   - Once a partnership is complete (Championship Pair), the horizon names the **next partner already played with**, which is the only switch `switchDeltaPartner` accepts. It shows their real bonus, for example "Develop Sofia too: Trusted Duo (chemistry 60/68, sets 3/5, wins 1/2) · Sofia adds +1 Power, +1 Control at this rank". The arrow opens Athlete → Partner. This is a real second pairing with a different specialty, not a label.
2. **Partner rank-ups now appear in the Welcome back summary**, for example "Mateo and you are now a Trusted Duo: stronger together on court".
   - The snapshot gains two optional fields. Older snapshots stay readable and show no partner line, and a change of partner never produces one.
3. **Home evolution is measured honestly.**
   - "Move to X" counts real trainer levels (for example 61/120) instead of "tracks at max (0/5)", which did not move until a whole track was finished.
   - It shows the exact Cash still needed: the trainers plus the move at the existing price ladder, minus the Cash and home bank on hand. It also shows what home earns per hour (sponsor plus audience).
   - The "last home (1/8)" goal and the "Live in every home" legacy goal are removed. Under the current prices they would take hundreds of thousands of hours, so they were false aspirations.
4. **The elite tour payoff is stated truthfully:** "each elite tour won opens an earned equipment case (N of 9 left)". After the 9th case it reads "more elite tours add only to your record".

## Evidence (technical proof only, no human acceptance)

- **Real Unified save, 16 sets, EN and RU at 375 px, no horizontal overflow:**
  - The horizon shows "Move to Shared Flat: trainer levels 0/120 · $5,007 more … $16.52/h" and "Mateo: become a Circuit Tandem (wins 4/5) · +1 Power for Mateo in every set together". The last-home goal is gone.
  - The Welcome back card shows "Вы с Mateo теперь «Надёжный дуэт»" after an earlier snapshot was set to a lower rank.
- **Tests:**
  - The exact home plan cost against `price`/`movePrice`, including the bank.
  - Partner gain and requirement progress.
  - A second partner is offered only when the existing switch accepts them.
  - The elite-case line before and at the cap.
  - The partner return line, including older snapshots and a changed partner.
- **Targeted checks:**
  - `tsc` clean.
  - Static lint: 0 issues.
  - vitest on `waveX2`, `incrementalV02`, `road7Experience` and the unified journey test: 112 files, 661 passed and 8 skipped.
  - `vite build` passed.
  - No full regression or career rerun.

## Files

- `src/experimental/waveX2/careerLegacy.ts`: `partnerStep`, `nextPartnerToDevelop`, `partnerFirstName`, `PARTNER_RANK_NAMES`, `eliteCasesLeft`; the unreachable all-homes record is removed.
- `src/experimental/waveX2/careerHorizonPlan.ts`: `nextHomePlan`, the honest next-home goal, the `'partner'` route; the last-home goal is removed.
- `src/experimental/waveX2/returnSummary.ts`: the optional partner rank in the snapshot and the partner line.
- `src/experimental/waveX2/CareerHorizonCard.tsx`: the "Partners" action label.
- `src/experimental/waveX2/WaveX2CareerView.tsx` (**shared**): +1 route, `partner → goFromControl('athlete', k, 'partner')`. It uses the same navigation as the existing Sofia journal link. No layout, sport or partner-selection change: the player still switches partner on the Partner screen. Antigravity and SigmaDot should note it.
- Tests: `careerLegacy.test.tsx`, `careerHorizon.test.tsx`.

## Owner GO choices (economy or XP policy; not implemented)

1. **Home price curve.** Homes 5–8 are out of reach (cumulative $573k → $184M against ~$60–300/h). Options:
   - (a) a flatter trainer ladder after home 3, for example r = 1.03;
   - (b) passive income that grows with each home;
   - (c) show only four homes in the Closed Alpha.
2. **Sponsor after the Crown.** The rate is flat at $60/h. Option: one step per Arena medal, mastery or elite tour, for example +$12/h each, up to a new cap.
3. **Development points after level 45** (about 74 sets). Option: one point every 10 levels from 55 to 95 (5 more), or a smaller long-tail reward such as PP.
4. **Partner depth.** Growth ends after about 15–25 sets per partner. Option: one or two long-partnership ranks, for example 50 and 100 sets together. The sporting value of any new bonus is SigmaDot's call.
5. **Elite case cap (9).** Options: raise it, or convert later elite tours into PP or cosmetics.
6. Still open from earlier waves: rank cosmetics, and tying home moves to titles won.
