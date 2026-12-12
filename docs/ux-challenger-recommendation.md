# Parallel Integrated UX/UI Masterclass: Design Challenger & Recommendation

Authority: Atlas §47.205, T06.03.
Immutable reference: PR97 (`c7cd9f4857c627df2a62033032a893542bac1ad1`).
Isolated prototype branch: `experiment/ux-design-challenger` (zero interference with Codex Wave IX, zero real-save or economy changes).

Playable isolated prototype routes (sample career data, clearly badged):
- **Challenger A (World-First Living Athlete)**: `/?uxChallenger=world-first` (`&lang=ru` supported)
- **Challenger B (Compact Sport-First Career)**: `/?uxChallenger=sport-first` (`&lang=ru` supported)

---

## Phase A — Diagnosis of Current Alpha UI

Inspecting the current root career screen (`/?lang=en` at 393×852):
1. **Unlabeled mystery room hotspots**: Three dark circular icon buttons (dot, book, waveform) float over the isometric room diorama without labels, overlapping Alex and the rug.
2. **Clipped primary CTA**: `"Play vs Mia & Leo"` is partially covered by the bottom navigation bar at 393×852.
3. **Art style clash**: High-craft pixel-art room and indoor court sit beside a blocky low-detail square rival avatar (`Mia & Leo`).
4. **Fragmented navigation**: 4 bottom tabs (`Home`, `Play`, `Athlete`, `Career`) + top-right Shop icon + 3 room hotspots create 8 competing entry points for 3 core loops (Match, Train/Gear, Tour).
5. **Hidden progression on Home**: The 6 gear slots appear as empty grey dashed icons with no live kit feedback, and Power/Agility/Control values are not surfaced on the primary screen.

---

## Phase B & C — Comparison of Challengers vs Current UI

| Dimension | Current Alpha UI | Challenger A: World-First | Challenger B: Sport-First |
| --- | --- | --- | --- |
| **Navigation friction** | High (8 entry points across 4 tabs, top shop icon, 3 unlabeled hotspots) | Low (3 clean tabs: Club / Locker / Tour; 2 taps to match via Prep sheet) | Lowest (3 top tabs: Matchday / Athlete / Ladder; **1 tap** to match with inline tactic) |
| **Readability (393px & 320px)** | Primary CTA clips at 393px; dense chrome | Crisp at 393px; tall diorama pushes primary CTA partially below fold on 320×568 | Crisp at both **393×852 and 320×568** (full Matchday card + CTA fits above fold even in RU) |
| **Progression visibility** | P/A/C hidden on Home; dashed empty gear icons | Live Alex sprite in room + P/A/C bar + live kit swap in Locker | Always-visible Athlete Identity Strip (`HeroKitCanvas` + P/A/C + W-L + Cash/XP/PP) on every tab |
| **Player motivation / emotion** | Strong room art undermined by cluttered overlays | Strongest sense of place & personal club story (living apartment + Alex) | Strongest sporting immediacy & matchday anticipation (court banner + versus card + quick session) |
| **Implementation effort** | Baseline | Medium (diorama framing + prep sheet + 3 tabs) | Low–Medium (flat card hierarchy + inline tactic + compact identity strip) |
| **Reuse potential** | Reuses `RoomScene`, `DeltaView` | Reuses `room-shared.jpg`, `HeroKitCanvas` (`PadelSpritePack`), hybrid sprites | Reuses `municipal-court.webp`, `HeroKitCanvas` (`PadelSpritePack`), hybrid sprites |

*(No retention or EV numbers are invented; evaluation is strictly qualitative + layout/friction inspection.)*

---

## Phase D — Recommendation & Wave IX Integration Plan

### Recommended Direction: **Hybrid ("Sport-First Core + Living World Anchor")**
1. **Adopt Challenger B's information architecture as the primary career shell**:
   - 3-section navigation (`Matchday`, `Athlete`, `Ladder`) eliminating redundant tabs, mystery hotspots, and separate shop chrome.
   - Always-visible compact **Athlete Identity Strip** (`HeroKitCanvas` live equipped sprite + W–L record + P/A/C tri-bar + Cash/XP/PP).
   - **Zero-friction Matchday Hero Card** with inline 1-tap Tactic selector and direct `"Play Set"` CTA, guaranteeing 100% above-the-fold usability at both 393px and 320px in EN and RU.
2. **Retain Challenger A's emotional world-building where it shines**:
   - Embed the uncluttered Borrowed Room / Club diorama (`room-shared.jpg` + live Alex sprite, zero mystery circles) as the visual backdrop inside the **Athlete / Club** tab and home progression milestones.
   - Use the calm bottom-sheet **Set Victory / Reward Celebration** (`Cash / XP / PP` tiles + `"Back to Club"`) after live match settlement.
3. **Keep equipment visual honesty**:
   - Render the 4 supported visual slots (`racket`, `jersey`, `overgrip`, `wristband`) live via `HeroKitCanvas` (`loadPadelSpritePack`) and explicitly label `shorts` & `shoes` as `"Stats only"` / `"Только статы"`.

### Component-Level Integration Plan for Wave IX
Once Codex's Wave IX Unified Career Foundation establishes the single atomic `CandidateCareer` / `IdbAuthority` shell:
1. **`HeroKitCanvas`** (`src/experimental/uxChallenger/HeroKitCanvas.tsx`): drop-in pure presentation component accepting `EquipmentLoadout` from `mapNativeArchiveToEquipmentLoadout(archive.equipped | draft.archiveLoadout)`.
2. **`AthleteIdentityStrip`** (extracted from `SportFirstChallenger`): read-only header bound to `DeltaState` (`athlete.axes`, `wins`, `matchSeq`, `cashCents`, `xp`, `archive.ppHalf`).
3. **`MatchdayHeroCard`**: binds `draft` or next `prepare` action + `DELTA_PLANS` tactic selector + single `"Play this set live"` CTA routing into `LivePractice` (`visual=premium-v1`).
4. **`EquipmentLockerPanel`**: binds `archive.owned`, `archive.equipped`, `archivePurchaseAllowed`, and `write({ type: 'equip' | 'buy' })` with real `archiveModelName` labels and `buildEquipmentCoverageReport` honest badges.
5. **`MatchResultSheet`**: binds `save.result` receipt (`gamesPlayer–gamesOpponent`, `cashCents`, `xp`, `ppHalf`) cleanly after atomic settlement returns from `LivePractice`.

### Integration Constraints
- **Single writer only**: all mutations (`train`, `equip`, `buy`, `prepare`, `settle`) must flow strictly through Wave IX's unified `CandidateCareer` / `IdbAuthority` — never add a second save store.
- **Default-off rollout**: keep behind an explicit opt-in flag until owner review & real-device sign-off; never touch legacy production saves.
- **No economy or asset-pipeline scope creep**: preserve B+ economy, 3 P/A/C axes, and existing publishable assets until owner approves final Alex art.
