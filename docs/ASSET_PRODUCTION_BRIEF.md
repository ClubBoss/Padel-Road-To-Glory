# External asset-production brief: consistent Alex, equipment layers, housing, shop, reveal frames

Status: production handoff for an authorized external art route. No placeholder assets were generated and no game code was changed. Consolidates PR80 (`art-lab/MASTERCLASS_II.md`, `AUDIT_PR79_PR81.md`, `PR79_HANDOFF.md`, `v2/missing_frames_spec.json`, `tools/art-pipeline/`) and PR81 (`docs/premium-career-experience.md`). Baseline `d67ece5`; PR81 `be622bc`.
Rights: all deliverables are fictional, project-owned characters; use only project-owned references listed in section 1. Commercial clearance remains T10.07 OPEN; this brief is not a rights opinion.

## 0. Decision needed before production (blocking)
**Canonical Alex base kit.** Today: match sheets and spec identity lock = teal polo, cream side panel, navy shorts, navy wristbands on both wrists, white/teal shoes, brown wavy hair; fresh home plate = white polo; athlete tabs = tan/teal sprite by kit stage. Default recommendation: the teal-polo identity of the 12 owner-attested match sheets, because it is the largest approved set. Equipment then **overlays** that base (section 3). Owner confirms or overrides.

## 1. Approved references (read-only, project-owned)
- Match sheets `src/assets/integrated-match/*.jpg` (12 files, hashes in `docs/integrated-match-asset-provenance.md`; owner-attested AI Studio exports).
- `art-lab/v2/alex_rear_identity_and_pose_reference.png` (13 Alex rear frames on #FF00FF).
- Existing runtime frames `public/assets/hybrid-art/alex-{front,rear}-{ready,runA,runB,forehand,backhand,celebrate}.png` (approx 98-127 x 156 px, RGBA).
- Equipment art `public/assets/premium-equipment/*-{256,512}.png` (RGBA) and `public/assets/canonical-home/Padel_Canonical_Home_PR69_Master_1254.png`.
- Registered sockets: `art-lab/alex_rear_grip_sockets_audited.json` (runtime snap resolves grip; do not change registered values).

## 2. Global production rules
- Style: match pixel-art illustration line weight, palette and proportions of the references. No third-party or real-person likeness; no logos.
- Delivery: PNG RGBA, straight alpha, no halo (pipeline QA rejects magenta fringe). Sheets may be on solid #FF00FF, 4x2 grid, 1200x896, then extracted with `tools/art-pipeline/extract_sheet.py`, `register_hand.py`, `validate_pack.py` (PR80 branch `claude/project-thread-tkytlg`).
- Height normalisation: figure about 390 px in source cells; runtime packs 290 px tall (authored) and 156 px tall (hybrid career/court set). Same figure height within a row, feet on a common baseline.
- Anchors per frame (manifest `padel-art-pack/1`): foot anchor (x,y), racket-hand socket (x/width, y/height), sweet-spot offset along racket for contact frames. Racket is never drawn in the hand (composed at runtime).
- Provenance per file: source reference hashes, generation tool and version, date, prompt, owner attestation, SHA-256 of output, in the pack manifest.
- Size budget: <= 0.5 MB lossless PNG per athlete pack at runtime height (WebP lossless acceptable).
- Reduced motion: stills must read without animation.

## 3. Deliverables
### A. Consistent Alex identity set
Frames: ready, runA, runB, forehand, backhand, celebrate x front and rear (existing list), plus the 9 missing sporting poses (B) and 6 reactions (D). Single identity lock, one base kit, with **no equipment baked in**.
Acceptance: side-by-side contact sheet (home, athlete tab, shop, court) reads as one person; same hair, proportions and base kit; QA gate PASS; reviewer checklist signed.

### B. Missing sporting poses (rear view, per `missing_frames_spec.json`)
overhead_load, overhead_contact_extended, overhead_follow, overhead_land_recover, bh_prep, bh_contact, bh_follow, serve_drop, serve_contact_low, serve_follow. Priority 1: overhead_load, overhead_contact_extended, overhead_follow, bh_prep, bh_contact. Registration per frame as listed in the spec (hand socket, foot anchor, sweet-spot offset ~0.33 racket length on bh_contact). Serve is underhand, contact below the waist after a bounce (FIP).
Acceptance: `validate_pack.py` PASS; runtime anchors verified by overlay at 2x against PR79 skin-snap (radius 0.34 x cropW); racket head visibly meets the ball on contact frames.

### C. Equipment layers (six slots, B+ architecture)
Slots: racket, shoes, jersey, shorts, overgrip, wristband. Grades: common, rare, epic, legendary; tiers 1-4 (series Backyard, Northglass, Saltline, Crown). Deliver per frame in A: separate transparent layer PNGs on the **identical canvas and anchor** as the body frame, so layers composite by simple stacking in order shorts, jersey, shoes, wristband, overgrip, racket. Item icons: 512 and 256 px RGBA (existing format) for any model lacking one. Grades differ by trim, material and accent, not by silhouette changes that break anchors.
Acceptance: any loadout composites without gaps or z-fighting on all frames; layer alignment error <= 1 px at runtime height; icon and on-athlete colours agree.

### D. Reaction frames (three-quarter turn, near-court athletes face camera)
composed_win_fist, emotional_celebration_arms_wide, frustration_hands_on_hips_look_down, respectful_acknowledgement_nod_racket_tap, partner_encouragement_racket_tap_high, relaxed_recovery_shoulder_roll. Same canvas, base kit, layer system.

### E. Housing plates (isometric, tiers 1-3)
Master format: 1254 x 1254 px, RGB (also export 2508 optional), same camera angle, scale and silhouette bounds as the tier-0 plate. Home tiers are 0-3. **Deliver rooms empty of the athlete** (the current plate bakes Alex in); the athlete is a layered sprite. Keep hotspot zones unobstructed: kit ~(43%,62%), desk ~(72%,49%), train ~(35%,83%) of the canvas. Reserve a clear wall or shelf zone for up to 4 runtime trophy cups (existing `pc-cup` overlay) and a wall zone for a worn-gear display. Tier progression must be modest and earned (no chores, no housing management). Also export a tier-0 empty variant.
Acceptance: crop test at 393 px width keeps hotspots tappable (>=44 px) and readable; palette consistent with tier 0; no baked UI text.

### F. Shop presentation
Replace `public/assets/w13/pro-shop.png` (576 x 448) with a higher-fidelity scene at 1152 x 896 (2x), same composition slot, athlete omitted or as a layered sprite. Includes display of racket rack and a counter zone for the reveal card.

### G. Equipment reveal / equip frames
Static or 3-6 frame strips, 512 x 512 RGBA per frame: item presentation plate per grade (common, rare, epic, legendary) with lighting that is **static art** (runtime adds motion; reduced motion shows the final frame), and an "equip moment" strip showing the item appearing on Alex (uses layers from C). Palette hints from runtime: common #9aa4ad, rare #5ec8e8, epic #b49bff, legendary #ffcf63. Duplicates use the muted treatment (no celebration art).
Acceptance: final frame readable at 92 px display size; each grade distinguishable by luminance as well as hue (colour-blind safe).

## 4. Integration contract (for later, not part of this brief)
Gameplay (PR79) consumes frames and sockets; presentation never changes physics, scoring or settlement. Career (PR81, `?premium=1`) swaps image sources only; economy, odds and saves untouched. Packs load via manifest + PNG; foot anchor at ground point.

## 5. Acceptance and handover checklist
1. Owner decision in section 0 recorded. 2. Packs pass `validate_pack.py`. 3. Provenance manifest complete. 4. Overlay test of anchors at 2x. 5. Contact sheet across all surfaces. 6. Owner attestation per batch (T10.07 stays OPEN).
