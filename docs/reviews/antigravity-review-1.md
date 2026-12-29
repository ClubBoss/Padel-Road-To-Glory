# Independent Visual, UX & Live Court Review (`antigravity/review-1`)

- **Reviewed commit**: `02ec61279f540a8f0f15603b904d1ee4b6b0f0d9` (`HEAD^{tree}`: `b5579913a83eb3f10ca55f677342ba65cecc4765`)
- **Review branch**: `antigravity/review-1` (isolated worktree; no existing `src/`, `scripts/`, or `docs/` files modified)
- **Viewports audited**: `320x568` (smallest phone) and `390x664` (standard mobile viewport)
- **Fixtures read**: `/Users/elmarsalimzade/PadelLocalRecovery/Delivery-V02-INT02/rolling/release-v4/critical-path/atlas-screen-refresh-wave3-6ed69276/index.json` (read-only; raw captures written outside the repository)
- **Scoring scale**: `0–10` per criterion (`Next` = clear next action, `Beauty` = visual appeal, `Style` = one coherent style, `Density` = breathing room vs. form/dashboard bloat [lower when it feels like a form], `Read` = readability on a phone). No `9` or `10` is awarded unless a screen is ready for a store page as-is.

---

## PART 1. Screen-by-Screen Evaluation (Stranger's Eyes)

### Capture Coverage & Uncaptured Screens

Running `scripts/qa/atlas-screen-refresh.mjs` against a clean release build of `02ec61279f540a8f0f15603b904d1ee4b6b0f0d9` produced:
- **`320x568`**: **84 / 85** route captures succeeded across **73** registered screens (**1 failure**: `UX-S07` route `stopped-receipt` failed because the confirmation anchor `lh-last` was pushed below the `568px` fold).
- **`390x664`**: **85 / 85** route captures succeeded across **73** registered screens (**0 failures**).
- **17 registered screens could not be captured** (`UNKNOWN` in manifest; no deterministic route/fixture exists in the approved index, including **`UX-S60`**):

| Screen ID | Registered Name | Why It Could Not Be Captured |
| --- | --- | --- |
| `UX-S20` | Assisted/Manual court — intervene | No read-only recipe; evaluated live during Part 2 playtest instead. |
| `UX-S22` | Set ended on court — view result | No pending terminal-result fixture; evaluated live during Part 2 playtest instead. |
| `UX-S33` | Older-series purchased case receipt | No genuine paid-receipt carrier; read-only capture does not execute purchases. |
| `UX-S60` | Post-Crown Pairs/Mastery — continued challenge | **Cannot be captured**: no compatible post-Crown carrier exists in the approved fixture index. |
| `UX-S61` | Season / World standings entry | No compatible post-Crown season/standings carrier in the approved index. |
| `UX-U01` | Active ranked tournament knockout/league/cup | No active ranked competition carrier. |
| `UX-U02` | Cup trophy ceremonies | No settled cup trophy ceremony carrier. |
| `UX-U03` | Replay / WatchRally interaction | Requires recorded rally interaction, not a static read-only route. |
| `UX-U04` | Full Manual-only set | Requires live set playback (tested in Part 2). |
| `UX-U06` | Homes 5–8 move preview / upgrade | No signed Homes 5–8 carrier. |
| `UX-U07` | Successful item Merge | Requires mutating transaction not allowed in read-only capture. |
| `UX-U08` | Full technique learn / equip | Requires mutating SP/claim transaction. |
| `UX-U09` | Physical iPhone / VoiceOver | Requires physical iOS hardware. |
| `UX-U10` | Deeper backup / import / older records | Requires backup/import test fixtures. |
| `UX-U14` | Actual absence ≥4h → morning dialogue | Fixed fixture clock cannot witness genuine ≥4h absence. |
| `UX-AG01` | Matchday — Late / Crown (110–200 sets) | No compatible 110–200 set Crown carrier. |
| `UX-AG06` | Living Home — Matchday & Athlete (30 sets) | No compatible 30-set Living Home carrier. |

---

### All 73 Captured Screens Scored

Every screen below was visually inspected at both `320x568` and `390x664` before scoring. Totals are `/50` (`Avg` `/10`).

| ID | Screen | Next | Beauty | Style | Density | Read | Total | Worst thing (visible in capture) | Change that would lift it most |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | --- | --- |
| `UX-S01` | Create/edit athlete (`edit`) | 8 | 7 | 6 | 8 | 8 | **37** | The portrait slices off cleanly at a flat horizontal line behind the `Alex` pill while glossy Web-2.0 3D sphere swatches clash with the flat dark-teal UI and British `COLOUR` clashes with `$` currency. | Replace the glossy 3D orb swatches with flat matte colour chips matching the dark-teal chrome and fade Alex's torso gently into the lower panel. |
| `UX-S02` | Story illustration (`chapter-scene`) | 8 | 7 | 5 | 7 | 7 | **34** | The tilted cream-and-yellow vector leaderboard card (`1 You & Mateo ... 4 Mia & Leo`) floats straight over the Mediterranean bell tower's clock face, blocking the painted art's focal point. | Integrate the standings into a wooden club noticeboard inside the illustration or lower the card below the clock tower so three visual styles do not collide. |
| `UX-S03` | Home fresh (`fresh`) | 8 | 6 | 5 | 6 | 7 | **32** | Huge charcoal margins isolate a small isometric room with an unexplained `1/8` badge (losing its `>` chevron on `320px`), a pink duck-faced racket on the wall, and cryptic `○-○-🏆` icons under `Mia & Leo`. | Enlarge the room stage to fill the upper viewport width, label `1/8` clearly (`Home 1/8`), and replace `○-○-🏆` with a plain `0/2 wins to title` bar. |
| `UX-S04` | Home ordinary 3/30 (`early`) | 8 | 6 | 5 | 6 | 6 | **31** | Top-right `$719 to go` never says what you are saving for, `REGIONAL CLAY CIRCUIT` wraps awkwardly at `320px`, and pixel-art Alex in the room clashes directly with smooth anime portraits right below him. | Add the destination name (`Next home · $719`) inside the savings pill and remove the heavy dark vignette so the room feels native to the screen. |
| `UX-S05` | Home late ordinary (`late-ordinary`) | 8 | 6 | 5 | 6 | 6 | **31** | After 60 sets you still sit in room `1/8` staring at a bleak `0–38` record while a cut-off dark card sliver peeks behind the bottom tab bar on both `320px` and `390px`. | Fix the bottom scroll padding so nothing peeks behind the dock and show an encouraging next-step cue next to `0–38` instead of a bare wall of losses. |
| `UX-S06` | Living Home (`living-room`, `living-room-active`) | 5 | 6 | 5 | 6 | 6 | **28** | Fresh Living Home has no `Train` button at all (hiding how to start exercising), a yellow `Trial` pill in the top bar looks like a paid demo, and on `320px` Alex's hands press right onto the white gift box while his heels clip the bed corner. | Move the gift box off the exercise mat, show a clear idle `Train` cue on fresh Living Home, and remove the confusing `Trial` badge from the currency bar. |
| `UX-S07` | Living actual exercise (`exercise-active`, `stop-ready`, `stopped-receipt`) | 6 | 6 | 6 | 4 | 3 | **25** | `stopped-receipt` fails completely on `320x568` because `Push-ups, 5 min. Effort saved` drops below the viewport fold, `Training details` is sliced in half on `390px`, and `Training now / Matches never use it` cramps into 4 narrow lines on `320px`. | Make the exercise header single-row and place the saved-effort toast inside the hero card so confirmation is guaranteed above the fold on `320px`. |
| `UX-S08` | Home training sheet (`drill`) | 7 | 4 | 4 | 4 | 6 | **25** | Feels like a dense telemetry dashboard: realistic dark 3D dumbbells, raw `Drive 25.7 → 26.7 m/s`, striped bar, three timed cards, and three bottom disclosure/link rows all crowd a single modal. | Replace the dark 3D dumbbells and raw `m/s` formula with illustrated athlete drills (matching Living Training) and fold the two bottom jump pills into one clean footer. |
| `UX-S09` | Home invest sheet (`invest`) | 6 | 5 | 4 | 6 | 7 | **28** | Three stacked rows mix three incompatible thumbnail styles (3D dumbbells on blue, isometric pixel room, painterly arena floodlights), while `Review` / `Review plan` / `Fund` read as static labels rather than tappable actions. | Unify the thumbnails into one illustrated club-world style and give the affordable `$6` action an unmistakable pill button. |
| `UX-S10` | Home saving/moving (`funding`) | 7 | 4 | 4 | 4 | 5 | **24** | The square `Shared Flat` image sits inside harsh dark-purple vertical letterbox bars above dense mortgage-like jargon (`All 5 stations to Lv 25`, `0/120 local levels`, `FUND 57 GYM LEVELS · $376`). | Crop the room artwork full-bleed across the preview banner and collapse `local levels` and `gym levels` into one plain `Move progress` bar. |
| `UX-S11` | Home shop (`decor`) | 8 | 7 | 6 | 6 | 5 | **32** | On `390x664`, the 6-item pet row overflows its card borders so `$18,000` and `$40,000` spill past the tile edges into neighboring cards, and the room preview is awkwardly decapitated at the top. | Switch the pet strip to a 3-column or horizontally scrollable card grid with proper price padding and show the full room roofline. |
| `UX-S12` | Home trophy cabinet (`cabinet`) | 5 | 5 | 6 | 7 | 7 | **30** | Displays an ungrammatical `1 earned titles` header over a single lonely card that leaves 70% of the screen as empty dimmed background. | Fix singular/plural grammar (`1 earned title`) and show locked future club trophy silhouettes beside it so the cabinet feels aspirational. |
| `UX-S13` | Home goals (`goals`) | 8 | 6 | 6 | 6 | 7 | **33** | The bottom `Club champion` widget pairs 7 unexplained empty circles with `6 / 26` and a mystery medal button, giving a stranger no idea how the two counters relate. | Label the 7 circles or remove them so `Club champion · 6/26` has one clear progress indicator and an explicit tap label. |
| `UX-S14` | Sponsor offers (`offers`) | 7 | 6 | 6 | 5 | 6 | **30** | Each card piles four unexplained systems together (`Bond 0/5`, `0/3 kept`, `18 sets`, `Aggression`) while shrinking the `Accept` CTA into a cramped bottom-right rectangle. | Explain `Aggression` and `0/3 kept` in plain words (`Win 3 sets using Aggression to keep the Rayo fridge`) and make `Accept` a full-height touch target. |
| `UX-S15` | Home More (`more`) | 6 | 5 | 4 | 6 | 7 | **28** | Five rows use five clashing icon genres—a fantasy RPG blue loot chest, a realistic gold trophy, a chalkboard, an isometric pixel room, and a heraldic crest—in one drawer. | Redraw the 5 row icons in a single cohesive icon family and keep only Home-owned actions here instead of duplicating Athlete/Career destinations. |
| `UX-S16` | Matchday (`ordinary`, `title`) | 8 | 8 | 7 | 6 | 7 | **36** | Portraits cut off hard at a straight horizontal teal bar, `GAME PLAN` vanishes completely on `320px`, and `0–7` inside the `STANDARD` card on `title` looks like a style record rather than a rival head-to-head. | Feather the bottom of the four portraits into the court card, keep `GAME PLAN` aligned at `320px`, and move the `0–7` record up beside `Camila & Diego`. |
| `UX-S17` | Matchday Scout (`scout`) | 6 | 4 | 6 | 4 | 6 | **26** | Pure physics telemetry (`Drive 25.7 vs 28.0 m/s`, `Accuracy ±42 vs ±38 cm`) with no rival portraits, a legalistic `not a win forecast` footer, and a headline (`They place shots more precisely`) that ignores them leading all three rows. | Put the rivals' portraits and a visual court-zone heat hint at the top, and translate `m/s` and `cm` into plain padel comparisons (`Faster drive`, `Tighter placement`). |
| `UX-S18` | Matchday Preparation (`prepare`) | 7 | 4 | 6 | 4 | 6 | **27** | `STANDARD · 1x` and `QUICKER AUTO · 3x` look visually identical with no selected state, the sheet reads as a stack of five dull grey form buttons, and `Tactics & match notes` falls off `320px`. | Highlight the active speed toggle clearly, replace the stacked full-width grey bars with compact segmented chips, and keep rival portraits larger. |
| `UX-S19` | Auto court (`actual-court`) | 5 | 7 | 5 | 6 | 6 | **29** | Giant dark UI nameplates (`Mateo Vega` full surname while everyone else is first-name-only) clutter the pixel-art court, the top scoreboard omits the rival team name (`You 0 – 0 [blank]`), and a dead wooden plank bar wastes the bottom 12% of the screen. | Shorten `Mateo Vega` to `Mateo`, show the opponent label on the scoreboard, slim the nameplates to small foot tags, and reclaim the bottom wooden margin for the court. |
| `UX-S21` | Court pause (`pause`) | 8 | 6 | 6 | 6 | 7 | **33** | The modal header displays only Mateo's portrait next to `Title Final paused` (not Alex), and the four percentage bars (`87%`, `93%`) carry no label telling a stranger they measure stamina. | Show both players or the club crest in the pause header and add a tiny `Stamina` label beside the four bars. |
| `UX-S23` | Defeat result (`title-loss-receipt`) | 8 | 7 | 7 | 6 | 7 | **35** | Shows two competing rematch buttons (`Rematch · Defence` AND `REMATCH` right beneath it), and `Alex & Mateo Vega` wraps awkwardly onto a second line on `320px`. | Merge the two rematch actions into one clear primary/secondary pair (`Rematch with Defence` vs `Rematch as Standard`) and drop Mateo's surname. |
| `UX-S24` | First win / sealed case (`first-win`) | 5 | 6 | 4 | 6 | 5 | **26** | **Severe `390x664` fold bug**: adding `On court` and `Municipal Club` badges pushes the primary gold `Open case` button completely below the fold, slicing the pirate treasure chest in half behind `MORE BELOW · GEAR & DETAILS`. | Compress the top header padding on `390px` so the case and `Open case` always sit cleanly above the fold, and replace the fantasy treasure chest with a sport kit bag. |
| `UX-S25` | Result details (`title-win-details`, `title-loss-details`) | 4 | 3 | 5 | 4 | 6 | **22** | Reads like an engineering debug log (`Active sim: 2m 19s · No intervention recorded`) floating above two collapsed accordions in an otherwise blank sheet. | Replace `Active sim` / `No intervention recorded` with human sports stats (winners, unforced errors, longest rally) visible without expanding accordions. |
| `UX-S26` | Earned aggregate receipt (`aggregate`) | 8 | 7 | 6 | 7 | 7 | **35** | A cryptic dark square with a green minus sign (`—`) sits in the top-left corner of the shorts icon (looking like a penalty), and `+0.81 Agility · +0.09 Control` exposes messy two-decimal math. | Replace the mysterious `—` icon with a readable style tag (`Standard`) or remove it, and round gear deltas to clean player-friendly numbers. |
| `UX-S27` | Gear main (`gear`) | 8 | 7 | 5 | 6 | 7 | **33** | The word `Starter` overlaps the top of each gear icon inside the 6 dashed boxes, pixel-art Alex in the spotlight clashes with airbrushed 3D gear icons, and on `390px` a `Backyard` card peeks clipped behind the bottom dock. | Put the slot tier label cleanly outside the icon box, add bottom safe padding so cards do not peek under the dock, and align Alex's spotlight sprite with the gear art finish. |
| `UX-S28` | Gear compare (`owned-compare`) | 6 | 3 | 5 | 3 | 2 | **19** | **Severe clipping bug**: on `320x568` both compared items (`Starter kit` vs `Northglass Rally`) are scrolled completely above the top bar so you cannot see what you are comparing, and even on `390px` the top halves of both icons are sliced off; also renames `Movement` to `Running`. | Pin the two compared item cards at the top of a dedicated modal instead of scrolling inline under the sticky header, and unify `Running`/`Movement` naming. |
| `UX-S29` | Cases store (`case-store`) | 7 | 5 | 4 | 5 | 6 | **27** | Places your balance (`🎾 32 PP`) right under `Northglass` where shoppers expect the price (actual price `24 PP` sits far below), uses a fantasy wooden pirate chest for a sport case, and crowds 5 separate info blocks above the fold. | Show the `24 PP` price directly beside the case art (keep balance in the top bar only) and swap the fantasy chest for a sleek padel gear case. |
| `UX-S30` | Collection by slot (`slot-catalogue`) | 3 | 4 | 5 | 5 | 6 | **23** | Five of the six rackets are identical dark silhouettes stamped with garbled pseudo-text across the face, there is no next action showing how to earn them, and the `All models v` text link clashes with the boxed `All series` button beside it. | Clean the garbled text off the racket art, keep the `5 owned total` header consistent with `My sets` so tabs stop jumping, and add a direct `Where to find` CTA on locked items. |
| `UX-S31` | Collection by set (`set-catalogue`) | 7 | 6 | 6 | 6 | 7 | **32** | Switching from `Catalogue` to `My sets` inserts a `5 owned total` row above the tabs so the tab bar jumps vertically, and the top-left blue `/` icon on owned items is unexplained. | Anchor the `Catalogue | My sets` tab bar at a fixed Y position across both views and replace the cryptic `/` badge with a clear `Equipped` or `Owned` mark. |
| `UX-S32` | Older series quote (`older-quote`) | 6 | 4 | 3 | 3 | 6 | **22** | On `320x568`, `BUY AND OPEN · 12 PP` is clipped at the bottom edge and `KEEP 98 PP` is pushed completely off screen; dense compliance prose (`wardrobe priority`, `Specific item not guaranteed`) turns a store sheet into fine print. | Tighten the vertical card height so both buttons fit on `320px`, move the odds disclaimer into the collapsible row, and stop putting your `98 PP` balance in the price slot. |
| `UX-S34` | Gear upgrade / copies (`copies`) | 5 | 4 | 5 | 4 | 5 | **23** | Buried inside the scrolling `Kit & upgrades` accordion with `Fit whole kit` sliced off under the header, showing only `0/1 copies` and a passive `FIND COPIES` button with no upgrade preview. | Give `Item levels` its own clean top-level view and show the actual stat gain waiting at Level 2 so collecting copies feels rewarding. |
| `UX-S35` | Fit kit sheet (`fit`) | 4 | 4 | 5 | 4 | 5 | **22** | Only 5 slots (`Racket, Shoes, Jersey, Shorts, Band`) appear—**Grip** is missing with no scroll hint—the `Fit whole kit` title scrolls out of view on `320px`, and no `Apply` button is visible. | Fit all 6 slots cleanly in a 6-column row (matching S30) and pin a persistent `Apply kit` footer button inside the sheet. |
| `UX-S36` | Kit / Court stats (`stats`) | 1 | 2 | 5 | 4 | 7 | **19** | Repeats `No gear bonus` three times under contextless physics bars (`25.7 m/s`, `5.65 m/s`, `±42 cm`) inside a scrolled accordion with `Find copies` clipped above on `390px` and zero actionable next step. | Add rival/club benchmark markers onto each bar so numbers mean something and include a direct `Equip gear` or `Train` button below. |
| `UX-S37` | Ordinary Training main (`training`) | 7 | 4 | 4 | 4 | 6 | **25** | Overloaded with 4 stat tabs, a dull olive `Review 3 earned skill points` banner, dark 3D dumbbells, raw `m/s` numbers, 3 drill cards, and a red badge sliver peeking clipped behind the bottom dock on `390px`. | Unify Ordinary Training with Living Training's illustrated athlete cards, remove the clipped bottom overflow, and give the SP banner crisp contrast. |
| `UX-S38` | Living Training list (`living-chooser`) | 8 | 7 | 7 | 6 | 5 | **33** | `Training details` is sliced horizontally in half at the bottom of `320x568`, the 4 exercise tiles hide their current levels until tapped, `Skipping rope` has no rope (looks like a T-pose), and `Matches never use it` reads like a defensive FAQ note. | Show each exercise's current `Lv` badge right on its tile, tighten card padding so `Training details` clears `320px`, and draw an actual jump rope in the skipping sprite. |
| `UX-S39` | Attribute sheet (`attributes`) | 7 | 5 | 6 | 5 | 7 | **30** | Uses developer jargon (`BASE + DEVELOPMENT · NO GEAR`), styles the static `Allocate: 3` counter like a clickable button, and makes the four gold `+` buttons slightly small (`~32px`) for phone thumbs. | Enlarge the `+` buttons to `44x44px`, remove the clickable-looking pill border from `Allocate: 3`, and replace `BASE + DEVELOPMENT` with `Your permanent attributes`. |
| `UX-S40` | Training goals & plans (`plans`) | 8 | 6 | 5 | 7 | 8 | **34** | Glossy 3D orange traffic cones clash mildly with the dark realistic dumbbells visible behind the modal, and `Other goals 2` starts collapsed without hinting what alternatives exist. | Swap the traffic cones for an illustrated agility footwork thumbnail matching Living Training so training art speaks one language. |
| `UX-S41` | Element training / Mastery (`mastery`) | 6 | 3 | 2 | 3 | 6 | **20** | Introduces fantasy elemental magic labels (`Power / Fire`, `Agility / Air`, `Control / Water`, `Fire school`) next to realistic gym dumbbells in a grounded padel career, alongside baffling counters (`Permanent rank 2 → 3`, `Training ranks 0/2`, `45 earned sessions left`). | Drop the `Fire / Air / Water` fantasy schools completely in favor of padel coaching disciplines (`Power`, `Footwork`, `Placement`) and combine the two competing rank counters into one bar. |
| `UX-S42` | Athlete profile (`profile`) | 7 | 6 | 5 | 6 | 6 | **30** | Directly contradicts the Training screen right behind it: the background clearly shows `POWER 4 / AGILITY 6 / CONTROL 5`, while `PERMANENT RANKS` inside Profile shows `0 / 0 / 0 / 0` with completely different elemental icons (flame/wind/water instead of bolt/feet/target). | Display total permanent attributes (`4 / 6 / 5 / 0`) consistently across Training, Profile, and Talents, and lock one single icon set for the four stats app-wide. |
| `UX-S43` | Talents main (`techniques`) | 7 | 6 | 5 | 5 | 6 | **29** | Repeats the confusing `0 / 0 / 0 / 0` stat contradiction, slices the bottom technique tier (`Power 2`, `Endurance 2`) right at the bottom tab bar on `320px`, and tells Manual players `Auto only` right in the featured talent's opening sentence. | Align the four stat numbers with Training, add bottom padding above the dock on `320px`, and clarify how every technique benefits both Auto and active play. |
| `UX-S44` | Equipped techniques (`equipped`) | 6 | 6 | 7 | 7 | 8 | **34** | Titled `Equipped techniques` (`0 OF 3 ON COURT`) yet displays three locked techniques with bright gold padlocks that look like equipped cards rather than empty loadout slots. | Show three clearly empty slots when `0/3` are equipped and move locked recommendations beneath a `Next to unlock` subheading. |
| `UX-S45` | All techniques (`library`) | 5 | 6 | 6 | 5 | 7 | **29** | Two tall rows of 6 pill filters (`All`, `Power`, `Agility`, `Control`, `Endurance`, `Hybrid`) eat a third of a `320px` screen while every visible card is `Locked` with no quick button to spend the `7 SP free` sitting at the top. | Collapse the filter pills into a single horizontally scrollable strip and make `7 SP free` a live shortcut to unlock the first eligible technique. |
| `UX-S46` | Technique guide (`guide`) | 6 | 6 | 7 | 7 | 8 | **34** | The `Auto` and `Manual` info boxes carry thick colored left accents that make them look interactive, and a lone `Profile >` link feels tacked onto the bottom of a help sheet. | Style `Auto` and `Manual` as plain calm info cards and replace `Profile >` with `Back to techniques`. |
| `UX-S47` | Partner (`partner`) | 8 | 7 | 7 | 7 | 8 | **37** | Alex stands half-hidden behind Mateo Vega in the hero banner (making the partner look like the protagonist), and `Duo 3/4` is never explained on screen. | Frame Alex and Mateo shoulder-to-shoulder as equals and replace `Duo 3/4` with `Bond 3/4` or a short tooltip. |
| `UX-S48` | Later partners (`later-partners`) | 4 | 5 | 7 | 6 | 7 | **29** | The orange dot on the grey tick slider beside `Just below you` has no axis label (strength? chemistry? speed?), and `Unlocks after second club title` wraps onto two cramped lines on `320px`. | Label the comparison gauge (`Pair strength vs you`) and tighten the unlock badge copy to `Unlocks: 2nd club title`. |
| `UX-S49` | Career map / road (`road`) | 8 | 7 | 7 | 6 | 6 | **34** | Three portrait nodes in the top banner wear both red notification dots AND yellow checkmarks while 4 dark padlocks float noisily over the villa roof, and `Choose my goal v` clips behind the bottom dock on `320px`. | Remove the redundant checkmarks once a chapter has a red dot, align locked nodes neatly along a subtle path, and fix bottom dock clearance on `320px`. |
| `UX-S50` | Choose personal goal (`goal-picker`) | 8 | 6 | 5 | 6 | 6 | **31** | Mixes anime couple portraits, 3D grey dumbbells, and an isometric pixel room in three adjacent rows, and `All other goals 5` is sliced off at the bottom of `320x568`. | Unify the three direction thumbnails and reduce hero card padding slightly so `All other goals` stays intact on `320px`. |
| `UX-S51` | Chapter card from Home (`home-chapter`) | 8 | 6 | 6 | 6 | 7 | **33** | Opens as a third stacked modal layer on top of dimmed `Home activities` (which sits on dimmed `Home`), and the 5 circular milestone icons have no labels and lose their connecting dashes on `320px`. | Open Chapter 3 directly in place instead of stacking modal-over-modal, and add short 1-word captions under the 5 milestone icons. |
| `UX-S52` | Career Chapters gallery (`chapters`) | 8 | 7 | 7 | 7 | 6 | **35** | Calls itself a chapter gallery (`3/12`) yet hides Chapters 1 and 2 off-screen, while `Regional title` at the bottom is clipped horizontally in half on `390x664`. | Add a compact 1–2–3 chapter pill switcher inside the top card and fix bottom-card spacing so `Next chapter unlock` never slices mid-line. |
| `UX-S53` | People (`people`) | 8 | 7 | 7 | 6 | 7 | **35** | Non-featured scene buttons (`Handshake at the net ·`, `Three loaves ·`) indent awkwardly under the text column leaving dead voids under the portraits, with a stray yellow dot after each title. | Span secondary scene buttons full-width beneath each person row and replace the trailing yellow dot with a clear `New` pill. |
| `UX-S54` | Rivals (`rivals`) | 8 | 7 | 7 | 7 | 7 | **36** | Lists a `4:0` mastery badge for `Rafa & Bea` even though Regional Clay regular sets are first-to-2 (`Last set · Won 2:1`), and pushes `Other pairs · 3` completely below the fold on `320px`. | Align the shutout badge label with the club's actual set length (`2:0` / `Shutout`) and trim card vertical padding so `Other pairs` stays visible on `320px`. |
| `UX-S55` | Awards (`awards`) | 7 | 6 | 6 | 5 | 6 | **30** | On `320x568`, the bottom circular category cards (`Rivals`, `Tactics`) are cut in half so their labels disappear, and `223 to discover` feels like an endless spreadsheet without showing what awards grant. | Make the top summary compact so the category rings and labels sit cleanly on `320px`, and show the reward beside `Next milestone`. |
| `UX-S56` | Mentors (`mentors`) | 8 | 8 | 7 | 7 | 8 | **38** | The unexplained word `Slipstream` floats above `Sofia`, and `TAKE LESSON` never tells the player what reward finishing Lesson 1 grants. | Replace `Slipstream` with a clear mentor role (`Court Partner Coach`) and display the lesson reward right above `TAKE LESSON`. |
| `UX-S57` | Album (`album`) | 7 | 7 | 6 | 6 | 7 | **33** | Memory cards double-box their artwork with inconsistent framing (square gold-bordered solo Mateo vs rounded purple couple tile inside wide teal frames), and every card repeats `9 Dec`. | Crop all memory thumbnails full-bleed inside their cards and capture actual court/story snapshots instead of reusing static portrait tiles. |
| `UX-S58` | Career Stats (`numbers`) | 4 | 7 | 7 | 6 | 7 | **31** | On `320x568`, the `Best head-to-head: Mia & Leo` card is sliced through the pair name at the bottom edge, and no card offers a tap-through action. | Tighten the trophy header slightly on `320px` so the first head-to-head bar fits cleanly, and let tapping `Next` trophy jump straight to that club road. |
| `UX-S59` | Pairs / club circuit (`pairs`) | 8 | 6 | 7 | 6 | 6 | **33** | Duplicates navigation already on the Career map (`Other rivals`, `Club map & titles`, `Club goals`, `Rivalries`), and clips the 4th row right in half at the bottom of `320x568`. | Trim the redundant nav links to two distinct actions and keep the sheet compact enough to fit cleanly on `320px`. |
| `UX-S62` | Records / Archive (`records`) | 6 | 6 | 7 | 6 | 7 | **32** | `▷ Replay score` is ambiguous wording (does it replay rallies or only show a scorecard?), and `Arena, sponsors & study` is pushed off-screen on `320px`. | Rename `Replay score` to `View set replay` (or `View scorecard` if static) and tighten card padding so all archive rows sit comfortably. |
| `UX-S63` | Settings main (`settings`) | 7 | 7 | 8 | 7 | 8 | **37** | `Bigger text` shows its explanatory subtitle on `320px` (`Larger text · same court size`) but inexplicably hides it on `390px`, while `Clearer ball and pairs` scrolls below the fold on `320px`. | Keep toggle subtitles consistent across viewports and slightly reduce vertical row padding so all court-accessibility toggles fit above the fold on `320px`. |
| `UX-U05` | Rest / automatic sleep (`sleep-home`, `wake-home`) | 6 | 6 | 5 | 6 | 6 | **29** | Bright daytime sunlight still pours through the window while Alex is asleep in bed, and `wake-home` shows zero celebration or banner that he rested and jumped `Power 4 → 8`. | Dim the room lighting softly during rest and show a brief `Rested · Power 4 → 8` pill over the room when Alex wakes. |
| `UX-U11` | Interrupted match resume (`interrupted-home`, `interrupted-review`) | 7 | 6 | 5 | 6 | 5 | **29** | `REVIEW PAUSED SET` uses a medieval crossed-swords icon (`⚔`), neither screen shows the saved score (`0–0, 15–15`), and on `390x664` the `× DISCARD SET...` button is sliced horizontally in half behind the bottom tab bar. | Replace crossed swords with a play/padel icon, display the exact saved score right on `RESUME SET`, and add scroll clearance above the dock so `DISCARD SET` never clips. |
| `UX-U12` | Later story chapters (`later-chapters`) | 8 | 7 | 7 | 7 | 6 | **35** | Same clipping defect as S52: `Masters title` under `Next chapter unlock` is sliced through the middle on `390x664` despite generous empty margin inside the chapter card. | Reduce the chapter hero card height slightly so `Next chapter unlock` displays cleanly on both sizes. |
| `UX-U13` | Banked case reload (`keep-reload`) | 8 | 6 | 5 | 6 | 7 | **32** | Cleanly clears the case prompt after reload, but inherits Home's unexplained `1/8` badge, dark circular room vignette, and pixel-vs-anime art split. | Apply the same Home framing fixes as `UX-S03` (wider room stage, plain `Home 1/8` label, unified badge language). |
| `UX-U15` | Voluntary Practice (`practice-live`, `practice-return`) | 6 | 6 | 5 | 6 | 5 | **28** | Top HUD switches from rounded squares (`UX-S19`) to **circles** on the exact same court, the hint banner covers the bell tower clock face, and `Right: tap or hold · up direct · down lob` overlaps the near glass rail with awkward right-aligned wrapping. | Reuse the exact same court HUD buttons as live matches, tuck the one-line hint neatly into the lower wooden margin instead of the clock tower, and keep touch hints left-aligned. |
| `UX-AG02` | Athlete Fresh (`fresh-athlete`) | 7 | 4 | 4 | 4 | 6 | **25** | A single lonely `Training` tab stretches full-width across the top bar looking half-rendered, a dashed card peeks clipped behind the bottom dock on `390px`, and the dense 3D-dumbbell dashboard hits a brand-new 0-set player immediately. | Hide the single-item subtab bar until a second subtab unlocks, fix the bottom dock clipping, and greet 0-set players with a simpler starter drill card. |
| `UX-AG03` | In-Court Settings (`court-settings`) | 8 | 7 | 7 | 7 | 7 | **36** | The `LEFT-HANDED AIM` toggle displays `Move: left · Aim: right` while OFF (standard right-handed), making it ambiguous whether switching it ON enables or flips that layout; circular `X` clashes with square court buttons above. | Change the row label to `Swap sides (Move right · Aim left)` so ON/OFF is unmistakable and match the rounded-square button corner radius. |
| `UX-AG04` | Athlete Name / Look (`name-look`) | 8 | 7 | 6 | 8 | 8 | **37** | Identical to `UX-S01`: glossy 3D orb swatches clash with the flat dark-teal palette, the portrait terminates at a harsh horizontal cut behind `Alex`, and British `COLOUR` clashes with `$`. | Flatten the swatches to match the UI palette, soften the portrait base into the gradient, and standardize US/UK spelling across the app. |
| `UX-AG05` | Living Home Fresh & Active (`fresh-living`, `active-living`) | 5 | 6 | 5 | 6 | 6 | **28** | Same Living Home defects as `UX-S06`: no visible `Train` entry when idle, confusing `Trial` badge in the top bar, and Alex's push-ups collide with both the white gift box and bed corner on `320px`. | Relocate the starter gift box clear of the exercise mat, expose a calm `Train` button when idle, and drop the `Trial` pill from the main header. |
| `UX-S64` | Banked case opening (`opening`) | 7 | 5 | 3 | 8 | 8 | **31** | A giant copper-strapped fantasy pirate treasure chest fills the entire screen in a padel sports RPG, while `TAP TO OPEN` looks strangely muted compared to the app's bright gold primary buttons. | Replace the wooden pirate chest with a sleek branded padel equipment duffel/hardcase and style `TAP TO OPEN` with a warm inviting pulse. |
| `UX-S65` | Earned item reveal (`item`) | 8 | 7 | 6 | 8 | 8 | **37** | The cryptic green minus-sign (`—`) icon in the top-left corner of the shorts card reads like a downgrade/error, and `+0.81 Agility · +0.09 Control` exposes noisy fractional math. | Replace the `—` square with a plain text badge (`Standard fit`) and display whole or single-decimal stat gains. |
| `UX-S66` | Cash & PP reveal pages (`cash`, `pp`) | 8 | 5 | 5 | 8 | 8 | **34** | Dedicates a full-screen golden god-ray celebration to **`+$0.25 CASH`** (25 cents!), and switches art style mid-sequence from flat vector coin outlines on page 2 to a glossy shaded 3D ball on page 3. | Combine minor Cash and PP bonuses onto one punchy card (save full-screen fanfare for gear/jackpots) and render both currency icons in the same illustration style. |
| `UX-S67` | Case summary (`summary`) | 8 | 7 | 6 | 7 | 7 | **35** | Same as `UX-S26`: unexplained green `—` square on the item card and noisy two-decimal `+0.81 / +0.09` stats distract from an otherwise clean `WEAR & CONTINUE` decision. | Swap the `—` badge for a clear label and show a visual `Before → After` kit bar instead of hiding `Court numbers` behind a collapsed link. |
| `UX-S68` | Automatic rest timer & waking (`rest-timer`, `awake-chooser`) | 7 | 6 | 7 | 6 | 6 | **32** | `rest-timer` is clear and calm, but `awake-chooser` clips `Training details` horizontally in half at the bottom of `390x664` (and hides it completely on `320px`) while leaving the 4 exercise tiles without level badges. | Trim hero-card padding on `awake-chooser` so `Training details` clears both viewports and stamp current levels onto all four exercise tiles. |
| `UX-S69` | Practice completed (`practice-complete`, `return-title`) | 7 | 5 | 6 | 7 | 6 | **31** | The translucent `Practice complete` box sits straight over `Alex · YOU` and `Mateo Vega` nameplates so text bleeds behind it, uses a muted dark green button instead of the app's gold CTA, and reports zero stats from the 30-second session. | Dim the court cleanly behind the completion card, highlight `Back to Matchday` in gold, and show 2–3 motivating practice counters (shots returned, lobs landed, glass saves). |

---

### The 10 Weakest Screens (in Order, Weakest First)

1. **`UX-S28` — Gear compare (`19/50`, avg `3.8`)**: On `320x568` both compared items are scrolled completely off the top of the screen so you literally cannot see what you are comparing; even at `390x664` both icons are half-sliced, and Agility is inconsistently renamed `Running`.
   ![UX-S28 clipped on 320px](antigravity-review-1-img/p1-s28-compare-clipped-320.jpg)
2. **`UX-S36` — Kit / Court stats (`19/50`, avg `3.8`)**: Pure diagnostics accordion with zero next action, repeating `No gear bonus` three times under unexplained physics metrics (`25.7 m/s`, `±42 cm`), with `Find copies` clipped above on `390px`.
   ![UX-S36 court stats](antigravity-review-1-img/p1-s36-court-stats-320.jpg)
3. **`UX-S41` — Element training / Mastery (`20/50`, avg `4.0`)**: Slaps `Fire / Air / Water` fantasy elemental schools onto realistic 3D dumbbells inside a grounded padel game, buried under confusing dual rank counters (`Permanent rank 2 → 3`, `Training ranks 0/2`, `45 earned sessions left`).
   ![UX-S41 element training](antigravity-review-1-img/p1-s41-element-training-320.jpg)
4. **`UX-S25` — Result details (`22/50`, avg `4.4`)**: Reads like an internal QA telemetry printout (`Active sim: 2m 19s · No intervention recorded`) above two collapsed rows in a barren sheet.
   ![UX-S25 result details](antigravity-review-1-img/p1-s25-result-details-320.jpg)
5. **`UX-S32` — Older series quote (`22/50`, avg `4.4`)**: Clips `BUY AND OPEN · 12 PP` at the bottom of `320x568` and pushes `KEEP 98 PP` completely off-screen, while displaying your `98 PP` balance in the price slot above dense legalistic caveats and a pirate chest.
   ![UX-S32 older quote clipped](antigravity-review-1-img/p1-s32-older-quote-320.jpg)
6. **`UX-S35` — Fit kit sheet (`22/50`, avg `4.4`)**: Only 5 of 6 slots appear (missing **Grip** with no scroll cue), scrolls its own header off on `320x568`, and hides any Apply/Confirm CTA.
   ![UX-S35 fit kit missing grip](antigravity-review-1-img/p1-s35-fit-kit-320.jpg)
7. **`UX-S34` — Gear upgrade / Item levels (`23/50`, avg `4.6`)**: Buried inside the nested `Kit & upgrades` accordion with `Fit whole kit` sliced off above, displaying a bare `0/1 copies` bar with no upgrade preview or merge interaction.
   ![UX-S34 item levels](antigravity-review-1-img/p1-s34-copies-320.jpg)
8. **`UX-S30` — Collection by slot (`23/50`, avg `4.6`)**: Five of six rackets are identical grey silhouettes bearing garbled pseudo-text across the racket face, zero next action explains how to acquire locked pieces, and switching to `My sets` shifts the tab bar vertically.
   ![UX-S30 collection by slot](antigravity-review-1-img/p1-s30-collection-slot-320.jpg)
9. **`UX-S10` — Home saving / moving (`24/50`, avg `4.8`)**: Harsh dark-purple vertical letterboxing frames the room art above confusing mortgage/gym math (`All 5 stations to Lv 25`, `0/120 local levels`, `FUND 57 GYM LEVELS · $376`).
   ![UX-S10 home funding](antigravity-review-1-img/p1-s10-home-funding-320.jpg)
10. **`UX-S07` — Living actual exercise (`25/50`, avg `5.0`)**: Actually fails viewport verification on `320x568` because `Push-ups, 5 min. Effort saved` falls completely below the fold, while `390x664` slices `Training details` in half at the bottom edge.
    ![UX-S07 stopped receipt 390](antigravity-review-1-img/p1-s07-stopped-390.jpg)

*(Notable severe single-viewport regression just outside the bottom 10: **`UX-S24` First win** at `390x664`, where the primary gold `Open case` CTA is cut completely below the fold behind `MORE BELOW · GEAR & DETAILS`, and **`UX-S11` Home shop** at `390x664`, where `$18,000` and `$40,000` overflow their pet card borders.)*

| `UX-S24` (`390x664` — `Open case` cut off) | `UX-S11` (`390x664` — price overflow) | `UX-U11` (`390x664` — `DISCARD SET` sliced) |
| :---: | :---: | :---: |
| ![UX-S24 390](antigravity-review-1-img/p1-s24-first-win-390.jpg) | ![UX-S11 390](antigravity-review-1-img/p1-s11-decor-overflow-390.jpg) | ![UX-U11 390](antigravity-review-1-img/p1-u11-interrupted-review-390.jpg) |

---

### The 5 Places Where Two Screens Look Like Two Different Games

1. **Ordinary Training (`UX-S37` / `UX-S08`) vs. Living Training (`UX-S38`)**:
   Ordinary Training looks like a cold dark-mode fitness spreadsheet—realistic grey 3D dumbbells, raw `Drive 25.7 → 26.7 m/s`, striped orange progress bars, and `Sofia / Home drill / Long drill` timer cards. Living Training looks like a warm illustrated character RPG with full-body painted poses of Alex doing push-ups, footwork, and wall ball against a clean teal stamina bar.
   | `UX-S37` Ordinary Training | `UX-S38` Living Training |
   | :---: | :---: |
   | ![UX-S37](antigravity-review-1-img/p1-s37-ordinary-training-390.jpg) | ![UX-S38](antigravity-review-1-img/p1-s38-living-training-320.jpg) |

2. **Matchday (`UX-S16`) vs. Earned Case Opening (`UX-S64` / `UX-S24`)**:
   Matchday sells a grounded, sun-drenched Mediterranean padel club with hand-painted court verandas and stylish character portraits. One win later, `UX-S64` drops you onto a dark green sunburst screen staring at a medieval copper-strapped wooden pirate treasure chest straight out of a fantasy gacha game.
   | `UX-S16` Matchday | `UX-S64` Earned Case |
   | :---: | :---: |
   | ![UX-S16](antigravity-review-1-img/p1-s16-matchday-390.jpg) | ![UX-S64](antigravity-review-1-img/p1-s64-chest-opening-390.jpg) |

3. **Home Isometric Room (`UX-S03` / `UX-S06`) vs. Match Court (`UX-S19`) vs. Character Portraits (`UX-S16` / `UX-S42`)**:
   Even across the three main bottom tabs, Alex himself switches art direction completely: warm painted isometric diorama with a tiny pixelated sprite on `Home`, smooth modern anime/comic-book bust on `Match` and `Profile`, and crisp 16-bit retro pixel art on the `Court`.
   | `UX-S03` Home | `UX-S19` Live Court |
   | :---: | :---: |
   | ![UX-S03](antigravity-review-1-img/p1-s03-home-fresh-320.jpg) | ![UX-S19](antigravity-review-1-img/p1-s19-court-320.jpg) |

4. **Training Tab (`UX-S37`) vs. Element Training & Profile (`UX-S41` / `UX-S42`)**:
   Inside the very same `Athlete` tab, `Training` calls the stats `Power / Agility / Control` with sports icons (lightning, footprints, target) and values `4 / 6 / 5`. Open `Profile` or `Element training` one tap away and suddenly you are in an elemental fantasy RPG (`Fire school`, `Air`, `Water`) with flame/wind/water-drop icons and `0 / 0 / 0` permanent ranks.
   | `UX-S41` Element Training | `UX-S42` Athlete Profile |
   | :---: | :---: |
   | ![UX-S41](antigravity-review-1-img/p1-s41-element-training-320.jpg) | ![UX-S42](antigravity-review-1-img/p1-s42-profile-zero-ranks-320.jpg) |

5. **Match Court (`UX-S19`) vs. Practice Court (`UX-U15`)**:
   Even two live court screens fail to share one UI kit: the real match uses rounded-square dark buttons (`←`, `1×`, `⏸`, `⚙`), whereas Practice swaps the exact same buttons (`←`, `⏸`, `⚙`) into circles and changes the header badge styling on the exact same pixel-art court.
   | `UX-S19` Match Court | `UX-U15` Practice Court |
   | :---: | :---: |
   | ![UX-S19](antigravity-review-1-img/p1-s19-court-320.jpg) | ![UX-U15](antigravity-review-1-img/p1-u15-practice-live-320.jpg) |

---

### 5 Ideas That Would Make a Player Remember This Game

1. **Turn the Back Glass Into Your Living Career Scrapbook**: Instead of a static `ALEX` sticker behind the far glass and flat portrait thumbnails in the Album, hang small pixel banners for your actual club titles, sponsor logos (`Café Globo`, `Rayo Juice`), and rival head-to-head tally right on the club walls—and let the Album save real 3-second pixel-art match-point snapshots (`3–2` winner off the glass!) instead of recycled profile icons.
2. **Signature Rivals With One Unforgettable Habit**: Give every rival pair one visible, unmistakable on-court quirk you spot before you read their names—e.g. Rafa bounces the ball twice and wears a glowing neon headband while lobbing off his back foot, Diego camps tightly at the net tapping his racket before every serve, and Mia & Leo fist-bump in the center after every winner.
3. **Real Doubles Chemistry Moments Between Points**: Mateo's between-point one-liners (`"I do not know these two. Good. They do not know me."`) are already the warmest spark of personality in the game; pair them with a 1-second pixel animation where Alex and Mateo actually jog to the center line to tap rackets after a big winner—or let the player tap a 1-word partner call (`"Stay net"`, `"Lob Bea"`, `"My glass"`) that visibly shifts Mateo's positioning on the very next point.
4. **Replace Loot Chests With a Club Pro-Shop Kit Bag You Unzip**: Padel players love rackets, overgrips, and shoes—not pirate treasure chests. Turning cases into a zippered club duffel bag (with club patches, tissue paper, and a real grip/racket reveal that immediately updates Alex's racket and shirt color on the court!) would fuse the collection loop with authentic padel fantasy.
5. **"Glass-Wall Slow-Mo" Signature Camera Beat**: Padel's single most iconic spectacle is letting a booming smash rebound off the back glass and whipping a counter-drive from the corner. Trigger a subtle 250ms hitstop, slight zoom, dust puff off the glass, and crowd gasp whenever a player executes a true back-glass counter or clean `x3` smash—making one point per set feel electric enough to share.

---

## PART 2. The Court (Live Playtest Across Sizes & Control Modes)

### Playtest Summary

Six live sessions were run on the real release build of `02ec61279f540a8f0f15603b904d1ee4b6b0f0d9` with real Chrome CDP multi-touch input (`Input.dispatchTouchEvent`) for `Assisted` and `Manual`, covering both `320x568` and `390x664`, all three control modes (`Auto`, `Assisted`, `Manual`), both indoor (`Municipal Club`) and outdoor (`Regional Clay Circuit`) venues, and three rival pairs (`Mia & Leo`, `Rafa & Bea`, `Camila & Diego`). WebAudio `AudioBufferSourceNode` and `OscillatorNode` calls were logged throughout.

| Run | Size | Mode | Venue & Rival | Completed? | Score | Duration | Frames | Audio Buffers / Oscs / Crowd |
| --- | --- | --- | --- | --- | --- | ---: | ---: | --- |
| `set1` | `320x568` | Auto | Municipal Club vs `Mia & Leo` | Yes (full set) | Won `3–1` | `35.0s` | 54 | `29` buf (`26` impact, `3` crowd) / `12` osc |
| `set2` | `320x568` | Assisted | Regional Clay vs `Rafa & Bea` | Yes (full set) | Lost `0–2` | `160.1s` | 75 | `130` buf (`116` impact, `14` crowd, `2` hush) / `35` osc |
| `set3` | `320x568` | Manual | Municipal Club vs `Mia & Leo` | Yes (full set) | Won `3–0` | `44.9s` | 50 | `48` buf (`44` impact, `4` crowd, `1` hush) / `12` osc |
| `set4` | `390x664` | Auto | Regional Clay vs `Rafa & Bea` | Yes (full set) | Lost `0–2` | `103.5s` | 75 | `209` buf (`195` impact, `14` crowd, `1` hush) / `26` osc |
| `set5` | `390x664` | Assisted | Municipal Club vs `Mia & Leo` | Yes (full set) | Won `3–1` | `48.2s` | 47 | `47` buf (`42` impact, `5` crowd, `1` hush) / `15` osc |
| `set6` | `390x664` | Manual | Regional Clay (Title) vs `Camila & Diego` | Timed out at `240s` (`0–1`+) | In progress | `240.3s` | 75 | `118` buf (`104` impact, `14` crowd, `0` hush) / `46` osc |

### Direct Answers to the Six Court Questions

- **When is the ball lost from sight?** (1) Crossing dead-on over the bright white net tape with no dark halo (`set2 t=4.6s`), (2) on lobs and far-side strikes when the yellow ball overlaps a rival's torso/shorts right above their glowing neon-yellow active nameplate (`set1 t=22.9s`, `set4 t=13.5s`, `set3 t=19.8s`), and (3) during serves when the ball sits behind Alex's leg or shoulder (`set1 t=0.8s`, `set6 t=2.2s`).
- **Which strokes look the same?** **Smash** (`set4 t=4.7s`, `t=5.9s`) and **Bandeja** (`set4 t=8.8s`) look virtually identical—same upright stance, same flat white straight trail, zero jump/extension contrast. Even worse, **Bandeja follow-through** (`set4 t=14.6s`), **Lob follow-through** (`set6 t=60.4s`), **far-side overhead** (`set3 t=19.8s`), and **Mateo's point-win celebration** (`set5 t=47.7s`) reuse the exact same stiff single-arm-up sprite pose! And **Glass return** (`set4 t=47.1s`) shows Mateo facing forward mid-court with a routine side-arm swing instead of turning toward the back glass.
- **When does a rally feel flat?** (1) Starter matches (`First to 3` points) end almost entirely on routine unforced errors (`Double fault`, `Volley missed`, `Bandeja into the net`, `Lob into the net`—4 of 4 points in `set1` and 3 of 3 in `set3`), (2) long clay rallies (`set4 t=11.7s–21.5s`, `t=41.7s–49.8s`) loop high lobs/bandejas at an unchanging metronome cadence with zero hitstop, camera punch, or crowd energy build, and (3) Manual mode imposes `Movement slowed` whenever you aim (`set6 t=60.4s`), making rallies feel syrupy.
- **Can you tell two rival pairs apart without their names?** Barely. Every rival pair shares the exact same female-left / male-right body rig, height, posture, and animation cycle at ~30px court scale. `Mia & Leo` read as a pair only because both wear matching orange shirts (`set3 t=19.8s`), whereas `Rafa & Bea` (`set4 t=13.5s`) and `Camila & Diego` (`set6 t=2.2s`) wear mismatched shirts whose blue/slate tops blend straight into the blue turf—making Rafa and Diego nearly interchangeable once nameplates are hidden.
- **What does the partner do that feels alive or dead?** *Alive*: Mateo's dry between-point dialogue (`set2 t=7.9s`), dynamic `Mateo · Chase` / `YOU · Cover` court tags (`set2 t=4.6s`, `set4 t=13.5s`), and active half-court coverage even when you play Manual (`set3`). *Dead*: When you win a point or set (`set2 t=7.9s`, `set5 t=47.7s`), Mateo celebrates facing *away* from the camera toward the empty net (never turning toward Alex or tapping rackets); when you lose (`set4 t=103.0s`), both Alex and Mateo freeze in their wide athletic crouch; and in `set2` Mateo threw away **5 separate points on identical smash errors** (`t=40.3s, 48.1s, 76.0s, 90.4s, 113.4s`) without ever shifting to a safer shot.
- **What is missing in sound and crowd?** Visually, the 12 spectators behind the glass remain pixel-frozen during every single rally (only flipping to a single static raised-hands sprite *after* a point ends, and getting decapitated by camera zoom on `320px` between points). In audio (verified from WebAudio logs + `courtSound.ts`/`crowdSound.ts`), the game plays only 9 short synthesized contact impulses (`40–296ms`), 3 filtered white-noise applause bursts (`1.1s / 1.8s / 2.8s`) delayed `+120ms` after points, a rare quiet `3s` noise hush (`0–2` times/set), and tiny synth oscillator beeps. Completely missing: continuous venue ambience (hall echo vs. outdoor breeze/birds), spoken umpire score calls (`"15–love"`, `"Deuce"`, `"Fault"`), partner vocal cues (`"Mine!"`, `"Lob!"`, `"Glass!"`), mid-rally crowd gasps on near-misses/net cords, and audible shoe-on-turf skids (footsteps are buried at gain `0.014` and muted on every ball-contact frame).

---

### Strongest Findings (14 Findings, Strongest First)

#### 1. Smash, Bandeja, Lob follow-through, and even celebration share the same pose and flat ball trail
- **Timestamps**: `set4-390-auto` `t=4.7s` (`You · Smash`), `t=8.8s` (`Mateo Vega · Bandeja`), `t=14.6s` (`You · Bandeja`)
- **What is visible**: Without the top text banner, a `Smash` (`t=4.7s`) and a `Bandeja` (`t=8.8s`) are visually identical—same straight white ball trail, same grounded stance, zero leap or snap—while `You · Bandeja` (`t=14.6s`) uses the exact same single overhead arm-up frame reused for lobs (`set6 t=60.4s`) and Mateo's victory celebration (`set5 t=47.7s`).
| `t=4.7s` (`You · Smash`) | `t=8.8s` (`Mateo · Bandeja`) | `t=14.6s` (`You · Bandeja`) |
| :---: | :---: | :---: |
| ![Smash](antigravity-review-1-img/p2-f04-stroke-smash.jpg) | ![Bandeja](antigravity-review-1-img/p2-f05-stroke-bandeja.jpg) | ![Overhead pose](antigravity-review-1-img/p2-f06-stroke-overhead-same.jpg) |

#### 2. The ball vanishes over the bright white net tape while glowing yellow nameplates steal eye focus
- **Timestamp**: `set2-320-assisted` `t=4.6s`
- **What is visible**: As Rafa strikes, the pale yellow ball passes dead-on across the white net tape with no dark outer rim or shadow underneath, while `Rafa`'s nameplate flashes bright cream-yellow—the exact same luminance/hue as the ball—pulling attention away from the contact point.
![Ball lost on net tape](antigravity-review-1-img/p2-f01-ball-lost-net-tape.jpg)

#### 3. On `320x568` multi-touch play, the virtual joystick and aim ring sit directly on top of player nameplates
- **Timestamp**: `set2-320-assisted` `t=5.9s` (`[TOUCH_HELD]`)
- **What is visible**: Holding left movement and right aim at once plants the cyan thumbstick squarely across `Mateo Vega`'s bright nameplate and the dashed gold aim circle directly over `Alex · YOU`, while two stacked banners (`Manual move` + `Aim: lob · deep · Movement slowed`) cover the clock tower.
![Touch controls overlap nameplates](antigravity-review-1-img/p2-f08-touch-overlaps-nameplates.jpg)

#### 4. High lobs disappear against far-court bodies, and the `Drag to run` tutorial box stays stuck on screen in Auto mode
- **Timestamp**: `set1-320-auto` `t=22.9s` (`Auto`, `2×`)
- **What is visible**: During `Mateo Vega · Lob`, the yellow ball sits right over Mia's torso/racket with only a faint grey drop line, and 23 seconds into an `Auto` set the giant `Drag to run / Let go: your player plays on` box still blocks the entire bottom-left quadrant of the court.
![Ball lost on lob + sticky tutorial](antigravity-review-1-img/p2-f02-ball-lost-lob-body.jpg)

#### 5. Back-glass returns look like routine mid-court backhands—no turn to the glass, no glass contact read
- **Timestamp**: `set4-390-auto` `t=47.1s` (`Mateo Vega · Returned off glass`)
- **What is visible**: Despite the blue callout `Returned off glass`, Mateo stands well forward near the service line facing straight ahead toward the net with a flat side-arm extension, nowhere near the back glass wall and with zero glass ripple or rebound trail.
![Glass return mid-court](antigravity-review-1-img/p2-f07-stroke-glass-midcourt.jpg)

#### 6. Rival pairs share one identical body rig and blue/slate kits blend straight into the blue turf
- **Timestamps**: `set3-320-manual` `t=19.8s` (`Mia & Leo`), `set4-390-auto` `t=13.5s` (`Rafa & Bea`), `set6-390-manual` `t=2.2s` (`Camila & Diego`)
- **What is visible**: Hide the floating nameplates and every rival duo has the exact same female-left / male-right silhouette and animation cycle; `Mia & Leo` stand out only by matching orange jerseys, while Rafa's light-blue shirt and Diego's slate-blue shirt sink directly into the blue court floor and look barely distinguishable from each other.
| `Mia & Leo` (`set3 t=19.8s`) | `Rafa & Bea` (`set4 t=13.5s`) | `Camila & Diego` (`set6 t=2.2s`) |
| :---: | :---: | :---: |
| ![Mia and Leo](antigravity-review-1-img/p2-f10-rivals-mia-leo.jpg) | ![Rafa and Bea](antigravity-review-1-img/p2-f11-rivals-rafa-bea.jpg) | ![Camila and Diego](antigravity-review-1-img/p2-f12-rivals-camila-diego.jpg) |

#### 7. Partner Mateo celebrates facing away from the camera, never turning toward Alex, and freezes on defeat
- **Timestamps**: `set5-390-assisted` `t=47.7s` (win `3–1`), `set4-390-auto` `t=103.0s` (loss `0–2`)
- **What is visible**: On match victory (`t=47.7s`), Alex turns forward pumping his fist under falling confetti while Mateo stays turned away facing the empty net on one foot; on defeat (`t=103.0s`), both Alex and Mateo remain frozen in their wide ready-to-receive athletic crouch while Rafa and Bea mirror the same two-arms-up celebration.
| Victory (`set5 t=47.7s` — Mateo faces away) | Defeat (`set4 t=103.0s` — frozen crouch) |
| :---: | :---: |
| ![Mateo celebrates backward](antigravity-review-1-img/p2-f13-partner-back-celebrate.jpg) | ![Frozen defeat stance](antigravity-review-1-img/p2-f15-loss-frozen-crowd-static.jpg) |

#### 8. Spectators are frozen wallpaper during rallies, and between-point zoom/banners decapitate the crowd
- **Timestamp**: `set2-320-assisted` `t=7.9s`
- **What is visible**: Across every active rally frame (`set4 t=4.7s, 8.8s, 13.5s, 14.6s, 47.1s`), all 12 spectators remain pixel-identical; then between points at `320x568`, the camera zoom plus the dark `Ask about tactics after Game 1` banner literally slices off the entire crowd's heads.
![Between points chops off crowd](antigravity-review-1-img/p2-f14-between-points-chops-crowd.jpg)

#### 9. Manual mode stacks 3 top banners over the clock tower, slows movement while aiming, and drops the opponent's name from Title Final's scoreboard
- **Timestamp**: `set6-390-manual` `t=60.4s` (`Title Final`)
- **What is visible**: Three pills (`Manual move`, `Rival break point`, `Aim: lob · deep · Movement slowed`) stack across the bell tower clock face; the top scoreboard shows `You 0 – 0` with the opponent team name completely blank; and Settings promises `No Auto` in Manual, yet serve prompts still read `Auto serve / Hold aim or Auto`.
![Manual HUD stack and missing rival name](antigravity-review-1-img/p2-f09-manual-hud-stack.jpg)

#### 10. Serve ball disappears behind Alex's body at windup
- **Timestamps**: `set1-320-auto` `t=0.8s` and `set6-390-manual` `t=2.2s`
- **What is visible**: At serve start (`t=0.8s`), the ball hides directly behind Alex's right leg as a clipped yellow crescent; on `set6` (`t=2.2s`), it overlaps Alex's left shoulder/teal jersey during windup before separating cleanly.
![Serve ball behind leg](antigravity-review-1-img/p2-f03-ball-lost-serve-body.jpg)

#### 11. Starter sets end mostly on routine unforced errors, making opening rallies feel anticlimactic
- **Evidence**: `set1-320-auto` (`t=9.5s` Alex Double fault, `t=25.6s` Leo Volley missed, `t=28.4s` Mia Bandeja into net, `t=34.5s` Mia Smash into net) and `set3-320-manual` (`t=11.0s` Mia Lob into net, `t=20.3s` Leo Smash into net).
- **What is visible**: Opening `First to 3` sets are only 3–4 points long and close almost exclusively on soft net/out errors (shown at `set1 t=34.5s` and `set5 t=47.7s` with the ball stuck on the net tape on match point) rather than memorable winners. *(Visible in `p2-f13-partner-back-celebrate.jpg` above: match point ends with the ball caught dead on the net.)*

#### 12. Partner AI repeatedly dumps smashes into the net/out without adjusting
- **Evidence**: `set2-320-assisted` log (`t=40.3s`, `48.1s`, `76.0s`, `90.4s`, `113.4s`) — Mateo Vega hit **five** smash errors in a single 2-game set (including deuce/game point at `t=90.4s`), giving away a `30–0` opening service game without switching to a safer bandeja. *(Paired with `p2-f14-between-points-chops-crowd.jpg` where Mateo's bravado line contrasts sharply with his 5 smash errors.)*

#### 13. Soundscape lacks venue ambience, umpire score calls, partner voice cues, and mid-rally crowd reactions
- **Evidence**: WebAudio telemetry across all 6 sets (`29–209` short `40–296ms` contact buffers, `3–14` delayed `1.1–2.8s` filtered-noise claps, `0–2` `3.0s` noise hushes, `12–46` simple oscillator beeps) and `courtSound.ts` / `crowdSound.ts`.
- **What is visible & audible**: Indoor brick hall (`Municipal Club`, `set1/set3/set5`) and sunny outdoor terracotta club (`Regional Clay`, `set2/set4/set6`) sound equally sterile between hits—zero ambient room/breeze bed, zero spoken `"15–love"` / `"Fault"` / `"Mine!"` audio, zero gasp on net-cord errors, and footsteps buried at `0.014` gain and suppressed on ball-contact frames. *(Illustrated by the contrast between indoor `p2-f10-rivals-mia-leo.jpg` and outdoor `p2-f11-rivals-rafa-bea.jpg`, which share no distinct ambient bed.)*

#### 14. Inconsistent nameplate width (`Mateo Vega`) and dead bottom wood bar crowd the small court
- **Timestamps**: `set1-320-auto` `t=0.8s` (`p2-f03`), `set2-320-assisted` `t=4.6s` (`p2-f01`)
- **What is visible**: Every player except Mateo uses a short first name (`Camila`, `Diego`, `Rafa`, `Bea`, `Mia`, `Leo`), while `Mateo Vega`'s wide full-name pill spans half the left service box; meanwhile, a solid brown wooden-plank strip occupies the bottom ~12% of every match frame as unused dead space.
