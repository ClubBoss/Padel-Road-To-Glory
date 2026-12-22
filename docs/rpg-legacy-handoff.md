# Long-term RPG, legacy and career evolution: handoff

- **Branch:** `local/claude-rpg-legacy-c7db871c`.
- **Code commit:** 9eb9c212720863f93323f9f00f6e51c55c46e870. This handoff is the commit after it.
- **Base:** the integrated Closed Alpha c7db871c, which already includes Incremental Life.
- **Rollback:** c7db871c.

The branch is local only. Nothing has been pushed, merged, deployed or released, and the Atlas was not edited. Everything appears only in the Unified Closed Alpha profile. There is no change to any reward, price, cap, sponsor rate, XP value, eligibility rule or sporting rule. Athlete XP remains the single progression authority. Ranks are names for Long Athlete level bands, not a second XP track. No new XP system, talent tree, seasonal reset or separate objective board was added.

**Shared files:** this wave does not touch `WaveX2Home.tsx`, `IncHomePanel.tsx` or `WaveX2CareerView.tsx`. All changes stay inside the Home cards from the Incremental Life wave.

## What a long career looked like before

- The last development point arrives at Long Athlete level 45, after about 74 sets.
- Level 100 arrives after about 300 sets, at 11 XP a set (a 12 XP win and a 10 XP loss averaged).
- Levels 46 to 100 meant nothing.
- After the Crown, the horizon offered only Arena medals, cup mastery and the last home.
- At 250 sets, most players would have run out of named goals.

## What changed for the player

| Area | Now |
|---|---|
| Career phase (A5, B1) | The trophy shelf opens with the phase. **Early career** lasts until the first title. **Rising on the circuit** covers titles 1–3. **Crown champion** follows the Crown. **Legendary career** begins once the Crown, all three Arena medals and every development point are won. A one-line description of each phase sits in Career story. |
| Levels toward 100 (B2, B3) | A rank for each band: Club regular (Lv 8), Circuit contender (12), Tour professional (25), Established champion (45), Veteran star (60), Elite athlete (75), Hall of Fame candidate (90), Padel legend (100). The rank shows on the shelf. The next rank shows under Legacy ("Rank: Veteran star at Lv 60, about N sets") once no development point is left before it. The Welcome back card says "New rank: …". Ranks give recognition only. |
| Legacy records after the goals run out (B4, E3–E6) | One open step per family, all built from existing records. Finishing a step brings up the next one in the same family. The families are listed below this table. |
| Story from real events (B5) | An optional **Career story** shows the sets played with the current partner and the wins together. It also shows the toughest rivalry (a losing record over at least 3 sets) and the best one. |
| Achievement leads to the next objective (E6) | Ladders always name the next step. The Welcome back card names the next goal, which can be a legacy step once the season and long-term goals are done. |

The legacy families are:
- Beat every pair you can reach.
- Turn the worst losing rivalry around.
- Master every Arena cup.
- Arena tours: 1, 3, 10, 25, 50.
- Elite tours: 1, 3, 10, 25.
- Complete the next collection tier.
- Sets with your partner: 10 up to 1000.
- Title defences: 1 up to 100.
- Live in every home (after the Crown).

The horizon card keeps the earlier layout: one Next goal, with the rest under "More career goals". It now has a third group there, **Legacy** (at most 3 entries).

## Evidence (technical proof)

- `careerLegacy.test.tsx` builds synthetic careers at 0, 30, 80, 250 and 1000 sets. They are evidence only and are never written to a save. The tests check that:
  - The phases come out as early, intermediate, champion, legendary and legendary.
  - Every stage has open goals.
  - The 250-set career still has rank 90, cup mastery, tours 10, elite 3 and defences 25.
  - The 1000-set career, past level 100, still has a rivalry to turn, 50 tours, 25 elite tours and 100 defences.
  - Ranks come only from Athlete level. Without Long Athlete they stop at level 8.
  - Each finished tour step leads to the next step.
  - The story uses only recorded rivalries and partner sets.
  - The cards render in English and Russian.
- I checked the real 16-set Unified career, built only through lawful Quick settlement, in the app at 375 px:
  - The shelf shows "Rising on the circuit · Club regular".
  - Career story: "16 sets with Mateo, 4 won together · Toughest rivalry: Inez & Dani, 1–12".
  - Legacy: "Beat every pair you can reach (4/6) · Complete the tier 1 collection (4/18) · 25 sets with Mateo (16/25)".
- Consolidated check on 9eb9c212:
  - `tsc` is clean.
  - Static lint found 0 issues.
  - vitest: 439 files and 2180 tests passed.
  - `vite build` passed.

## AI assessment (not human acceptance)

A player now always has a named next step at every stage up to about 1000 sets, and each step is a sporting act: beating a pair, a tour, a defence, a collection tier. Two parts are counters by nature: sets with your partner and title defences. Both use widely spaced steps. No player has tested whether ranks without rewards feel meaningful.

## Decisions for the Manager (proposals, not implemented, all reversible)

1. **Pacing toward 1000 sets.** At the approved Long Athlete curve, level 100 arrives at about 300 sets.
   - To spread 100 levels over about 1000 sets, the curve's growth would rise from 2% to about 3.3% per level. Levels 12, 25 and 45 would also move later, unless the point levels are re-pinned by XP.
   - This changes progression pacing, so it needs approval. A safe experiment is a separate flag on a disposable namespace.
2. **Sponsor relevance after the Crown.** The sponsor rate stops rising at four titles, because `RATES` has six steps.
   - Proposal: count each first Arena medal and each tour milestone as a sponsor step, capped at one or two extra steps.
   - This is an economy change, so it needs approval.
3. **Home linked to sporting success.** Moving home still depends only on trainer levels and the move price.
   - Proposal: each cleared club lowers the move gate by one trainer. This needs economy approval.
4. **Less trainer administration.** Upgrades are bought one trainer row at a time.
   - Proposal: one button, "Upgrade all trainers as far as cash allows". It would apply the existing `buy … max` operation per track, cheapest first, and the player would always confirm.
   - It needs an edit to `IncHomePanel.tsx`, which is shared with Antigravity, so it was not made in this wave.
5. **Rank recognition with cosmetics.** Ranks could later unlock existing kit colours or trophy art. That counts as a reward change, so it needs approval.

## Coordination

- **SigmaDot:** no sport, settlement or integration code changed.
- **Antigravity:** the phase line, the rank, the optional Career story and the Legacy group use existing `x2-card` and `x2-details` styles and lucide icons. They are ready for a visual pass. The rank names would suit badges.
