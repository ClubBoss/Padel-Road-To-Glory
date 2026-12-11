# PADEL: ROAD TO GLORY — Product Backlog

> **Historical record (P00 / early project):** see [CURRENT_STATE](CURRENT_STATE.md) for the current baseline, Atlas authority and active streams. This document is retained for history, not current decisions or task scheduling.

| ID | Wave | Item | Status | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `P00.ISOLATION` | P00 | Independent product identity, isolated storage/IDB/BroadcastChannel/diagnostics, complete removal of executable poker systems & donor evidence | **DONE** | Zero poker references verified by static lint + `dist/` check. |
| `P00.ATHLETE-CORE` | P00 | `AthleteState` with Power/Agility/Control permanent axes, 6 skills, Energy/Fuel/Morale/Fatigue readiness, contextual perks, integer-cent ledger, and $0 safe recovery | **DONE** | Deterministic engine + bounded 8h offline cap preserved. |
| `P00.CATALOG` | P00 | Fictional starter catalog: Work, Technical/Strength/Footwork Training, Rest, Food, 4 Trade-Off Rackets, Home Upgrades, 3 Candidate Partners + Coach Elena | **DONE** | Validated by `validateGameCatalog()`. |
| `P00.MATCH-CONTRACTS` | P00 | Versioned deterministic 2x2 doubles match contracts (`padel-match-contract-1.0.0`) + honest non-rewarding `$0 / 0 XP` P00 Court Preview | **DONE** | Full match engine explicitly deferred to P01. |
| `P00.UX-WORLD` | P00 | Cozy pixel-art Athlete Home (`RoomScene` with dynamic wall racket rack + sports bag) & P00 2x2 `CourtScene` preview; mobile-first portrait UX verified | **DONE** | Verified in headless Chromium across 320px–1440px + 125% text. |
| `P01.MATCH-FUN-LAB` | P01 | Deterministic 2x2 padel match simulator (rallies, glass rebounds, lobs, bandejas, smashes, partner chemistry, perk triggers) + 1,000-seed balance benchmark | **TODO** | Primary objective for next build wave. |
| `P01.MATCH-REPLAY` | P01 | Live readable doubles match replay inside `CourtScene` with concise rally commentary, score progression (0/15/30/40/AD, tie-break), and post-match breakdown | **TODO** | Replaces P00 placeholder preview once P01 engine is approved. |
| `P02.CLUB-LEAGUE` | P02 | Amateur doubles ladders, weekly club fixtures, partner chemistry progression, and opponent pair profiles | **TODO** | Depends on P01 authoritative match results. |
| `P03.GEAR-CRAFT` | P03 | Expanded rackets, padel shoes, overgrips, wrist support, and dedicated Tier 3 room art | **TODO** | Maintain trade-off discipline (no universal Power Score). |
| `P04.TOURNAMENTS` | P04 | Multi-round regional/national draws with safe entry-fee reserve checks | **TODO** | Uses integer ledger reserve guardrails. |
| `P05.TACTICAL-MOMENTS` | P05 | **Reserved**: Optional 2–4 high-leverage tactical moments per match (`Auto Match`, `Tactical Match`, `Training Match`) using deterministic `MatchDecisionInput` log (`defensive_lob`, `chiquita`, `controlled_volley`, `smash`, `glass_recovery`, `partner_positioning`) without altering past outcomes | **RESERVED** | Contract reserved in `src/core/match/contracts.ts`. Not implemented in P00. |
| `P06.MOBILE-QA` | P06 | Physical iOS Safari / Android Chrome / Capacitor WKWebView profiling + 5–8 player human playtest | **TODO** | Cannot be simulated in headless Linux container. |
