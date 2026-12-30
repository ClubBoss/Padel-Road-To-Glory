# Independent Visual, UX & Live Court Re-Evaluation (`antigravity/review-2`)

- **Reviewed commit**: `497597d3c5d1c07430c722b6fb9bd1e5482f5793` (`HEAD^{tree}`: `89087115611e1c6af17152976580d5a942b3a019`)
- **Comparison baseline (`review-1`)**: `02ec61279f540a8f0f15603b904d1ee4b6b0f0d9` (`antigravity/review-1`)
- **Branch**: `antigravity/review-2` (read-only evaluation; zero edits to `src/`, `scripts/`, or existing `docs/`)
- **Viewports audited**: `320x568` and `390x664` via `scripts/qa/atlas-screen-refresh.mjs` against the same Wave 3 fixture index
- **Scoring scale**: Same strict `0–10` rubric per criterion (`Next`, `Beauty`, `Style`, `Density`, `Read` → `/50` total, `/10` average; no `9` or `10` unless store-page ready as-is)

## Executive Summary

- **Average score before (`review-1`)**: **`6.08 / 10`** (`30.41 / 50` on the 71 matched screens; `30.38 / 50` across all 73 Review-1 screens)
- **Average score after (`review-2`)**: **`6.76 / 10`** (`33.82 / 50` across the 71 captured screens)
- **Net lift**: **`+0.68 / 10`** (`+3.41 / 50`). **34 of 71 screens improved**, **37 unchanged**, **0 regressed**.
- **Floor lift**: The worst screen jumped from `3.8 / 10` (`19/50` on `UX-S28` and `UX-S36`) to `5.4 / 10` (`27/50` on `UX-S30` and `UX-S29`). The broken `UX-S07 stopped-receipt` capture at `320x568` now passes cleanly.
- **What could not be checked**: 19 registered screens (`17` pre-existing `UNKNOWN` carriers without deterministic fixtures, including `UX-S60` and physical iOS/VoiceOver, plus **2 newly failing capture screens**: `UX-U15` and `UX-S69`, where all 8 practice routes timed out waiting on `wx-own-warmup-dialog` after PR #258 changed Practice to a hub sheet).

| Biggest Wins (`review-1` → `review-2`) | | |
| :---: | :---: | :---: |
| `UX-S28` Compare (`3.8 → 7.0`) | `UX-S36` Court stats (`3.8 → 6.8`) | `UX-S24` First win (`5.2 → 7.4`) |
| ![S28](antigravity-review-2-img/imp-s28-compare-320.jpg) | ![S36](antigravity-review-2-img/imp-s36-stats-320.jpg) | ![S24](antigravity-review-2-img/imp-s24-first-win-390.jpg) |
| `UX-S17` Scout (`5.2 → 7.6`) | `UX-S18` Preparation (`5.4 → 7.4`) | `UX-S10` Home funding (`4.8 → 7.0`) |
| ![S17](antigravity-review-2-img/imp-s17-scout-320.jpg) | ![S18](antigravity-review-2-img/imp-s18-prepare-320.jpg) | ![S10](antigravity-review-2-img/imp-s10-funding-390.jpg) |

---

## 1. Screen-by-Screen Scores (Old vs. New)

Every captured screen below was visually inspected at both `320x568` and `390x664`.

| ID | Screen | Old (`/10`) | New (`N/B/S/D/R`) | New (`/10`) | Δ | Why (visible in `497597d3` captures) |
| --- | --- | ---: | --- | ---: | ---: | --- |
| `UX-S01` | Create/edit athlete (`edit`) | `7.4` (37) | 8/7/6/8/8 (**37**) | `7.4` | `0.0` | Unchanged; portrait still cuts flat behind `Alex`, glossy orb swatches and `COLOUR` vs `$` remain. |
| `UX-S02` | Story illustration (`chapter-scene`) | `6.8` (34) | 8/7/5/7/7 (**34**) | `6.8` | `0.0` | Unchanged; tilted standings card still covers the bell tower clock face. |
| `UX-S03` | Home fresh (`fresh`) | `6.4` (32) | 8/6/5/6/7 (**32**) | `6.4` | `0.0` | Unchanged; small isometric room isolated in wide charcoal margins, unexplained `1/8` and `○-○-🏆`. |
| `UX-S04` | Home early (`early`) | `6.2` (31) | 8/6/5/6/6 (**31**) | `6.2` | `0.0` | Unchanged; `$719 to go` omits destination, `REGIONAL CLAY CIRCUIT` wraps awkwardly at `320px`. |
| `UX-S05` | Home late (`late-ordinary`) | `6.2` (31) | 8/6/5/6/6 (**31**) | `6.2` | `0.0` | Unchanged; still room `1/8` over bleak `0–38` with clipped dark card sliver peeking behind bottom dock. |
| `UX-S06` | Living Home (`living-room`, `active`) | `5.6` (28) | 5/6/5/6/6 (**28**) | `5.6` | `0.0` | Unchanged; fresh Living Home still has no `Train` button, yellow `Trial` pill stays in header, push-ups clip gift box/bed on `320px`. |
| `UX-S07` | Living exercise (`active`, `stop`, `receipt`) | `5.0` (25) | 7/6/6/7/7 (**33**) | `6.6` | **`+1.6`** | `stopped-receipt` now passes at `320x568` with `✓ Push-ups, 5 min. Effort saved` clearly above the fold under `Start training · Free`, and `Drive` unified; `Training now / Matches never use it` still wraps tightly at `320px`. |
| `UX-S08` | Home training sheet (`drill`) | `5.0` (25) | 8/7/7/6/6 (**34**) | `6.8` | **`+1.8`** | Dark 3D dumbbells replaced with illustrated push-up art, single gold CTA in focus with other sessions folded, unified `Drive` and canonical colours; raw `25.7 → 26.7 m/s` and bottom jump links remain. |
| `UX-S09` | Home invest sheet (`invest`) | `5.6` (28) | 6/5/4/6/7 (**28**) | `5.6` | `0.0` | Unchanged; three clashing thumbnail styles and static-looking `Review` / `Fund` text labels remain. |
| `UX-S10` | Home funding (`funding`) | `4.8` (24) | 8/8/7/6/6 (**35**) | `7.0` | **`+2.2`** | Harsh dark-purple sidebars removed with full-bleed warm `Shared Flat` image; redundant progress/budget blocks collapsed into one plain progress bar (`All 5 stations to Lv 25 · 0 of 120` + `$555.50 still to save`). |
| `UX-S11` | Home shop (`decor`) | `6.4` (32) | 8/8/7/7/8 (**38**) | `7.6` | **`+1.2`** | Switched to a clean 3×2 grid so `$18,000` and `$40,000` sit cleanly inside their cards at both `320x568` and `390x664`; roofline still slightly cropped in preview. |
| `UX-S12` | Home trophy cabinet (`cabinet`) | `6.0` (30) | 5/5/6/7/7 (**30**) | `6.0` | `0.0` | Unchanged; still shows `1 earned titles` over a single card with mostly empty dimmed backdrop. |
| `UX-S13` | Home goals (`goals`) | `6.6` (33) | 8/6/6/6/7 (**33**) | `6.6` | `0.0` | Unchanged; bottom `Club champion` still shows 7 unexplained empty circles beside `6 / 26`. |
| `UX-S14` | Sponsor offers (`offers`) | `6.0` (30) | 7/6/6/5/6 (**30**) | `6.0` | `0.0` | Unchanged; piles `Bond 0/5`, `0/3 kept`, `18 sets`, and `Aggression` with cramped bottom-right `Accept` boxes. |
| `UX-S15` | Home More (`more`) | `5.6` (28) | 6/5/4/6/7 (**28**) | `5.6` | `0.0` | Unchanged; five clashing icon genres in one drawer duplicating Athlete/Career routes. |
| `UX-S16` | Matchday (`ordinary`, `title`) | `7.2` (36) | 8/8/7/6/7 (**36**) | `7.2` | `0.0` | `Practice` now says `Shots · friendly set`, but portraits still hard-cut on teal bar, `GAME PLAN` vanishes at `320px`, and `0–7` stays inside `STANDARD` on title. |
| `UX-S17` | Matchday Scout (`scout`) | `5.2` (26) | 8/7/8/8/7 (**38**) | `7.6` | **`+2.4`** | Major win: opens with rival faces, `DEEP LOBBERS`, and one plain counter line (`Step up and take the net early. Aggression answers them.`); `m/s` & `cm` cleanly folded into `Court numbers (m/s & cm)`. |
| `UX-S18` | Matchday Preparation (`prepare`) | `5.4` (27) | 8/7/8/7/7 (**37**) | `7.4` | **`+2.0`** | Major win: rivals (including new pair `Lina & Hugo`) and `PLAY SET` come first, `Set speed` is an unmistakable green selected switch (`✓ Standard · 1×`), stacked grey bars replaced by compact 3-tile row, `Tactics & match notes` intact at `320px`. |
| `UX-S19` | Auto court (`actual-court`) | `5.8` (29) | 7/8/7/7/7 (**36**) | `7.2` | **`+1.4`** | Scoreboard now names `Camila & Diego`, top bar drops the redundant gear icon for one pause button, `Mateo` shortened, slimmer nameplates, and crisp dark ball halo; unused bottom wooden plank bar still wastes ~12% height. |
| `UX-S21` | Court pause (`pause`) | `6.6` (33) | 8/6/7/7/7 (**35**) | `7.0` | **`+0.4`** | Sound and settings buttons integrated cleanly beside `Resume`, opponent name shown on scoreboard; header still shows only Mateo's face next to `Title Final paused` and four unlabeled `%` bars. |
| `UX-S23` | Defeat result (`title-loss-receipt`) | `7.0` (35) | 8/7/7/6/7 (**35**) | `7.0` | `0.0` | Unchanged; still shows two competing rematch buttons (`Rematch · Defence` AND `REMATCH`) and wraps `Alex & Mateo Vega` at `320px`. |
| `UX-S24` | First win (`first-win`) | `5.2` (26) | 8/7/6/8/8 (**37**) | `7.4` | **`+2.2`** | Severe `390x664` fold bug fixed: result, score, road, gains, full uncut chest, and `Open case` all sit cleanly above the fold at both `320x568` and `390x664` with zero `More below` strip; pirate chest art and `Alex & Mateo Vega` wrap remain. |
| `UX-S25` | Result details (`win`, `loss`) | `4.4` (22) | 6/6/7/8/7 (**34**) | `6.8` | **`+2.4`** | Engineering debug log (`Active sim` / `No intervention recorded`) replaced by 4-tile sport facts (`Longest rally`, `Winners`, `Misses`, `Points`) + `Review final point`; still sparse below the two accordions. |
| `UX-S26` | Earned aggregate receipt (`aggregate`) | `7.0` (35) | 8/7/6/7/7 (**35**) | `7.0` | `0.0` | Unchanged; cryptic green `—` square on shorts icon and two-decimal `+0.81 / +0.09` deltas remain. |
| `UX-S27` | Gear main (`gear`) | `6.6` (33) | 8/7/5/6/7 (**33**) | `6.6` | `0.0` | Unchanged; `Starter` still overlaps slot icons and `Backyard` card still peeks clipped behind bottom dock on `390px`. |
| `UX-S28` | Gear compare (`owned-compare`) | `3.8` (19) | 8/6/7/7/7 (**35**) | `7.0` | **`+3.2`** | Largest single jump: clipping bug fixed so both compared items, `Drive`/`Movement`/`Accuracy` deltas (no more `Running`), and `EQUIP` all fit on one screen at `320x568` and `390x664`; `COMPARE` heading barely touches top bar at `320px`. |
| `UX-S29` | Cases store (`case-store`) | `5.4` (27) | 7/5/4/5/6 (**27**) | `5.4` | `0.0` | Unchanged — still displays your `32 PP` balance right where shoppers expect the `24 PP` price, and still uses the wooden pirate chest. |
| `UX-S30` | Collection by slot (`slot-catalogue`) | `4.6` (23) | 4/4/6/6/7 (**27**) | `5.4` | **`+0.8`** | Tab bar (`Catalogue \| My sets`) no longer jumps vertically, but the 5 locked rackets still show identical grey silhouettes with garbled pseudo-text and no visible source label on the grid tiles. |
| `UX-S31` | Collection by set (`set-catalogue`) | `6.4` (32) | 7/6/7/7/8 (**35**) | `7.0` | **`+0.6`** | Tab bar stays rock-steady across `Catalogue` and `My sets`; unexplained blue `/` corner icon on owned items remains. |
| `UX-S32` | Older series quote (`older-quote`) | `4.4` (22) | 8/6/6/6/8 (**34**) | `6.8` | **`+2.4`** | Price (`12 PP`) moved into the hero slot (`Have 98 PP · 86 PP left` cleanly fits `320px`), both `BUY AND OPEN · 12 PP` and `KEEP 98 PP` stay in view at both sizes, odds & `"not guaranteed"` preserved; pirate chest and dense target copy remain. |
| `UX-S34` | Gear upgrade / copies (`copies`) | `4.6` (23) | 7/6/7/7/8 (**35**) | `7.0` | **`+2.4`** | Lifted out of nested scrolled accordions into clean `Levels` tab, showing `+12% item bonus` preview for Level 2. |
| `UX-S35` | Fit kit sheet (`fit`) | `4.4` (22) | 7/6/7/7/7 (**34**) | `6.8` | **`+2.4`** | All 6 slots (including `Grip`) fit in one row and `APPLY THIS KIT` is always visible; at `320px` initial scroll places the top tab bar just above the viewport edge. |
| `UX-S36` | Kit / Court stats (`stats`) | `3.8` (19) | 6/6/7/7/8 (**34**) | `6.8` | **`+3.0`** | Eliminated `"No gear bonus"` 3× and replaced with `You vs Camila & Diego` benchmark bars (`Drive`, `Movement`, `Accuracy`); still lacks a direct `Train` or `Fit kit` button below the bars. |
| `UX-S37` | Ordinary Training (`training`) | `5.0` (25) | 8/7/7/6/6 (**34**) | `6.8` | **`+1.8`** | Illustrated push-up art, unified canonical colours/icons/`Drive`, one gold CTA with other sessions folded; tiny red `+3` sliver still peeks under the dock at `320px` and olive SP banner stays muted. |
| `UX-S38` | Living Training list (`living-chooser`) | `6.6` (33) | 8/7/7/6/5 (**33**) | `6.6` | `0.0` | `Drive` replaced `Shot pace`, but `Training details` is still sliced in half at the bottom of `320x568`, exercise tiles still hide current levels, and `Skipping rope` still has no rope. |
| `UX-S39` | Attribute sheet (`attributes`) | `6.0` (30) | 7/6/7/6/7 (**33**) | `6.6` | **`+0.6`** | Canonical icons, colours, and court words (`Drive`, `Movement`, `Accuracy`, `Stamina`) now match everywhere; `BASE + DEVELOPMENT · NO GEAR` jargon and clickable-looking `Allocate: 3` pill remain. |
| `UX-S40` | Training goals (`plans`) | `6.8` (34) | 8/6/5/7/8 (**34**) | `6.8` | `0.0` | Unchanged; glossy 3D orange cones still contrast with illustrated exercise art. |
| `UX-S41` | Mastery training (`mastery`) | `4.0` (20) | 7/6/7/6/6 (**32**) | `6.4` | **`+2.4`** | Dropped `Fire`/`Air`/`Water` fantasy schools completely, unified big total stat (`6 / 9 / 10`), quiet `Rank 2 → 3` with stars, and exercise art; `Training ranks 0/2 · 45 earned sessions left` jargon stays, and at `320px` the exercise box captured blank. |
| `UX-S42` | Athlete profile (`profile`) | `6.0` (30) | 8/7/8/7/8 (**38**) | `7.6` | **`+1.6`** | Fixed the core stat contradiction: big totals (`4 / 6 / 5 / 0`) match Training with quiet `Rank 0 ☆☆☆` underneath, canonical icons/colours, clean layout at both sizes. |
| `UX-S43` | Talents main (`techniques`) | `5.8` (29) | 7/7/7/6/7 (**34**) | `6.8` | **`+1.0`** | Fixed stat contradiction (`4 / 6 / 5 / 0` + quiet `Rank 0` stars), unified colours/icons, and `Power rank 2` wording; bottom tier still slices behind bottom dock at `320px` and `Auto only:` still opens the card. |
| `UX-S44` | Equipped techniques (`equipped`) | `6.8` (34) | 6/6/7/8/8 (**35**) | `7.0` | **`+0.2`** | Unified `Needs Agility rank 1` / `Power rank 2` prerequisites; still shows 3 locked padlock cards when `0 OF 3 ON COURT`. |
| `UX-S45` | All techniques (`library`) | `5.8` (29) | 5/6/7/6/7 (**31**) | `6.2` | **`+0.4`** | Unified icons/colours and `Needs Power rank 2` wording; two rows of 6 filter pills still eat a third of `320px` and `7 SP free` isn't actionable. |
| `UX-S46` | Technique guide (`guide`) | `6.8` (34) | 6/6/7/7/8 (**34**) | `6.8` | `0.0` | Unchanged; thick colored left accents still make static `Auto`/`Manual` cards look interactive. |
| `UX-S47` | Partner (`partner`) | `7.4` (37) | 8/7/7/7/8 (**37**) | `7.4` | `0.0` | Unchanged; Alex still stands partially behind Mateo Vega and `Duo 3/4` stays unexplained. |
| `UX-S48` | Later partners (`later-partners`) | `5.8` (29) | 4/5/7/6/7 (**29**) | `5.8` | `0.0` | Unchanged; orange dot slider (`Just below you`) still lacks an axis label. |
| `UX-S49` | Career map / road (`road`) | `6.8` (34) | 8/7/7/6/7 (**35**) | `7.0` | **`+0.2`** | Third club pair (`Lina & Hugo`) adds circuit variety; top banner still mixes red dots + yellow checkmarks + floating padlocks, and `Choose my goal v` still clips at `320px`. |
| `UX-S50` | Choose personal goal (`goal-picker`) | `6.2` (31) | 8/6/5/6/6 (**31**) | `6.2` | `0.0` | Unchanged; mixed thumbnail art styles and `All other goals 5` still clipped at `320px`. |
| `UX-S51` | Chapter card from Home (`home-chapter`) | `6.6` (33) | 8/6/6/6/7 (**33**) | `6.6` | `0.0` | Unchanged; third stacked modal layer over `Home activities`, unlabeled milestone circles. |
| `UX-S52` | Career Chapters (`chapters`) | `7.0` (35) | 8/7/8/7/8 (**38**) | `7.6` | **`+0.6`** | Fixed bottom clipping on both `320px` (`Regional title` intact) and `390px` (`Earlier chapters · 2` intact). |
| `UX-S53` | People (`people`) | `7.0` (35) | 8/7/7/6/7 (**35**) | `7.0` | `0.0` | Unchanged; indented secondary scene buttons and trailing yellow dots remain. |
| `UX-S54` | Rivals (`rivals`) | `7.2` (36) | 8/7/7/7/7 (**36**) | `7.2` | `0.0` | Unchanged; `4:0` badge still mismatches 2-game regular sets, `Other pairs · 3` stays below fold on `320px`. |
| `UX-S55` | Awards (`awards`) | `6.0` (30) | 7/7/7/7/8 (**36**) | `7.2` | **`+1.2`** | All 3 category rings (`Rivals`, `Tactics`, `Clubs`) and labels now fit cleanly on `320x568` as well as `390x664`; `223 to discover` still lacks reward previews. |
| `UX-S56` | Mentors (`mentors`) | `7.6` (38) | 8/8/7/7/8 (**38**) | `7.6` | `0.0` | Unchanged; unexplained `Slipstream` label and missing lesson reward preview remain. |
| `UX-S57` | Album (`album`) | `6.6` (33) | 7/7/6/6/7 (**33**) | `6.6` | `0.0` | Unchanged; double-boxed inconsistent portrait frames and repeated `9 Dec` timestamps remain. |
| `UX-S58` | Career Stats (`numbers`) | `6.2` (31) | 5/7/8/7/8 (**35**) | `7.0` | **`+0.8`** | Fixed bottom text slicing at both `320x568` (`Mia & Leo 1—0` intact) and `390x664` (both rival rows intact); cards still offer no tap-through action. |
| `UX-S59` | Pairs / club circuit (`pairs`) | `6.6` (33) | 8/7/7/7/7 (**36**) | `7.2` | **`+0.6`** | All 4 menu rows fit cleanly inside `320x568` without slicing; navigation still duplicates Career map routes. |
| `UX-S62` | Records / Archive (`records`) | `6.4` (32) | 6/6/7/6/7 (**32**) | `6.4` | `0.0` | Unchanged; ambiguous `▷ Replay score` label and 4th row off-screen at `320px`. |
| `UX-S63` | Settings main (`settings`) | `7.4` (37) | 7/7/8/7/8 (**37**) | `7.4` | `0.0` | Added `Vibrate on hits`, but `Bigger text` still hides its subtitle on `390px` and `Clearer ball and pairs` stays below fold on `320px`. |
| `UX-S64` | Banked case opening (`opening`) | `6.2` (31) | 7/5/3/8/8 (**31**) | `6.2` | `0.0` | Unchanged; wooden pirate chest still clashes with grounded padel club art. |
| `UX-S65` | Earned item reveal (`item`) | `7.4` (37) | 8/7/6/8/8 (**37**) | `7.4` | `0.0` | Unchanged; cryptic green `—` corner badge and two-decimal `+0.81 / +0.09` stats remain. |
| `UX-S66` | Cash & PP reveal (`cash`, `pp`) | `6.8` (34) | 8/5/5/8/8 (**34**) | `6.8` | `0.0` | Unchanged; full-screen golden fanfare for `+$0.25 CASH` and mismatched flat-vs-3D icons remain. |
| `UX-S67` | Case summary (`summary`) | `7.0` (35) | 8/7/6/7/7 (**35**) | `7.0` | `0.0` | Unchanged; green `—` icon and two-decimal deltas remain. |
| `UX-S68` | Rest timer & waking (`rest`, `awake`) | `6.4` (32) | 8/7/7/7/7 (**36**) | `7.2` | **`+0.8`** | `awake-chooser` now shows `✓ Push-ups, 2 h. Power 4 → 8` right under `Start training · Free` and stops clipping `Training details` at `390px`; exercise tiles still omit levels. |
| `UX-U05` | Rest / automatic sleep (`sleep`, `wake`) | `5.8` (29) | 6/6/5/6/6 (**29**) | `5.8` | `0.0` | Unchanged; bright daytime window while sleeping and no wake celebration pill on `wake-home`. |
| `UX-U11` | Interrupted match (`home`, `review`) | `5.8` (29) | 8/6/6/7/8 (**35**) | `7.0` | **`+1.2`** | `interrupted-review` now displays `0–0 · 15–15` inside `RESUME SET` and keeps `DISCARD SET…` fully visible on both sizes; `interrupted-home` still uses `⚔` swords without the score, and `Practice` peeks clipped under dock on `390px`. |
| `UX-U12` | Later chapters (`later-chapters`) | `7.0` (35) | 8/7/8/7/8 (**38**) | `7.6` | **`+0.6`** | Fixed bottom clipping so `Masters title` (and `Earlier chapters · 3` at `390px`) display cleanly. |
| `UX-U13` | Banked case reload (`keep-reload`) | `6.4` (32) | 8/6/5/6/7 (**32**) | `6.4` | `0.0` | Unchanged; inherits Home's small room framing and unexplained `1/8` badge. |
| `UX-AG02` | Athlete Fresh (`fresh-athlete`) | `5.0` (25) | 8/7/7/6/6 (**34**) | `6.8` | **`+1.8`** | Illustrated push-up art, canonical colours/`Drive`, folded sessions, and clean `390px` bottom clearance; single lonely `Training` subtab still spans the top bar for a 0-set player. |
| `UX-AG03` | In-Court Settings (`court-settings`) | `7.2` (36) | 8/7/7/7/8 (**37**) | `7.4` | **`+0.2`** | Top HUD now uses one pause/play button and shows `Camila & Diego`; `LEFT-HANDED AIM / Move: left · Aim: right` remains ambiguous when OFF. |
| `UX-AG04` | Athlete Name / Look (`name-look`) | `7.4` (37) | 8/7/6/8/8 (**37**) | `7.4` | `0.0` | Unchanged (same as `UX-S01`). |
| `UX-AG05` | Living Home Fresh & Active | `5.6` (28) | 5/6/5/6/6 (**28**) | `5.6` | `0.0` | Unchanged (same as `UX-S06`). |

### Uncaptured Screens (19 Total — Could Not Check)

- **2 newly failing capture routes** (worked in `review-1`, failed in `review-2` across both `320x568` and `390x664`):
  - **`UX-U15`** (`practice-live`, `practice-return`) and **`UX-S69`** (`practice-complete`, `return-title`): all 8 captures timed out (`5000ms`) waiting on `getByTestId('wx-own-warmup-dialog')` after PR #258 changed Practice into a hub sheet (`Shots · friendly set`).
- **17 pre-existing `UNKNOWN` screens** (no deterministic read-only carrier in the Wave 3 index): `UX-S20`, `UX-S22` (both inspected live during Part 2 match instead), `UX-S33`, `UX-S60`, `UX-S61`, `UX-U01`, `UX-U02`, `UX-U03`, `UX-U04`, `UX-U06`, `UX-U07`, `UX-U08`, `UX-U09` (physical iPhone/VoiceOver), `UX-U10`, `UX-U14`, `UX-AG01`, `UX-AG06`.

---

## 2. Live Court Re-Evaluation (After PR #261 & PR #262)

Played one complete live career set on the clean release build of `497597d3` (`Regional Clay Circuit`, first-to-2-games vs. `Rafa & Bea`, `390x664`, `Assisted` mode with real Chrome CDP multi-touch input, pause→settings check, WebAudio logging, and post-set `Watch best rally` replay):
- **Outcome**: Won `2–1` in `182.8s`, `90` gameplay frames + `10` modal/replay captures, `0` JS errors.
- **WebAudio telemetry**: `210` total nodes (`170` buffers: `143` short impacts, `27` crowd/hush/ambience buffers, **`9` looped buffers** vs. `0` in `review-1`; `40` oscillator cues).

### What Genuinely Improved on Court
1. **Ball visibility at the net**: Clear win. A crisp dark outline/halo and ground shadow now keep the yellow ball legible right over the bright white net tape (`f062-t65p9s.jpg`, `highlight-1.jpg`).
2. **Stroke contact feedback**: Warm amber/copper contact sparks now burst off the racket face on hits (`f062-t65p9s.jpg`, `highlight-1.jpg`), giving strikes a stronger beat.
3. **Cleaner HUD & unified pause/settings (PR #262)**: Top bar dropped the separate Settings gear for one pause button (`←`, `You & Mateo 1 – 0 Rafa & Bea`, `1×`, `⏸`), moving Settings cleanly inside the Pause sheet (`pause-menu.jpg` → `pause-settings.jpg`). Opponent names now show on the scoreboard, and on-court `Mateo` dropped the surname.
4. **Ambient venue bed & mid-rally gasps (PR #261)**: Verified live (`9` looped buffers, `courtSound.ts` `ambience()` + `gasp()` + `1.55×` footsteps even on foreground frames). The court no longer goes dead silent between ball strikes.
5. **Best-rally replay (`Decisive rally`)**: Works end-to-end from the post-set trigger (`Watch best rally`), playing back the deciding rally centered with full stands, crowd, ball halo, and impact sparks.

### What Still Hurts the Court
1. **Shared stroke silhouettes**: Smash, Bandeja, Lob follow-through, and Mateo's celebration still reuse nearly identical grounded single-arm-up sprites—no jump smash extension or turn-to-the-back-glass animation.
2. **Frozen spectators & decapitated crowd between points**: All 12 spectators stay pixel-frozen during rallies, and between-point zoom + `Ask about tactics after Game 1` / `Review tactics now` banners still cut straight across the spectators' heads (`f009-t8p2s.jpg`).
3. **Touch-on-nameplate overlap & unused wooden bottom bar**: Holding right-side aim still places the dashed gold aim ring directly over `Alex · YOU` (`f004-t2p9s-touch.jpg`), and the ~12% brown wooden plank strip at the bottom remains dead space.
4. **High unforced-error cadence & partner celebration facing away**: Even in a winning `2–1` set, Bea missed 4 separate lobs/volleys out of court (`t=8.2s`, `24.9s`, `41.7s`, `92.0s`), Mateo still celebrates facing away toward the empty net, and `Mateo Vega` still leaks into top stroke pills, point banners, pause, and result headers.
5. **Still no voice/umpire calls or partner cues**: Despite the new ambient room bed and net-touch gasp, there are still zero spoken score calls (`"15–love"`, `"Fault"`) or partner shouts (`"Mine!"`, `"Glass!"`), and `Decisive rally` replay has no progress indicator or shot label.

| Ball halo + sparks (`Mateo · Bandeja`) | Unified Pause → Settings | `Decisive rally` replay | Between-point crowd cut |
| :---: | :---: | :---: | :---: |
| ![Bandeja](antigravity-review-2-img/court-bandeja-halo-sparks.jpg) | ![Pause](antigravity-review-2-img/court-pause-unified.jpg) | ![Replay](antigravity-review-2-img/court-best-rally-replay.jpg) | ![Crowd](antigravity-review-2-img/court-between-points-crowd.jpg) |

---

## 3. The 10 Weakest Places That Matter Most to a Player

Ranked by **player impact** (how early encountered × how often seen × how much it hurts comprehension or feel). No polish items.

1. **Home room framing, cryptic progress cues & missing `Train` entry on Living Home (`UX-S03`/`S04`/`S05`/`S06`/`U05`/`AG05`)** — *Second 1, seen every minute.* The core Home hub strands a small isometric room in dark margins with unexplained `1/8` and `○-○-🏆` badges, an unlabeled `$719 to go` pill, a clipped card peeking under the dock on `S05`, and a fresh Living Home (`S06`/`AG05`) with **no `Train` button at all**, a confusing yellow `Trial` badge in the currency bar, and push-ups colliding with the gift box and bed corner.
   | `UX-S06` Fresh Living Home (no `Train` CTA, `Trial` pill) | `UX-S05` Late Home (`0–38`, clipped bottom peek) |
   | :---: | :---: |
   | ![S06](antigravity-review-2-img/weak-s06-living-home-320.jpg) | ![S05](antigravity-review-2-img/weak-s05-home-late-390.jpg) |

2. **Case Shop puts your PP balance in the price slot (`UX-S29`) + pirate treasure chests break padel identity (`UX-S24`/`S29`/`S32`/`S64`/`S66`)** — *Minute 3 (first win) and every case interaction.* While `S32` now shows its price in the hero, the main Equipment Cases shop (`S29`) still puts your `32 PP` balance right where buyers read the price (`24 PP` sits far below), and every reward drops a grounded padel career into a medieval pirate chest plus a full-screen golden fanfare for `+$0.25 CASH`.
   | `UX-S29` Case Shop (`32 PP` balance in price slot) | `UX-S64` Earned Case (fantasy pirate chest) |
   | :---: | :---: |
   | ![S29](antigravity-review-2-img/weak-s29-case-store-320.jpg) | ![S64](antigravity-review-2-img/weak-s64-pirate-chest-390.jpg) |

3. **Live court still loops stiff shared stroke poses, frozen spectators, and unforced-error endings (Live Court)** — *Every match (~70% of session time).* Ball halo, sparks, ambient bed, unified pause, and best-rally replay all raised the floor, but Smash/Bandeja/Lob/celebration still share the same grounded pose, spectators stay frozen during rallies and get decapitated between points, touch aim overlaps `Alex · YOU`, and there are no spoken score or partner vocal cues.
   ![Touch overlap](antigravity-review-2-img/court-touch-overlap.jpg)

4. **Collection by slot (`UX-S30`) still hides where missing rackets come from & stamps garbled pseudo-text on locked silhouettes** — *Every time a player checks gear targets.* Five of six rackets in `Northglass` are identical grey silhouettes stamped with illegible text and zero visible source hint on the tiles, leaving players stuck without a clear path to acquire them.
   ![S30](antigravity-review-2-img/weak-s30-collection-320.jpg)

5. **Gear main (`UX-S27`) overlaps `Starter` over icons, leaks clipped cards behind the dock, and item reveals (`UX-S26`/`S65`/`S67`) keep a confusing `—` badge & two-decimal math** — *Every kit visit and every case win.* Slot tier text collides with gear artwork, `Backyard` peeks cut under the dock on `390x664`, and rewarded items still show a green minus-sign (`—`) icon that reads like a downgrade alongside `+0.81 / +0.09`.
   ![S27](antigravity-review-2-img/weak-s27-gear-390.jpg)

6. **Talents (`UX-S43`/`S44`/`S45`) still slice the tree behind the dock at `320px`, lead with `Auto only:`, and fill `Equipped` with locked cards** — *Early progression (~minute 5+).* Even with fixed stat numbers, the bottom talent tier cuts off behind the tab bar at `320x568`, `Equipped techniques` (`0 OF 3 ON COURT`) shows three bright gold-padlocked cards instead of empty slots, and `All techniques` spends a third of the screen on 2 rows of filters with no direct way to spend `7 SP free`.
   ![S43](antigravity-review-2-img/weak-s43-talents-320.jpg)

7. **Practice flow diverged from QA recipes and could not be verified (`UX-U15`/`UX-S69`)** — *Available directly from Matchday on every set.* PR #258 changed Practice to a hub sheet (`Shots · friendly set`), breaking all 8 automated capture routes (`wx-own-warmup-dialog` timeout) so voluntary practice and its completion screen currently sit unverified.

8. **Defeat screen (`UX-S23`) splits the player between two competing Rematch buttons, and Pause (`UX-S21`) omits Alex and stamina labels** — *Every loss and every in-match pause.* `S23` stacks `Rematch · Defence` directly above a second `REMATCH` button, while `S21` displays only Mateo's portrait next to `Title Final paused` and four unlabeled `%` bars (`87%`, `93%`).
   ![S23](antigravity-review-2-img/weak-s23-loss-320.jpg)

9. **Sponsors (`UX-S14`), Invest (`UX-S09`), and Home More (`UX-S15`) remain dense, unexplained menus with clashing art** — *Early Clubs 1–2 as soon as cash accumulates.* `S14` stacks `Bond 0/5`, `0/3 kept`, `18 sets`, and `Aggression` over tiny `Accept` buttons; `S09` mixes 3 art styles and passive `Review` labels; `S15` mixes 5 icon genres and duplicates Athlete/Career tabs.
   ![S14](antigravity-review-2-img/weak-s14-sponsors-320.jpg)

10. **Mastery (`UX-S41`) & Attributes (`UX-S39`) still expose system jargon, and Living Training chooser (`UX-S38`) still clips at `320px`** — *Every training loop.* `S41` still shows cryptic `Training ranks 0/2 · 45 earned sessions left` (and captured a blank exercise box at `320px`), `S39` still shows `BASE + DEVELOPMENT · NO GEAR` with a button-styled static `Allocate: 3`, and `S38` still slices `Training details` horizontally in half at `320x568` while omitting levels from the 4 exercise tiles.
    | `UX-S41` Mastery (`320px` blank art + dual rank jargon) | `UX-S38` Living chooser (`320px` clipped bottom) |
    | :---: | :---: |
    | ![S41](antigravity-review-2-img/weak-s41-mastery-320.jpg) | ![S38](antigravity-review-2-img/weak-s38-living-320.jpg) |
