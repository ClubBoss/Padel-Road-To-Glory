# T06.03 — ART QUALITY PILOT: athlete & court

Control: PR61 91c0b4e277739952727ac6a33dfa6e3d49d75a6d, three applicable hosted checks PASS. Read Atlas 47.142 and lean delivery 47.136. Candidate route /delta?sportfirst=bplus-sport-art-quality; distinct padel_road_to_glory_experiment_bplus_art_quality_v1 save key. No Atlas writes, tasks, merge or production GO.

## Decision and comparisons
Material visual improvement observed in actual EN393 and RU320/150% screens: more natural athlete proportions and sporting silhouettes, recognizable pose family, richer court architecture/lighting, strong blue surface contrast. PR61 control is not modified. W07 contact sheet recovered from Downloads, its original court raster and V6 World Atlas retrieved from repo. Earlier owner collage files image(7).webp, image(9).webp and named athlete screenshot not recovered. W07 contact sheet is evidence, not shipped art. No repeat reference sweep.

Original source: source/alex-source.png. Processed raster preview: source/preview.png. Metadata: source/athlete-atlas.json; source/contact-registration.json evaluates nearest racket-mask pixel vs existing shot-start coordinate under near/far scales. Maximum 3.06 logical px after distal-arm correction (prior initial pilot 6.75); geometric proxy, not exact physical racket contact or measured human preference. Support actors share base pose rig, not fully independent character sprites. Some generated hands, cap shapes and uniform masks still merit specialist review. Unsupported activities/identities and other venues retain PR61. This is one bounded first-court visual proof, not final production art approval.

## Reproduce
From repository root, regenerate the two raster files with existing Python environment (Pillow, numpy, scipy):
```
python3 scripts/build-art-quality-athlete.py docs/evidence/bplus-art-quality/source/alex-source.png /tmp/padel-quality-assets
cp /tmp/padel-quality-assets/athlete-atlas.png public/assets/art-quality/athlete-atlas.png
python3 scripts/build-art-quality-court.py public/assets/w07/court.webp public/assets/art-quality/municipal-court.webp
```
Build exact candidate. Run existing scripts with BPLUS_ART_QUALITY=1: smoke-bplus-art-slice.mjs, smoke-bplus-refinement.mjs, smoke-bplus-art-motion.mjs. Set CONTROL_URL to the separately built PR61 for independent comparison (local comparison used 4789 control and 4790 candidate). Without CONTROL_URL hosted checks use the preserved PR61 route in the candidate bundle. Optional PADEL_ART_VIDEO=1 captures real Chromium screencast frames of the matched Net Pressure rally with native timestamps. Encode concat.txt with ffmpeg H.264, no simulated motion. Actual recorded action screenshot waits for contact phase, not merely the shot name. Full browser artifacts are produced by existing workflow; compact selected PNGs, MP4s and JSON committed.

## Gate interpretation
Engineering local: typecheck, lint, 336/336 tests, balance invariants and build PASS. Browser results/motion and regression JSON are raw evidence. No new simulation framework or research. Short desktop frame timing is not low-end device certification. Artistic observations are not human delight, style recognition or retention evidence. Human/physical/final art acceptance OPEN; production/commercial HOLD. Recommend TEST of this candidate; no further broad asset production without GO.

See PRODUCTION-BRIEF.md for asset contract, provenance, specialist capabilities and bounded effort assumptions.
