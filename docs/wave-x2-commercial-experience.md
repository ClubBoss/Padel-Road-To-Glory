# Wave X.2: commercial game experience (opt-in challenger)

Route: `/career/live?ux=wave-x2` (add `&lang=ru` for Russian). Without `ux=wave-x2` the PR99 Wave X.1
view (`ux=wave-x`) and the PR98 view (`/career/live`) render exactly as before.

The challenger is presentation only. It drives the same `UnifiedCareer` authority (one `CandidateCareer`,
one IndexedDB save `padel_wave9_unified_career_v1`), the same actions and the same settlement path. No
gameplay system, economy value, physics value, save format or LOCKED decision changes. The only edit to
existing code is the view switch in `src/experimental/liveSettlement/UnifiedCareer.tsx`.

## Why an integrated redesign, not a refinement

A conservative pass on X.1 (tighter spacing, new colours) would keep its structural problems: Home was a
framed card with stat tiles and empty space under it, the next objective was gone, a first match needed
Home → Matchday → Prepare → Play, named rival pairs could show another pair's portrait, the Career tab
invented frontier names that do not exist in the engine, and the reward screen read like a receipt with
"Back to Room" as the main action. Those are layout and information-architecture problems, so the
challenger re-plans each screen around one question: what should the player do next, and why is it
exciting?

## Design system (`src/experimental/waveX2/waveX2.css`)

- **Colour roles.** Night navy surfaces (`ink`, `navy`, `raised`) with one blue court accent. Optic yellow
  is reserved for the single primary action on a screen. Gold is only for achievements (titles, cups,
  milestones). Teal marks your side, coral marks the rival side. Rarity has its own fixed scale
  (common, rare, epic, legendary). Warm amber belongs to the home.
- **Type.** One display face (Oswald, OFL, shipped as two woff2 subsets: Latin and Cyrillic, 44 KB in total)
  for titles, labels and numbers in caps; the system UI face for sentences. Tabular numerals for money,
  scores and stats.
- **Touch.** Primary action 52 px high, buttons 44 px, compact buttons 40 px. Fixed 64 px bottom dock with
  four destinations. No screen needs horizontal scrolling at 320 px.
- **Components.** Top wallet bar, primary CTA, quiet button, card, chip, segmented control, meter, pair
  art (portrait or crest), hotspot, match ticket, faceoff, slot tile, road stop, reward sheet.
- **Motion.** Short entrance and reward reveals only. `prefers-reduced-motion` turns all of them off.

## Screens

- **Home.** The isometric room is the screen: full-bleed plate, warm light, contact shadow and Alex at
  room scale. Two hotspots (Gear, Train) open equipment and training directly; nothing requires walking,
  sleep or chores. The starter room keeps X.1's wardrobe and training corner but is colour-matched to the
  original warm room. A match ticket at the bottom carries the next objective (engine text), title
  progress, your pair against the next rival, and one primary action. Home always fits one screen, so
  Play is visible without scrolling on 320 x 568.
- **One-tap play.** "Play set" on Home prepares the same set the classic flow would prepare (same rival
  rotation, same plan) and opens the live court. Matchday is still there for choosing the rival, plan,
  arena cups and tours, and for "Quick result".
- **Athlete.** Gear, Training and Partner are three tabs of one screen. Gear shows Alex with all six slots
  around him. Each slot says honestly whether it changes how Alex looks on court (COURT) or only his
  stats (STATS), names the exact earned model, and states that card art shows the slot type, not the exact
  item. Training shows one drill per stat with the rest behind "More". Partner keeps chemistry, side, trial
  sets and switching.
- **Matchday.** Direction B: a faceoff of your pair against the selected rival, opponent picker, game plan
  and a collapsible arena drawer, with a sticky action dock.
- **Career.** "Your road": current objective with a route to the match, four stages with real engine names,
  rivals of the current stage, arena medals, then sponsor, film study, journal and settings behind
  disclosures.
- **Rewards.** A bottom sheet that celebrates: victory, defeat and milestone have their own tone, earned
  items are shown with rarity and an "Equip and view" action, defeat offers a rematch and training, and
  victory offers the next set. All values come from the settled receipt; nothing is recomputed.

## Truthful character art

Only four pairs have dedicated portraits (`BOUND_PAIR_PORTRAITS`): Mia & Leo, Nora & Sam, Inez & Dani and
Yara & Noa. Every other named pair gets a generated crest (initials, hue from the name, style line) instead
of borrowing another pair's portrait.

### Missing art package (smallest set that would remove every crest)

Eleven pair portraits in the existing painterly portrait style, 512 x 512 WebP, two people per frame:

1. Lina & Hugo, Rafa & Bea, Camila & Diego (Regional Clay Circuit)
2. Marcos & Elena, Nadia & Victor, Valeria & Tomas (Coastal Masters)
3. Bruno & Alba, Santi & Clara, Helena & Marco (Champions Arena)
4. Jules & Ren (Overhead Cup), Aya & Emil (Precision Cup)

No asset generation was run for this wave; adding these needs owner GO.

## Evidence and checks

- Unit: `tests/unit/waveX2Presentation.test.ts` (portrait binding, crest fallback, Home ticket equals the
  prepared rival, earned case attribution).
- Earned progression: `scripts/qa/wave-x2-earned-journey.ts` plays real sets through the real write path
  and real economy (`STOP_BEFORE_BUY=1` stops when a Sport Case becomes affordable, `NO_BUY=1` keeps
  playing). Its saved row is the browser fixture.
- Browser: `scripts/qa/wave-x2-browser.mjs` (`STEPS=shots,journey,earned,perf`) with disposable
  Chromium contexts on 127.0.0.1.

## Rollback

The challenger is opt-in by query parameter. To remove it, revert the Wave X.2 commits on
`claude/wave-x2-commercial-experience`, or close the draft PR; PR99 (`453bc6b`), PR98 (`d65a277`) and the
visual comparator (`f0333b3`) are untouched.
