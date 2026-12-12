# PADEL: ROAD TO GLORY — Architecture & Design Decision Log

> **Historical record (P00 / early project):** see [CURRENT_STATE](CURRENT_STATE.md) for the current baseline, Atlas authority and active streams. This document is retained for history, not current decisions or task scheduling.

## ADR-001: Hard Storage & Identity Isolation from Donor
- **Date**: P00 Wave
- **Decision**: Introduce `PRODUCT_ID = 'padel-road-to-glory'` in both `AthleteState` and `SaveEnvelope`, isolate all browser keys to `padel_road_to_glory_*`, IndexedDB to `padel_road_to_glory_db`, BroadcastChannel to `padel_road_to_glory_tabs_v1`, and diagnostics to `padel_road_to_glory_diag_v1`.
- **Rationale**: Prevents accidental loading, migration, corruption, or deletion of donor Poker Life saves on shared browser origins. Verified by unit tests and browser smoke test with a `poker_life_save_v1` sentinel key.

## ADR-002: Three Permanent Primary Axes + Separate Temporary Readiness
- **Date**: P00 Wave
- **Decision**: Model permanent athlete identity around **Power**, **Agility**, and **Control** plus 6 permanent Padel Skills (`court_technique`, `power_hitting`, `footwork_speed`, `tactical_iq`, `partner_sync`, `conditioning`), strictly decoupled from temporary **Readiness** (`energy`, `nutrition`, `morale`, `fatigue`).
- **Rationale**: Honors the no-permanent-stat-decay promise while keeping daily recovery, food, rest, and fatigue management meaningful.

## ADR-003: Trade-Off Racket Profiles Without Universal Power Score
- **Date**: P00 Wave
- **Decision**: Model rackets (`Club Loaner Fiberglass`, `Brisa Feather Control`, `Solana Teardrop Hybrid`, `Martillo Diamond Carbon`) with explicit directional modifiers (`powerMod`, `controlMod`, `maneuverabilityMod`, `comfortMod`, `fatiguePerMatchMod`) and visible red/green diff lines in `previewEquipmentInstall`.
- **Rationale**: Prevents linear pay-to-win power creep and encourages swapping owned rackets to complement your doubles partner and archetype.

## ADR-004: Honest Non-Authoritative P00 Court Preview + `P05.TACTICAL-MOMENTS` Contract Reservation
- **Date**: P00 Wave
- **Decision**: Define versioned deterministic doubles match contracts (`padel-match-contract-1.0.0`) including `MatchMode` (`auto | tactical | training`) and `MatchDecisionInput` for future `P05.TACTICAL-MOMENTS`, while shipping `CourtScene` in P00 explicitly labeled as a read-only visual preview granting `$0 / 0 XP / 0 Rating / false career records`.
- **Rationale**: Avoids fabricating a rushed or poker-derived match simulator before the dedicated P01 Match Fun Lab.

## ADR-005: Athlete Home Visual Continuity With Procedural Padel Craft
- **Date**: P00 Wave
- **Decision**: Retain the 27 verified neutral original pixel-art PNGs for apartment architecture, neutral furniture, hero poses, and portraits; delete poker-tainted PNGs (`vignette_live_club.png`, `decor_t3.png`); and render original procedural 16-bit pixel-art Padel Racket Wall Rack (reflecting the equipped racket shape/palette), Sports Bag, athletic off-home vignettes, and the 2x2 Municipal Padel Court directly in Phaser/SVG.
- **Rationale**: Delivers genuine padel visual identity immediately in P00 with zero external URLs, zero runtime generative APIs, and zero copyright risks.
