# Wave X / X.1 — Premium Living World, Art Fidelity & Full Career Parity

**Authority:** Atlas §§47.153, 47.207–211, T06.03  
**Accepted Functional Baseline (PR98):** `d65a2771348f83c48772274bf75cfc45b9d069b7`  
**Initial Wave X Challenger (PR99):** `f0333b3cef8bfbce8c7620e019e8d0e2d8d9a42a`  
**Opt-in Route:** `/career/live?ux=wave-x` (Russian: `/career/live?ux=wave-x&lang=ru`)  
**Comparator Route (unchanged PR98):** `/career/live`

## Wave X.1 Upgrades

### Phase A — Modular Premium Pixel-Art Production (`public/assets/wave-x/`)
- **Starter Living Room (`room-0-starter.webp`):** Original isometric 32-bit pixel-art starter bedroom with an unmistakable wooden double-door wardrobe (ajar with jersey & padel racket), cozy bed, desk, rolled exercise mat + dumbbells training corner, and woven center rug calibrated for natural athlete-to-furniture proportions (`0.31` plate height). Tiers 1–3 (`room-1..3.webp`) remain preserved.
- **Equipment Court Spotlight Backdrop (`equipment-backdrop.webp`) + Live Equipped Hero (`WaveXAthleteHero.tsx`):** Full-bleed indoor padel court spotlight backdrop behind front-3/4 Alex rendered via live pixel-palette remapping (`jersey`, `wristband`) + equipped `racket` sprite overlay, flanked 3-left / 3-right by all 6 illustrated `premium-equipment/*-256.png` slot tiles with honest `Visible on court` vs `Stats` badges.
- **Matchday Broadcast Arena (`matchday-backdrop.webp`) + Expressive Portraits:** Full-bleed indoor padel arena backdrop with dramatic split VS banners using original pixel-art waist-up portraits for Alex, Mateo, Sofia, Lucas (`portrait-{alex,mateo,sofia,lucas}.webp`) and 4 rival pair tiers (`portrait-rivals-{regulars,contenders,champion,arena}.webp`).
- **Differentiated Reward Experience (`WaveXCareerView.tsx`):** Distinct visual presentation for Victory, Title/Cup Milestone, and Defeat (with contextual `Train` and `Rematch` shortcuts) without altering any economic values.

### Phase B — Complete PR98 Career Parity
- **Home:** Living Room (`room-0..3`), Wardrobe & Train anchors, Housing Upgrade, compact P/A/C/Sets strip, Sponsor Bank quick collect, Fast-Access Matchday card.
- **Athlete Hub (3 sub-tabs):**
  - `Equipment`: 6-slot paper-doll, owned archive browser, `equipArchiveModel`, both `Sport Case` (`kind: 'sport'`) and `Focus Case` (`kind: 'focus'`).
  - `Train & Coach`: Permanent training effort bars, Free Home Drill & 5m Focus (`startHomeProgram`), Pause/Resume (`toggleHomeProgram`), Cancel (`cancelHomeProgram`), Home Equipment upgrade (`buyHomeTrainingEquipment`), Coach appointments (`startCoach`), and XP Axis Upgrades (`improveDeltaAxis`).
  - `Partner & Perks`: Court-side preference (`selectDeltaSide`), all 3 `PARTNERS_CATALOG` partners with real portraits/chemistry/axes, `inviteDeltaTrial`, `switchDeltaPartner`, and Signature Perks (`chooseDeltaPerk`, `deltaTechniqueRank`).
- **Matchday:** Selectable `frontier.ordinaryRivals`, Frontier Champion Title Set, expandable Arena Events (`glass`, `overhead`, `precision`) & Tours (`styles`, `mastery`, normal & elite) drawer, `DELTA_PLANS` tactic bar, Live Set + Canonical Fallback + Checkpoint Recovery.
- **Career Hub:** 4-club Trophy Ladder, Arena Medals, Sponsor Contract & Offline Bank (`collectDelta`), Match Film Study (`startDeltaStudy`, `pauseDeltaStudy`, `cancelDeltaStudy`), Career Journal (`DELTA_CHAPTERS`, `dismissDeltaChapter`), Audio Mute/Unmute (`soundFx.setMuted`), and PR98/Ordinary route links.

### Phase C — Single-Authority Preservation
- Runs 100% on PR98's single `CandidateCareer / IdbAuthority` (`padel_wave9_unified_career_v1`).
- No second save authority, no economy/physics changes, no Astra perf candidate integration, no production activation.

## Rollback
- Remove `?ux=wave-x` to return immediately to PR98 (`/career/live`).
- Rollback checkpoints: PR99 `f0333b3cef8bfbce8c7620e019e8d0e2d8d9a42a` or PR98 `d65a2771348f83c48772274bf75cfc45b9d069b7`.
