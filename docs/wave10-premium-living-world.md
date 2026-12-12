# Wave X — Premium Living World & Integrated UX

**Authority:** Atlas §§47.153, 47.208–210, T06.03  
**Immutable Baseline:** PR98 (`experiment/wave-ix-unified-career` @ `d65a2771348f83c48772274bf75cfc45b9d069b7`)  
**Opt-in Route:** `/career/live?ux=wave-x` (Russian: `/career/live?ux=wave-x&lang=ru`)  
**Comparator Route (unchanged PR98):** `/career/live`  

## What Changed

Wave X delivers an opt-in premium visual experience directly on top of PR98's single `CandidateCareer / IdbAuthority` unified career (`padel_wave9_unified_career_v1`), without introducing a second save authority, economy changes, or mandatory recovery/energy loops.

### Phase A — Premium Living Room (`src/experimental/waveX/WaveXLivingRoom.tsx`)
- Preserves the spatial isometric living-room Home across all 4 existing earned housing tiers (`room-0.webp` through `room-3.webp`).
- Recalibrates Alex's sprite scale, floor-anchor baseline, and elliptical floor shadow per housing tier so human-to-furniture proportions and perspective stay grounded at both 393px and 320px.
- Uses `alex-home.webp` (front-3/4 silhouette) independently layered over the room plate, with direct contextual **Wardrobe** and **Train** furniture anchors plus optional earned housing upgrade controls.

### Phase B — Integrated Premium Game UI
- **Illustrated Equipment & Training (`WaveXEquipmentView.tsx`):** Opening the Wardrobe or `Athlete` tab displays a Direction B (*Modern Premium Sports Club*) paper-doll layout: large front-3/4 Alex flanked 3-left / 3-right by all 6 illustrated equipment slots (`public/assets/premium-equipment/*-256.png`), real owned/equipped items, rarity tiers, genuine stat bonuses (`effectiveAxes`), and honest visual coverage disclosure (4 visible on court vs 2 stats-only), paired with real training drills and XP axis upgrades.
- **Broadcast Matchday (`WaveXMatchdayView.tsx`):** Adopts the broadcast court backdrop (`municipal-court.webp`), cohesive pixel-art pair sprites around a gold `VS` emblem, inline 3-segment real tactic selector (`DELTA_PLANS`), `Prepare`, `Play Live Set` / `Resume Live Set`, and canonical fallback.
- **Unified Shell & Rewards (`WaveXCareerView.tsx`, `waveX.css`):** 3-tab obsidian-glass bottom navigation (`Home / Athlete / Matchday`), top wallet bar + EN/RU switch, fast-access Matchday card on Home, broadcast post-match Reward modal, 44px touch targets, and `prefers-reduced-motion` support.

### Phase C — Single-Authority Preservation (`UnifiedCareer.tsx`)
- `?ux=wave-x` is rendered inside `UnifiedCareer.tsx` using the exact same `CandidateCareer`, `IdbAuthority`, `prepareDeltaMatch`, `settle`, `equipArchiveModel`, `buyArchiveCase`, `startDeltaTraining`, and `improveDeltaAxis` flows as PR98.
- Without `?ux=wave-x`, `/career/live` renders the unmodified PR98 `DeltaView`. Root `/` and legacy saves are untouched.

## Asset Provenance & Constraints
- Reuses only existing publishable repository assets (`public/assets/unified-career/*`, `public/assets/premium-equipment/*`, `public/assets/hybrid-art/*`).
- No private concept art or unpublished assets are bundled into the app.
- No Astra performance candidate changes, no economy/balance changes, no production activation.

## Rollback
- Remove `?ux=wave-x` to return immediately to PR98 (`/career/live`).
- Immutable rollback checkpoint: `d65a2771348f83c48772274bf75cfc45b9d069b7` (PR98).
