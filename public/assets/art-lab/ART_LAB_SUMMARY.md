# Padel: Road to Glory — Athlete Art Lab Summary

## Scope & Integrity
- Art Direction exploration only. Production engine, saves, economy, and Masterplan Atlas were not modified.
- All character artwork is original, static, pre-generated, and normalized to identical height and baseline (512x640, feet at y=616).
- Final style approval remains exclusively with the owner.

## Candidates Evaluated
1. **Control (Existing V8.C Sprite)**: 48x52 blocky sprite from `w08/athletes.png`. Strong resolution mismatch against detailed Home, Gym, and Court backdrops.
2. **Direction A — Refined 64-Bit Pixel Art (Finalist)**: Crisp high-craft pixel art with natural proportions, expressive face, and strong silhouettes. Bridges retro heritage with cozy modern room detail.
3. **Direction B — Stylized 2D Illustrated (Finalist · Primary Recommendation)**: Hand-drawn ink linework with warm golden-hour cel shading. Best native harmony with existing illustrated rooms, sharpest readability at 393x852 mobile doubles scale, and lowest ongoing asset/animation cost.
4. **Direction C — Stylized 2.5D Sculpted (Initial Screening Only)**: Warm painted 2.5D figure; stopped after initial screening due to style detachment against 2D rooms, softer 4-player court readability at 64px, and 3–4x production overhead.

## Modular Appearance Architecture (Linear N + M + K Asset Scaling)
- **Z-01**: Ground Contact Shadow (shared procedural ellipse)
- **Z-02**: Base Athlete Rig (1 neutral body + swappable Neutral/Victory/Defeat face plates)
- **Z-03**: Apparel / Kit Slot (independent jersey & shorts/skort overlay)
- **Z-04**: Footwear Slot (ankle-anchored shoe overlay)
- **Z-05**: Hand-Socketed Padel Racket (1 upright perforated padel racket attached to hand pivot)
- **Z-06**: Headband & Wristband Accessories (forehead & wrist overlays)

## Recommended Smallest Implementation Experiment
- Author 1 clean separated-layer Base Rig for Alex + 1 Partner (Sofia) in the owner-selected finalist style.
- Include 4 core poses (Idle/Ready, Swing, Victory, Defeat) + 2 rackets + 2 kit overlays.
- Mount behind a feature flag inside Home and Court to verify real-device FPS and match legibility before migrating the full cast.

## Explicit Limitations
- Direction C was intentionally not refined into Victory/Defeat, Partner, or Pro-Kit variants.
- Modular layer PNGs in this bundle were cleanly extracted from paired generated full-body sprites to demonstrate socket alignment; production assets should be authored on clean separated layers.
- Workshop comparisons pair the authorized W08 Gym Studio stand-in with the original W13 Pro-Shop backdrop.
- Far-side 4-player court rivals use mirrored/palette-tinted silhouettes to test scale and separation rather than bespoke rival portraits.
