# Road to 7.0: progression and reward experience (Claude), handoff

- **Checkout:** `alpha-road7-claude-1c953ef0`.
- **Branch:** `local/alpha-road7-claude-1c953ef0`.
- **Baseline and rollback:** 1c953ef089b4a5523988063bec67ad0cc7505315 (tree 93cdb48a84c1e67ce1e0a8299f5a5eb140148aca). I verified it before starting.
- **Code commit:** 12b0580705efd87c07f68fe41af6eeb644bbbbdc. This handoff is the commit after it.

The branch is local only: nothing is pushed or promoted, and the Atlas was not edited. No XP, price, reward, PP, cap, eligibility or economy rule changed. Save format, settlement, protected matches and the free path are untouched. Every change appears only in the Unified Closed Alpha Home cards.

## Dead zones found (on the real 16-set Unified save and on synthetic 0 to 1000-set careers in tests)

1. **Counter goals with no sporting choice.** Several goals only counted things and gave the player nothing to choose:
   - "25 sets with Mateo"
   - "Defend club titles 5 times"
   - "Complete 10 Arena tours"
   - "Beat each current club pair (1/2)"
   - "Complete the tier 1 collection (4/18)"
2. **Goal buttons only opened a screen.** After the Crown, "Win a medal in each Arena cup" and "Master the Arena cups" went to Career. The player then had to find the cup and select it by hand. The same was true of the rival goals.
3. **Partner attachment was invisible as a goal.** Partner growth rank already makes the partner stronger in the Live setup (`getPartnerGrowth` in `sportingSetup.ts`). No goal said what the next rank needs.
4. **Pacing (diagnosed, not changed):**
   - The last development point arrives around 74 sets.
   - Level 100 arrives around 300 sets (11 XP a set).
   - Moving home depends only on trainer levels.
   - The sponsor rate stops rising at the Crown.
   - These are economy and policy questions. They are listed under decisions below.

## What changed for the player

| Before | Now |
|---|---|
| "Beat each current club pair (1/2)" | **"Beat Lina & Hugo: first meeting"** (or "for the first time (0–3 so far)"). The arrow opens Matchday with that pair already chosen. |
| "Turn the X rivalry around" opened a screen | The same goal now opens Matchday with that pair chosen. |
| "Win a medal in each Arena cup" / "Master the Arena cups (n/3)" | **"Win the Glass Cup (1/3 Arena medals)"**, then **"Master the Overhead Cup: meet its objective"**. Each opens Matchday with the cup chosen, using the same path as the Career cup cards. |
| Title set ready | The title goal opens Matchday with the title set chosen. |
| "Complete N Arena tours" | Named tours in order: Styles tour, elite Styles, Mastery tour, elite Mastery. Elite counts come only after all four. |
| "N sets with partner" | **"Mateo: become a Circuit Tandem (wins 4/5)"**, with "Mateo plays stronger in every set together". This is the existing partner growth rank, which the Live setup already reads. |
| "Complete the tier N collection (x/y)" | **"Gear aim: Epic racket, tier 2"**: one concrete unowned item of the current case tier or below that clearly outclasses what is worn in its slot. Items still arrive only through existing cases. |
| "Defend club titles N times" | Removed as a goal. Title defences stay in the Reputation line. |

A preselected Matchday choice never starts a match. Before preselecting, the button checks that the existing `matchIntent` selector accepts the choice and that no draft or tour is active.

**Less administration:** the Next goal and the Welcome back card can now take the player straight to the prepared opponent or cup. This removes the Home → Matchday → find-the-pair or Career → Arena → cup steps.

## Evidence (technical proof only)

- **Real save, EN and RU at 375 px.** The Legacy group read "Beat Lina & Hugo: first meeting · Gear aim: Epic racket, tier 2 · Mateo: become a Circuit Tandem (wins 4/5)". Tapping the first goal opened Matchday with Lina & Hugo chosen. The save still showed `matchSeq` 16 and `draft` null, so no match had started.
- **Tests:**
  - Named tour order, including when elite counts begin.
  - Gear aim and partner rank text.
  - Rival goals carry the exact choice, and only for selectable current-club pairs.
  - Cups are named after the Crown.
  - 250- and 1000-set careers have no counter-only goals and still have open sporting goals.
- **Targeted checks:**
  - `tsc` clean.
  - Static lint: 0 issues.
  - vitest on `waveX2`, `incrementalV02` and the unified journey test: 110 files, 649 tests passed.
  - `vite build` passed.
  - No full regression was run.

## Files

- `src/experimental/waveX2/careerLegacy.ts`: selectable rival goals, named tours, `gearAspiration`, partner rank goal, `selectable`.
- `src/experimental/waveX2/careerHorizonPlan.ts`: `choice` on goals; title, cup medal and cup mastery choices.
- `src/experimental/waveX2/CareerHorizonCard.tsx`: `HorizonRoutes.choose`.
- `src/experimental/waveX2/HomeLifeSection.tsx` and `ReturnSummaryCard.tsx`: the next goal uses its choice.
- `src/experimental/waveX2/WaveX2CareerView.tsx` (**shared**): +6 lines. `homeLifeRoutes.choose` uses the existing `chooseMatchday`, exactly as `onOpenArenaCup` does. For SigmaDot and Antigravity to note; no layout or sporting change.
- Tests: `careerLegacy.test.tsx`, `careerHorizon.test.tsx`.

## Remaining decisions (not implemented; need Manager or Owner authorisation)

1. Long Athlete pacing: level 100 arrives around 300 sets. Should it be stretched toward 1000?
2. Sponsor steps after the Crown, for example for Arena medals or tours.
3. Linking a home move to titles won, for example one fewer trainer at the cap per cleared club.
4. A bulk "raise every trainer" button. Per-trainer max buys and the funded bank plan already exist, so I judged the gain too small for a change to the shared `IncHomePanel.tsx`.
5. Cosmetic recognition for athlete ranks.
