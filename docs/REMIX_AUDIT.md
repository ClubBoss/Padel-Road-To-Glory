# PADEL: ROAD TO GLORY — Remix Audit & Donor Provenance

## Donor Provenance
- **Target Project**: `Padel: Road to Glory` (`https://github.com/ClubBoss/Padel-Road-To-Glory`, starting HEAD `9d329ae9c0eda6ab08e8055a513396724fe6146b`)
- **Read-Only Technical Donor**: `Poker Life: Zero to Legend` (Wave G04, pinned commit `af37ffc9ea630eba06748f23bbeabbb447ef99d6`)
- **Isolation Policy**: Zero modifications to donor repository; zero loading, migrating, overwriting, or deleting of `poker_life_*` browser saves; all Padel storage/IDB/BroadcastChannel/diagnostics keys use `padel_road_to_glory_*` and verify `productId: 'padel-road-to-glory'`.

## Path-Level Module Classification

| Path | Disposition | Rationale & Action Taken |
| :--- | :--- | :--- |
| `src/adapters/clock/clock.ts` | **KEEP** | Pure injectable `SystemClock` / `FakeClock` — zero domain coupling. |
| `src/adapters/rng/prng.ts` | **KEEP** | Pure deterministic `Mulberry32Rng` / `hashSeed` — zero domain coupling. |
| `src/ui/components/BottomSheet.tsx` | **KEEP** | Accessible mobile bottom sheet (Escape, backdrop, focus restoration, 44px close). |
| `src/adapters/storage/saveStorage.ts` | **ADAPT** | Re-keyed to `padel_road_to_glory_*` & `padel_road_to_glory_db`; enforces `productId` check; preserves checksum, backup recovery, `FutureSchemaError`, and multi-tab `SaveConflictError`. |
| `src/adapters/diagnostics/localDiagnostics.ts` | **ADAPT** | Isolated to `padel_road_to_glory_diag_v1` with sports event taxonomy. |
| `src/adapters/audio/soundFx.ts` | **ADAPT** | Replaced `'card'` tone with `'racket'` impact tone. |
| `src/core/types.ts` | **ADAPT** | Rewritten around independent `AthleteState`, `PrimaryAxes`, `ReadinessState`, `RacketSpecs`, `PartnerProfileDef`, `PerkDef`. |
| `src/core/engine.ts` | **ADAPT** | Rewritten for sports shifts, training drills, recovery, partner chemistry, and Chapter 1 goals; preserves chronological tick, 8h offline cap, discrete-unit stop settlement, and queue revalidation. |
| `src/core/economy/ledger.ts` | **ADAPT** | Removed poker cash-session reserves/settlement; retained integer cents, idempotent tx IDs, and $50 protected living reserve. |
| `src/core/needs/needs.ts` | **ADAPT** | Adapted to temporary Athlete Readiness (`energy`, `nutrition`, `morale`, `fatigue`). |
| `src/core/delivery/delivery.ts` | **ADAPT** | Adapted to support rackets and home training gear with purchase -> delivery -> ownership -> equip separation. |
| `src/core/builds/builds.ts` | **ADAPT** | Adapted to contextual padel perks with capacity limits, cooldowns, trade-offs, and counterplay. |
| `src/core/progression/effects.ts` | **ADAPT** | Adapted to compute exact before/after diffs for both racket trade-off profiles and home gear modifiers. |
| `src/core/discovery/discovery.ts` & `recommendation.ts` | **ADAPT** | Adapted monotonic progressive discovery (`Home`, `Town`, `Court`, `Athlete`) and `>= 3` busy management shortcuts. |
| `src/core/match/contracts.ts` | **NEW** | Typed 2x2 doubles match contracts (`padel-match-contract-1.0.0`), `P05.TACTICAL-MOMENTS` reservation, and read-only `$0 / 0 XP` P00 Court Preview. |
| `src/content/catalogs/gameCatalog.ts`, `validation/validateCatalog.ts`, `locales/en.ts` | **ADAPT** | Replaced entirely with fictional Padel activities, 4 trade-off rackets, home gear, 3 candidate partners, Coach Elena, perks, goals, and Field Notes. |
| `src/application/store/gameStore.ts` | **ADAPT** | Isolated BroadcastChannel `padel_road_to_glory_tabs_v1`; removed poker session commands; added partner, side, racket equip, and court preview commands. |
| `src/game/scenes/RoomScene.ts`, `assets/pixelRoomRenderer.ts`, `assets/spriteCatalog.ts`, `bridge/gameBridge.ts` | **ADAPT** | Transformed room into cozy Athlete Home with dynamic procedural Padel Racket Wall Rack, sports bag, and athletic vignettes; excluded poker sprites. |
| `src/game/scenes/CourtScene.ts` | **NEW** | Cozy pixel-art 2x2 Municipal Padel Court architecture preview synced to live player side & partner selection. |
| `src/ui/screens/*` & `src/ui/components/*` | **ADAPT** | Rewritten for Padel: Road to Glory mobile-first UX (`TitleScreen`, `HomeScreen`, `CareerScreen` [Court], `CharacterScreen` [Athlete], `WorldScreen` [Town], `RacketThumbnail`, `ArchetypeBadge`). |
| `src/core/poker/*` (`handEvaluator.ts`, `nlheSimulator.ts`) | **EXCLUDE** | Deleted. Poker NLHE simulator must never be reused for padel matches. |
| `src/core/competition/eventCompetitionPrototype.ts` | **EXCLUDE** | Deleted. Old poker R&D prototype. |
| `src/game/scenes/TableScene.ts` | **EXCLUDE** | Deleted. Poker table renderer. |
| `src/ui/components/CompetitionBroadcastView.tsx`, `CompetitionPrototypeSheet.tsx`, `SchoolBadge.tsx` | **EXCLUDE** | Deleted. Poker broadcast & lab UI. |
| `scripts/compare-competition-engines.ts`, `scripts/process-sprites.mjs` | **EXCLUDE** | Deleted. Poker comparison harness & old sheet slicer. |
| `tests/unit/pokerEngine.test.ts` & donor `g01..g04` test files | **EXCLUDE** | Replaced with independent Padel domain + preserved infrastructure test suites. |
| `public/assets/sprites/vignette_live_club.png`, `decor_t3.png` | **EXCLUDE** | Deleted. Contained poker club / chip cabinet imagery. |
| `public/assets/aistudio/*` (old Poker Life prompts & third-party screenshots) | **EXCLUDE** | Deleted from active workspace (only Padel handover reference remains outside `dist/`). |
| `docs/evidence/g02`, `g03`, `g04`, `docs/G04_COMPETITION_ADR.md` | **EXCLUDE** | Deleted from active Padel evidence directory; donor provenance recorded here. |
| 27 neutral pixel-art PNGs in `public/assets/sprites/` | **KEEP (VERIFIED NEUTRAL)** | Original build-time sprites verified free of poker/casino iconography (room shell, neutral bed/desk/chair/aquarium/parcel, hero poses, barista/courier vignettes, character portraits). |
