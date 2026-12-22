# Incremental life, home and long-term motivation: handoff

Branch `local/claude-incremental-life-e11550ef`. Code commit be1f764ff2b029d24f15ac646e462d804598173f; this handoff is the commit after it. Built on e11550ef (the Unified Closed Alpha REVIEW named in the Atlas Owner View). **Rollback: e11550ef.** If the whole wave is set aside, the KEEP fallback is 5ba2f2c9.

This branch is local only. Nothing has been pushed, merged, deployed or released. Every change appears only in the dedicated Unified Closed Alpha profile (`unifiedAlpha1=1` with its full flag set, loopback `/playtest`). There is one exception: the corrected Long Athlete level line also appears in other profiles that have Long Athlete on. No economy rate, price, reward, fan formula, sponsor rate, XP value or sporting rule changed. No new currency, permanent bonus or XP system was added.

## What changed for the player

| Where | Before | Now |
|---|---|---|
| Home, top (after a long absence) | Nothing said what had changed. The passive bank had to be found lower down on Home. | **Welcome back** card, shown when the player returns after 15 minutes or more. It lists what changed since the last session began: titles, Arena medals, sets and wins, athlete level, development points, training ranks, new items, fans and a home move. It also offers the existing **Collect** action for the passive bank and names the next goal with one button. It never collects, trains or plays by itself, and it can be closed. |
| Home, trophy shelf | Success lived in numbers spread over four screens. The room stays at 1/8 however well the player does on court. | Four title places, filled as clubs are won. Arena medals appear after the first medal; a ★ marks cup mastery. A reputation line shows fans, fame, sponsor $/h, audience $/h and title defences. The shelf also shows athlete level, home and best gear grade. |
| Home, career horizon | Goals were split across Career, Athlete and the gym, and nothing said what the next title is worth. | **This season**: up to three goals. The next title set says what it really brings (for example "sponsor $12/h → $24/h · fame ×2 → ×3 · opens Coastal Masters"). After the Crown it moves on to Arena medals, then cup mastery. It also shows the next home ("trainers at Lv 25, 0/5") and the closest curated outfit with its real Live bonus. **Long term**: the next development point (Long Athlete levels 12/25/45, about how many sets away), the Crown, and the last home. Each goal has one arrow button that opens the existing screen: Matchday, Athlete, Gear, Career, or Home gym upgrades with the section opened. |
| Home gym, athlete line | In the Long Athlete profile it said "Athlete Lv 8 · all development points earned", although three more points remain. | "Athlete Lv 8 168/172 XP · next development point at Lv 12". When the last point is earned it says so. |

Each "brings" line is computed with the same functions that settlement and the home already use: `nextIncomeRate`, `sponsorCentsH`, `famePermille` with unique milestones, `tierCap` and `levelsPerTier`, `alphaOutfitBonus`'s curated styles, and the Long Athlete thresholds. The "about N sets" figure is an estimate (11 XP per set, the average of a 12 XP win and a 10 XP loss) and is worded "about".

The return summary is presentation memory only. It uses two snapshots in `localStorage`: "seen", which follows every saved change, and "session", which records the career as it stood when the current session began. It never feeds settlement or saves. A missing or malformed snapshot simply shows no card. The hook lives in the always-mounted career view, so time spent on other tabs is not counted as being away.

## Files

New, all under `src/experimental/waveX2/`:
- `careerHorizonPlan.ts`
- `CareerHorizonCard.tsx`
- `returnSummary.ts`
- `ReturnSummaryCard.tsx`
- `TrophyShelf.tsx`
- `HomeLifeSection.tsx`
- `careerHorizon.test.tsx`

Small edits to shared files, so Antigravity and SigmaDot should take note:
- `WaveX2Home.tsx`: one optional `returnPanel` prop, rendered above the next-match ticket (+4 lines).
- `WaveX2CareerView.tsx`: the Unified gate, the return hook, a routes object, `openHomeUpgrades`, the section placed at the start of the incremental panel, and the athlete passed to `IncHomePanel`.
- `incrementalV02/IncHomePanel.tsx`: an optional `rpg` field on `IncrementalProp`, and the Long Athlete branch of the level line.

## Evidence (technical proof)

- Unit tests (`careerHorizon.test.tsx`, 9 tests) cover:
  - Goals from first win to after the Crown, including Arena medals and mastery, and finished goals dropping out.
  - The exact sponsor, fame and next-club line.
  - The Long Athlete point goal and where its progress bar starts.
  - No point goal without Long Athlete once level 8 is reached.
  - Route buttons only where a route is supplied, in EN and RU.
  - Trophy shelf markup.
  - Snapshot validation.
  - Session logic: nothing under 15 minutes, a report after 3 hours, and an empty report in the next session.
  - The card performs no action while rendering, and hides Collect when there is less than $1.
- In the app, on a disposable 16-set Unified career built only through lawful Quick settlement (1 title, Long Athlete level 8, 168 XP, 108 fans), at 375 px:
  - The Welcome back card listed the session's changes.
  - Collect moved cash from $477.10 to $479.36 through the existing op, with the receipt "Collected $2.26".
  - The horizon arrows opened the gym upgrades and the Gear tab.
  - The RU texts fit.
- Consolidated check on be1f764f: `tsc` clean, static lint 0 issues, vitest 437 files / 2166 tests passed (1 file and 11 tests skipped as before), `vite build` passed.

## AI assessment, not human acceptance

The Home screen now answers three questions on its own: what happened, what to do next, and what it is worth. Before, a player at 16 sets had to visit four screens to learn that the next title doubles the sponsor and that a development point arrives in about 4 sets. No player has tested it yet. The horizon card is still long on a phone. Antigravity may want to fold it or restyle it.

## Gaps that remain (not done here, and why)

1. **Home tier is still decoupled from sporting success** (Product Map: home and gym progression).
   - Moving home needs all five trainers at the tier cap plus the move price, and these rules are approved economy.
   - The shelf and the horizon make success visible at home, but the room itself only changes when the player moves.
   - Linking a move to titles would be an economy change, so it needs a Manager decision.
   - A bounded experiment could be "a cleared club lowers the move gate by one trainer". It is not implemented.
2. **No new post-cap milestones beyond the existing ones** (A4/A5/E5 horizon).
   - After the Long Athlete points, cup mastery, all homes and the full collection, the horizon has nothing left.
   - Repeat titles count toward reputation but grant nothing, by design ("future season system").
   - Seasonal reputation needs an approved rule.
3. **Sponsors after the Crown**: the sponsor rate tops out at four titles (`RATES` has 6 steps). There is no truthful next sponsor step after the Crown, so the horizon does not invent one.
4. **Daily loop friction**:
   - The return card lifts Collect to the top. Buying trainer upgrades is still done row by row in the gym.
   - A "spend as planned" action using the existing `planBankInvestment` would be the next step. It was not added, so that no important decision is made for the player.
5. **Presentation**: the shelf and horizon use existing `x2-card` styles and lucide icons only, so Antigravity owns the visual pass. The trophy places would suit art.

## Coordination

- **SigmaDot**: no sporting, settlement or integration code changed. The only touch to integration is passing `convergence.rpg` to the Home panel.
- **Antigravity**: three new Home cards and one prop in `WaveX2Home.tsx`. No CSS files changed.
