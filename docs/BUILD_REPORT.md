# Padel: Road to Glory — P00 Build & Verification Report

**Milestone**: P00 — Remix Transformation & Sports Foundation (Master Build Wave v1.0)  
**Product Identity**: `padel-road-to-glory` (`Padel: Road to Glory`)  
**Target Repository**: `https://github.com/ClubBoss/Padel-Road-To-Glory`  
**Verified Donor Provenance**: `Poker Life: Zero to Legend` (G04, read-only technical donor `af37ffc9ea630eba06748f23bbeabbb447ef99d6`; starting independent Remix HEAD `9d329ae9c0eda6ab08e8055a513396724fe6146b`)

---

## 1. Checkpoint Completion Summary

### Checkpoint A — Isolation & Domain Transformation (`DONE`)
- Rebranded package, HTML entry point, metadata, locale strings, diagnostics, audio cues, and save namespace to `padel-road-to-glory`.
- Isolated all browser persistence keys (`padel_road_to_glory_save_v1`, `padel_road_to_glory_backup_v1`, `padel_road_to_glory_writer_lease_v1`, `padel_road_to_glory_diag_v1`, `padel_road_to_glory_tabs_v1`) and IndexedDB database (`padel_road_to_glory_db`).
- Enforced strict `productId === 'padel-road-to-glory'` envelope validation; verified in both unit tests and live headless Chromium that pre-existing `poker_life_save_v1` data is never loaded, migrated, overwritten, or deleted.
- Removed all executable poker engines, hand evaluators, cash/tournament simulations, poker venues, poker table renderer, poker UI sheets, donor build evidence (`docs/evidence/g02`, `g03`, `g04`, `docs/G04_COMPETITION_ADR.md`), poker-specific sprites (`vignette_live_club.png`, `decor_t3.png`), and donor prompt attachments from shipped output.
- Added automated static isolation guard in `scripts/lint-static.mjs` and verified zero poker strings/identifiers in `dist/`.

### Checkpoint B — Sports RPG Foundation (`DONE`)
- Implemented `AthleteState` separating **permanent abilities** (Primary Axes: **Power**, **Agility**, **Control** + 6 permanent skills: Court Technique, Power Hitting, Footwork Speed, Tactical IQ, Partner Sync, Conditioning) from **temporary readiness** (**Energy**, **Fuel/Nutrition**, **Morale**, **Fatigue**) with zero stat decay.
- Built fictional starter catalog (`src/content/catalogs/gameCatalog.ts`) with schema validation (`validateCatalog.ts`):
  - Work shifts (`Corner Cafe Shift`, `Neighborhood Parcel Run`, `Club Pro-Shop Desk` gated by Court Technique Lv 2).
  - Technical, Strength, and Footwork training drills (`Solo Wall Rally Drills`, `Home Core & Band Circuit`, `Park Jog & Sprint Intervals`, `Split-Step Ladder Drills`).
  - Guaranteed `$0`-safe recovery (`Rest on Bed`, `Mobility Stretch & Walk`, `Home Pasta Bowl`) plus paid nutrition (`Protein Recovery Shake`).
  - 4 trade-off padel rackets (`Club Loaner Fiberglass`, `Brisa Feather Control`, `Solano Teardrop Hybrid`, `Granite Diamond Smash`) with shape, weight, balance, comfort, and match arm load deltas — **no universal Power Score**.
  - 4 home/training room upgrade slots (`bed`, `training_gear`, `desk`, `decor`) with exact current-vs-next previews and independent real-time/offline courier deliveries.
  - 3 candidate doubles partners (`Mateo Vega "Hammer"`, `Sofía Navarro "Wall"`, `Lucas Romero "Spark"`) with complementary left/right court side preferences, strengths/weaknesses, and chemistry, plus Coach Elena.
  - 6 contextual perks across 3 archetypes (`Power Finisher`, `Control Tactician`, `Counterpuncher Runner`), Chapter 1 milestones, and non-rewarding Field Notes (`$0 / 0 XP`).
- Defined versioned deterministic 2x2 doubles match contracts (`src/core/match/contracts.ts`, `padel-match-contract-1.0.0`) reserving `P05.TACTICAL-MOMENTS` (`auto | tactical | training`) and shipping a strictly non-rewarding `$0 / 0 XP / 0 Rating` P00 Court Preview.

### Checkpoint C — World-First Mobile UX & 2-Round Visual Verification (`DONE`)
- Built cozy 16-bit pixel-art **Athlete Home** (`RoomScene`) featuring dynamic Wall Racket Rack (reflecting equipped starter/control/hybrid/power frame), Padel Sports Bag, Recovery Bed, Tactics Desk, Delivery Parcel box, strict single-character presence (never duplicating the hero when away), and view-only Follow vignettes.
- Built **Municipal Court 2 P00 Formation Preview** (`CourtScene`) synced live to player court side (`Left · Revés` / `Right · Drive`) and active doubles partner with explicit P01 Match Engine disclosure.
- Executed a full 2-round headless Chromium visual & interaction audit across `393x852`, `430x932`, `375x667`, `350x667`, `320x568`, `1440x900`, and `125%` large text scaling.

---

## 2. Exact Validation Commands & Measured Results

| Command | Measured Result |
| --- | --- |
| `bun install --frozen-lockfile` | **PASS** — 196 installs across 309 packages (0 changes) |
| `bun run typecheck` (`tsc --noEmit`) | **PASS** — 0 TypeScript errors |
| `bun run lint` (`node scripts/lint-static.mjs`) | **PASS** — 47 `src/` files + 6 `tests/` files checked, 0 issues (including poker-domain isolation gate) |
| `bun run test` (`vitest run`) | **PASS** — 6 test files passed, **22/22 tests passed** (`catalogAndSportsDomain`: 4, `storageAndIsolation`: 5, `clockAndOffline`: 4, `coreInvariants`: 4, `discoveryAndUx`: 3, `athleteCareerLoop`: 2) |
| `bun run balance:sim` (`tsx scripts/balance-sim.ts`) | **PASS** — All 3 20-minute career paths (`club_intern_control` $155→$1,178.23, `heavy_hitter_power` $165→$843.08, `cafe_runner_agility_skip` $185→$741.92), $0 strained recovery (`recovered=true`), and 6h bounded offline return + delivery + queue (`ok=true`) passed with 0 softlocks and 0 reserve breaches |
| `bun run build` (`vite build`) | **PASS** — 1708 modules transformed in 1.11s; `dist/assets/aistudio` verified excluded (`DIST_AISTUDIO_EXCLUDED_OK`); `dist/` zero-poker grep verified (`DIST_ZERO_POKER_OK`) |
| `SMOKE_PREFIX=r2 bun run smoke:browser` | **PASS** — 0 console errors, 0 page errors, 0 failed HTTP requests, 0 broken images, 0 horizontal overflow across all tested viewports (`393x852`, `430x932`, `375x667`, `350x667`, `320x568`, `1440x900`, `125%` text), direct Phaser Wall Racket Rack hotspot tap verified (`racketRackTapOk: true`), foreign `poker_life_save_v1` sentinel verified untouched (`pokerSentinelIntact: true`) |

---

## 3. Two-Round Visual & Functional Audit (`docs/evidence/p00/`)

### Captured Evidence (28 PNGs: 14 Round 1 + 14 Round 2)
- Round 1: `r1-01-title-393x852.png`, `r1-01-title-320x568.png`, `r1-02-home-minute0-393x852.png`, `r1-03-home-320x568.png`, `r1-03-home-350x667.png`, `r1-03-home-430x932.png`, `r1-04-home-125pct-393x852.png`, `r1-05-home-busy-393x852.png`, `r1-06-home-follow-393x852.png`, `r1-07-upgrade-preview-393x852.png`, `r1-08-town-shop-393x852.png`, `r1-09-court-preview-393x852.png`, `r1-10-athlete-stats-393x852.png`, `r1-11-desktop-1440x900.png`
- Round 2: `r2-01-title-393x852.png`, `r2-01-title-320x568.png`, `r2-02-home-minute0-393x852.png`, `r2-03-home-320x568.png`, `r2-03-home-350x667.png`, `r2-03-home-430x932.png`, `r2-04-home-125pct-393x852.png`, `r2-05-home-busy-393x852.png`, `r2-06-home-follow-393x852.png`, `r2-07-upgrade-preview-393x852.png`, `r2-08-town-shop-393x852.png`, `r2-09-court-preview-393x852.png`, `r2-10-athlete-stats-393x852.png`, `r2-11-desktop-1440x900.png`

### Defects Discovered in Round 1 & Verified Fixed in Round 2
1. **Phaser Click-Through Into Room Hotspots Under Open Bottom Sheets**: Tapping `Train` inside `AllActionsSheet` triggered `window`-level Phaser `pointerup` on the `bed` hotspot underneath, stacking `RoomObjectSheet` over `AllActionsSheet`. Fixed by disabling `input.windowEvents` in `PhaserCanvasHost.tsx` and guarding `RoomScene` hotspot handlers against non-canvas targets and open `[role="dialog"]` modals.
2. **Zombie Phaser Scene Listeners on Tab Switch (`Cannot read properties of undefined (reading 'sys')`)**: `game.destroy(true)` emitted `DESTROY` rather than `SHUTDOWN`, leaving stale `gameBridge` listeners throwing on every tick and blocking `CourtScene` live side updates. Fixed by cleaning up listeners on both `SHUTDOWN` and `DESTROY` plus checking `this.sys?.isActive()`; Round 2 `r2-09-court-preview-393x852.png` confirmed `Alex (You)` switches live to `LEFT · REVÉS`.
3. **Single-Tab Async Save Self-Conflict Race**: Concurrent `save()` calls within one tab interleaved across `await idbGet(...)` before `lastKnownRevision` updated, falsely tripping `stale_revision`. Fixed in `BrowserSaveStorageAdapter` by serializing in-tab writes via `writeQueue` and advancing `lastKnownRevision` atomically with `localStorage.setItem`.
4. **Cold-Boot Blank Canvas Window (`r1-02`)**: Added `gameBridge.emitSceneReady` + cozy loading indicator in `PhaserCanvasHost.tsx` (`data-phaser-ready="true"`), eliminating the empty dark box on startup.
5. **320px Title Right-Edge Overflow & 393px Vertical Void (`r1-01`)**: Separated starting cash and axis bonuses onto clean stacked rows and centered the Title layout vertically (`r2-01`).
6. **320px TopStatusBar Orphan Digit Wrap (`r1-03`)**: Added `whitespace-nowrap` and compact spacing so `Lv 1 · Rep 0` stays on one clean line (`r2-03`).
7. **RoomScene Prop Alignment & Follow Mode Overlay Overlap (`r1-05`, `r1-06`)**: Moved Wall Racket Rack to `(158, 158)` clear of the left window curtains, grounded the Bed at `(348, 224)`, spaced the Delivery Parcel box at `(248, 358)`, and hid the `"Tap racket rack, bed, desk, or bag"` overlay while in Follow mode (`r2-05`, `r2-06`).
8. **Busy Management Subtitle Ellipses & Upgrade Name Alignment (`r1-05`, `r1-07`)**: Shortened busy option subtitles for clean 393px fit, renamed `gear_mobility_kit` to `Recovery Chair & Bands` to match the ergonomic chair sprite truthfully, and allowed `line-clamp-2` wrapping on upgrade titles (`r2-05`, `r2-07`, `r2-11`).
9. **CourtScene Text Crispness (`r1-09`)**: Added `resolution: 2` text rendering and subtle corner floodlight glow in `CourtScene.ts` (`r2-09`).

---

## 4. Known Limitations & Environment Constraints
- **P01 Match Engine Not Yet Implemented**: P00 intentionally ships only the versioned match contract (`padel-match-contract-1.0.0`) and non-rewarding Court Formation Preview (`$0 / 0 XP / 0 Rating`). Full 2x2 match simulation, scoring, and tournament ladders begin in P01.
- **No Physical Mobile Device / Human Playtest**: All visual checks were executed in headless Chromium viewport emulation (`320px`–`1440px`), not on physical iOS/Android hardware or with external human playtesters.
- **Container Git State**: The AI Studio runtime workspace (`/app/applet`) does not include a `.git` repository directory; no automatic commit or remote push was executed from this environment.
