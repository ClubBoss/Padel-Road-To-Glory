# Premium Visual World — Original Project-Authored Assets (22 Dec)

All 78 lossless WebP pixel-art assets in `public/assets/visual-world/` were deterministically authored locally via three self-contained Python/Pillow 12.2.0 recipes in `scripts/art/`:
- `scripts/art/visual_world_catalog.py` — 56 catalog equipment illustrations (`catalog/{tier}-{slot}-{grade}.webp`, 128×128 lossless WebP): all 14 rackets, 14 jerseys, 14 overgrips, and 14 wristbands across Tiers 1–4 and existing archive grades (`common`, `rare`, `epic`, `legendary`). Indexed strictly by existing `ARCHIVE_MODELS` IDs; does not invent new models, stats, drop rates, or court-appearance claims.
- `scripts/art/visual_world_rewards.py` — 8 closed/open rarity equipment cases (`rewards/chest-{common,rare,epic,legendary}-{closed,open}.webp`, 128×128 lossless WebP) and 4 bespoke club championship trophies (`rewards/trophy-club-{0..3}.webp`, 128×128 lossless WebP) corresponding strictly to the four existing career clubs.
- `scripts/art/visual_world_scenes.py` — 4 club training & locker-stage pixel-art backdrops (`stages/stage-club-{0..3}.webp`, 480×240 lossless WebP) and 6 Arena Cup specialist rival portraits (`portraits/{yara,noa,jules,ren,aya,emil}.webp`, 192×192 lossless WebP) corresponding strictly to existing `DELTA_ARENA_RIVALS` pairs (`Yara & Noa`, `Jules & Ren`, `Aya & Emil`).

## Provenance & Rights Statement
- **External cost**: `$0` (zero paid services, zero API calls, zero licensed stock packs).
- **Zero copied IP & zero AI output**: Pure deterministic geometric/pixel drawing recipes authored in-repo with Python/Pillow 12.2.0. No source reference image, third-party brand, font, stock material, or AI image generator was used; no rights claim from AI output is made.
- **Preservation**: All historical assets (`grand-art`, `floors-art`, `max-art`, `duet-visual-excellence`, `wave-x`, `wave-x3`, `wave-x8`, `unified-career`) remain byte-identical and untouched.
- **Governance**: Standalone authored source notes for the isolated Unified Closed Alpha challenger; human art acceptance and external distribution/launch gates remain open.

## Club project overlays (`projects/project-1..7.webp`)

Seven transparent 480x240 lossless overlays on the stage pixel grid, one per funded club project. Drawn from scratch by
`scripts/art/club_projects.py` (deterministic Pillow recipe; no external images, stock, fonts or AI generators).
Composed at runtime over `stages/stage-club-*.webp`; the stages themselves are unchanged.
