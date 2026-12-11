# Padel: Road to Glory

> **Current development context (2026-12-12):** see [CURRENT_STATE](docs/CURRENT_STATE.md) and [AGENTS.md](AGENTS.md). The milestone section below is historical P00 foundation material, not the current roadmap. Live Atlas is authoritative.

A local-first, mobile-portrait, cozy pixel-art incremental padel career RPG built with **React 19 + strict TypeScript + Vite 8 + Phaser 4 + Zustand 5 + Vitest 5**.

> Start as nobody. Train your way. Become a champion.
> Fictional sports career progression only — no real-money wagering, no permanent stat decay, and no forced prestige resets.

## Current Milestone: P00 — Remix Transformation & Sports Foundation

- **Checkpoint A (Isolation & Domain Transformation)**: Independent product identity (`padel-road-to-glory`), completely isolated localStorage/IndexedDB/BroadcastChannel/diagnostics keys (`padel_road_to_glory_*`), strict `productId` save verification, and complete removal of all executable poker systems, poker UI, poker assets, and donor evidence.
- **Checkpoint B (Sports RPG Foundation)**:
  - Permanent primary axes (**Power**, **Agility**, **Control**) + 6 permanent padel skills separated from temporary **Readiness** (**Energy**, **Fuel**, **Morale**, **Fatigue**).
  - Fictional starter catalog: Work shifts, Technical / Strength / Footwork training, Rest, and Food with guaranteed `$0` safe recovery routes.
  - 4 Rackets (**Club Loaner Fiberglass**, **Brisa Feather Control**, **Solana Teardrop Hybrid**, **Martillo Diamond Carbon**) with genuine trade-offs and exact before/after diffs (no universal Power Score).
  - 3 Fictional Candidate Doubles Partners (**Mateo Vega**, **Sofia Navarro**, **Lucas Lind**) + **Coach Elena Morales** with Left (Revés) / Right (Drive) court side synergy.
  - Versioned 2x2 doubles match contracts (`src/core/match/contracts.ts`, `padel-match-contract-1.0.0`) reserving `P05.TACTICAL-MOMENTS` (`auto | tactical | training`) and shipping an explicitly labeled, non-rewarding `$0 / 0 XP` P00 Court Preview.
- **Checkpoint C (World-First Mobile UX)**:
  - Cozy pixel-art **Athlete Home** (`RoomScene`) with a live wall racket rack reflecting your equipped racket, padel sports bag, interactive furniture hotspots, parcel delivery box, and view-only `Follow` / `My Room` camera toggle.
  - Cozy pixel-art **Municipal Court 2 Preview** (`CourtScene`) synced live to your chosen court side and doubles partner.
  - Progressive feature discovery, contextual next action, persistent cross-tab `ActiveActivityBar`, `Up Next` queue (max 2) with truthful revalidation, and `>= 3` useful management actions while busy.

## Commands (Bun — Canonical Lockfile `bun.lock`)

```bash
bun install --frozen-lockfile   # Reproducible install
bun run dev                     # Local Vite dev server on port 3000
bun run typecheck               # Strict TypeScript check
bun run lint                    # Static analysis + domain isolation check
bun run test                    # Vitest unit & integration test suite
bun run balance:sim             # Deterministic multi-path progression & anti-softlock simulation
bun run build                   # Production build into dist/ (excludes public/assets/aistudio)
bun run smoke:browser           # Headless Chromium multi-viewport verification & evidence capture
```

## Documentation
- `docs/MASTERPLAN.md` — Product vision, wave roadmap (P00–P06), and architecture principles.
- `docs/BACKLOG.md` — Padel backlog including `P01.MATCH-FUN-LAB` and reserved `P05.TACTICAL-MOMENTS`.
- `docs/REMIX_AUDIT.md` — Donor provenance (`af37ffc9ea630eba06748f23bbeabbb447ef99d6`) and path-level KEEP/ADAPT/EXCLUDE audit.
- `docs/DECISION_LOG.md` — Key P00 architectural decisions (ADRs).
- `docs/BUILD_REPORT.md` — Exact validation outputs, 2-round visual audit findings, and limitations.
