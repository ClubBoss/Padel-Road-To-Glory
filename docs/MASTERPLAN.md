# PADEL: ROAD TO GLORY — Masterplan (v1.0)

> **Historical record (P00 / early project):** see [CURRENT_STATE](CURRENT_STATE.md) for the current baseline, Atlas authority and active streams. This document is retained for history, not current decisions or task scheduling.

## 1. Product Vision
**Padel: Road to Glory** is an independent, mobile-first, cozy pixel-art incremental sports career RPG (**Punch Club × The Sims × New Star Soccer**) set in a fictional padel world.

- **Core Fantasy**: *Start as nobody. Train your way. Become a champion.*
- **Single-Athlete Focus**: The player manages the daily life, training, recovery, equipment, relationships, and doubles career of one athlete — not a sports club management simulator.
- **Player-Respecting Design**: No forced prestige reset, no permanent stat decay, no real-money wagering/deposits/withdrawals, no pay-to-win advantages, no mandatory repetitive clicking. Accessible even to players unfamiliar with padel.

## 2. Roadmap & Waves
| Wave | Scope | Status |
| :--- | :--- | :--- |
| **P00 — Remix Transformation & Sports Foundation** | Independent identity & isolated storage, full poker removal, Power/Agility/Control + Readiness + Starter Activities + 4 Trade-Off Rackets + 3 Candidate Partners + Typed Match Contracts (`P05.TACTICAL-MOMENTS` reserved) + Cozy Pixel-Art Athlete Home + P00 Court Architecture Preview. | **IN PROGRESS / COMPLETED IN THIS WAVE** |
| **P01 — Match Fun Lab & Authoritative Doubles Engine** | Dedicated deterministic 2x2 padel match simulation (points, games, sets, tie-breaks, partner coordination, racket & perk trade-offs), multi-seed balance benchmarks, and lively readable match replay. | Planned |
| **P02 — Local Club Circuit & Doubles Relationships** | Municipal leagues, amateur open draws, partner chemistry arcs, coaching sessions, and opponent scouting. | Planned |
| **P03 — Equipment Craft, Physical Conditioning & Progression Depth** | Expanded racket/shoe/grip specialization, home recovery milestones, Chapter 2 district courts, and deeper skill-perk synergies. | Planned |
| **P04 — Regional & National Tour** | Multi-round tournaments, travel logistics, sponsorships (fictional in-game), and rivals. | Planned |
| **P05 — Optional Tactical Moments (`P05.TACTICAL-MOMENTS`) & Pro Circuit** | Optional 2–4 high-leverage tactical decisions per match (`Auto Match`, `Tactical Match`, `Training Match`) layered cleanly over deterministic match contracts without mutating past outcomes. | Reserved |
| **P06 — World Championship & Mobile Packaging Polish** | World Finals arc, physical iOS/Android WKWebView/Capacitor profiling, accessibility polish, and localization expansion. | Planned |

## 3. Architectural Principles
1. **Pure Deterministic Core (`src/core/`)**: Zero React, Phaser, DOM, or `Math.random` imports; injectable `Clock` and seeded `Mulberry32Rng`.
2. **Strict Domain Isolation**: Storage (`padel_road_to_glory_*`), IndexedDB (`padel_road_to_glory_db`), BroadcastChannel (`padel_road_to_glory_tabs_v1`), diagnostics (`padel_road_to_glory_diag_v1`), and save schema (`productId: 'padel-road-to-glory'`) never touch donor saves.
3. **Genuine Trade-Offs**: Rackets balance Power, Control, Maneuverability, Comfort, and Match Arm Load — zero universal Power Score or guaranteed win items.
4. **World-First Mobile UX**: Cozy pixel-art apartment & padel court as primary viewport, progressive discovery, stable zero-shift navigation, useful management while busy, and verified portrait ergonomics from `320×568` to `430×932` plus `125%` text scaling.
