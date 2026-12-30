# Home-1 Repair (`antigravity/home-1-fix`)

- **Base (`origin/main`)**: `b7efaebddc06ee5bdec63f4a48cf85a02cd31dc1` (PR #271)
- **Preserved donor (`antigravity/home-1`)**: `29251957efc22987b2132a08bdf5b21b165443ef` (untouched)
- **Successor branch**: `antigravity/home-1-fix`
- **Viewports verified**: `320x568` and `390x664` via `scripts/qa/atlas-screen-refresh.mjs` (40 before + 40 after matched native captures, 0 incomplete)
- **Tests modified**: none (0 test assertions weakened or changed)

## Claude Work Preserved (`c6109c40..b7efaebd`)

Zero files overlapped with PR #270 (`575b8382`, Living court in `src/adapters/audio/`, `src/experimental/integratedMatch/`, `src/experimental/livePractice/`, `src/experimental/careerWorld/courtSpectacle.ts`) or PR #271 (`b7efaebd`, After-the-Crown ladder in `CrownCard.tsx`, `ListShelf.tsx`, `crown.css`, `ladder.ts`). All existing Home/return/goal/practice/daily-task hooks and routes remain untouched.

## Repairs Applied

### 1. S03 / S04 / S05 — Removed duplicate floating Goal plate, responsive room framing
- Dropped the donor's `cn-room-goal-screen` floating plate completely (it duplicated the match objective, obscured the room wall/window, and truncated on 320px).
- Kept the enlarged room, wider radial plate feather, warm ambient glow, and plain `RoadPips` labels (`0/8 pts`, `0/2 wins`, `Title open`).
- 320×568: [S03 before](home-1-fix-img/UX-S03--fresh--320x568-before.jpg) → [S03 after](home-1-fix-img/UX-S03--fresh--320x568-after.jpg) · [S04 before](home-1-fix-img/UX-S04--early--320x568-before.jpg) → [S04 after](home-1-fix-img/UX-S04--early--320x568-after.jpg)
- 390×664: [S03 before](home-1-fix-img/UX-S03--fresh--390x664-before.jpg) → [S03 after](home-1-fix-img/UX-S03--fresh--390x664-after.jpg) · [S04 before](home-1-fix-img/UX-S04--early--390x664-before.jpg) → [S04 after](home-1-fix-img/UX-S04--early--390x664-after.jpg)

### 2. S04 / S05 / U11 — Full-width Home activities & Club set cleanly above the dock
- Removed the donor's side-by-side 2-column squeeze on `.cn-home-secondary`; both `Home activities` (`Sofia · offers ›` / `Lucas · offers ›`) and `Club set · Nadia & Victor 2—3` render full-width (`>=44px`), completely legible and unclipped above the bottom dock at both `320x568` and `390x664`.
- 320×568: [S05 before](home-1-fix-img/UX-S05--late-ordinary--320x568-before.jpg) → [S05 after](home-1-fix-img/UX-S05--late-ordinary--320x568-after.jpg) · [U11 before](home-1-fix-img/UX-U11--interrupted-home--320x568-before.jpg) → [U11 after](home-1-fix-img/UX-U11--interrupted-home--320x568-after.jpg)
- 390×664: [S05 before](home-1-fix-img/UX-S05--late-ordinary--390x664-before.jpg) → [S05 after](home-1-fix-img/UX-S05--late-ordinary--390x664-after.jpg) · [U11 before](home-1-fix-img/UX-U11--interrupted-home--390x664-before.jpg) → [U11 after](home-1-fix-img/UX-U11--interrupted-home--390x664-after.jpg)

### 3. S16 & Free Rally Return (`UX-U15` / `UX-S69`) — Complete 320px Title Matchday
- Fixed CSS cascade order in `courtNoirMatch.css` (`@media (max-height: 600px)` after `max-height: 660px`) and compacted vertical spacing so rival quote, `0–7` record, `PLAY FOR THE TITLE`, tactics, `Practice / Shots · friendly set`, and `Match preparation` all sit visually complete and `>=44px` above the bottom dock at `320x568` and `390x664`.
- Verified actual 30s Free rally completion and return (`UX-U15` / `UX-S69`) preserves the exact eligible unstarted title match at both sizes.
- 320×568: [S16 ordinary before](home-1-fix-img/UX-S16--ordinary--320x568-before.jpg) → [after](home-1-fix-img/UX-S16--ordinary--320x568-after.jpg) · [S16 title before](home-1-fix-img/UX-S16--title--320x568-before.jpg) → [after](home-1-fix-img/UX-S16--title--320x568-after.jpg) · [S69 return](home-1-fix-img/UX-S69--return-title--320x568-after.jpg)
- 390×664: [S16 ordinary before](home-1-fix-img/UX-S16--ordinary--390x664-before.jpg) → [after](home-1-fix-img/UX-S16--ordinary--390x664-after.jpg) · [S16 title before](home-1-fix-img/UX-S16--title--390x664-before.jpg) → [after](home-1-fix-img/UX-S16--title--390x664-after.jpg) · [S69 return](home-1-fix-img/UX-S69--return-title--390x664-after.jpg)

### 4. S14 Sponsor, S09 Invest, S15 More, U05 Sleep/Wake, S12 Cabinet, S01 Portraits, S06 Push-ups
- **S14 Sponsor**: Raised `Accept` visual & touch target to `min-height: 44px`, keeping concise terms (`Within N sets`), compact gift art, and all 3 offers accessible. ([320 before](home-1-fix-img/UX-S14--offers--320x568-before.jpg) → [after](home-1-fix-img/UX-S14--offers--320x568-after.jpg) · [390 before](home-1-fix-img/UX-S14--offers--390x664-before.jpg) → [after](home-1-fix-img/UX-S14--offers--390x664-after.jpg))
- **S09 Invest**: Unified warm-framed thumbnails + tactile buttons, tightened `<=350px` spacing so `New floodlights for Municipal Club` wraps cleanly and `Home gym` stays completely unclipped. ([320 before](home-1-fix-img/UX-S09--invest--320x568-before.jpg) → [after](home-1-fix-img/UX-S09--invest--320x568-after.jpg) · [390 before](home-1-fix-img/UX-S09--invest--390x664-before.jpg) → [after](home-1-fix-img/UX-S09--invest--390x664-after.jpg))
- **S15 More**: Preserved deduplication (removed duplicate `VIEW SPORT CASE` and `Playing style` rows) while restoring coherent painted illustrated sporting icons (`Trophies & milestones`, `Homes`, `Clubhouse notes`). ([320 before](home-1-fix-img/UX-S15--more--320x568-before.jpg) → [after](home-1-fix-img/UX-S15--more--320x568-after.jpg) · [390 before](home-1-fix-img/UX-S15--more--390x664-before.jpg) → [after](home-1-fix-img/UX-S15--more--390x664-after.jpg))
- **U05 Sleep/Wake**: Kept twilight sleep dim + bedside glow + `zZz`; changed wake badge to concise non-ellipsized workout outcome (`Power 4 → 8`). ([320 sleep before](home-1-fix-img/UX-U05--sleep-home--320x568-before.jpg) → [after](home-1-fix-img/UX-U05--sleep-home--320x568-after.jpg) · [320 wake before](home-1-fix-img/UX-U05--wake-home--320x568-before.jpg) → [after](home-1-fix-img/UX-U05--wake-home--320x568-after.jpg))
- **S12 Cabinet, S01 Portraits, S06 Push-ups**: Kept `1 earned title` + 4-club trophy shelf, portrait soft bottom fade, and boxed push-ups clearance. ([S12 320 after](home-1-fix-img/UX-S12--cabinet--320x568-after.jpg) · [S01 320 after](home-1-fix-img/UX-S01--edit--320x568-after.jpg) · [S06 active 320 after](home-1-fix-img/UX-S06--living-room-active--320x568-after.jpg))

## Unverified / Limitations
- `UX-AG01` and `UX-AG06` (Living Home title state / 30-set Living carrier) have no compatible signed disposable QA carrier in the current fixture index and remain `UNKNOWN`.
- Physical iOS/Android touch and VoiceOver remain open for human acceptance.

## Integration Notes for Claude
- `HomeRoom.tsx` no longer adds any `wallGoal` prop or floating overlay; its only new optional prop is `living.rested?: string` for the Living Home wake badge.
- `.cn-home-secondary` and `.cn-home-alternates` retain their exact DOM order and full-width layout in `WaveX2Home.tsx`, so parallel daily-task / return-entry additions in `.cn-home-secondary` or `#court-noir-home` will compose cleanly without CSS grid collisions.
- `courtNoirHome.css` adjusts `.premium-home-stage` width using `:has(.cw-saving)` and `:has(.cn-home-alternates)`; if daily tasks add a new direct row on Home, add a matching `:has(...)` budget rule or place it inside `Home activities` to preserve 320px dock clearance.
