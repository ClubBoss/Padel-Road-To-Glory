# Sporting Spectacle & Animation Pilot - motion attempt

Disposition: PARTIAL / ITERATE. Technical motion checkpoint only. Premium Motion Acceptance NOT MET. A/B/C/D NOT RUN. No art lock or production merge.

Control: PR62 e47b7320ed54f182d7bbdb084e54309001afed7d. Candidate route /delta/?sportfirst=bplus-sport-motion-rig, isolated save namespace padel_road_to_glory_experiment_bplus_motion_rig_v1.

## Actual source and export
- source/smash-rig.json: 15 textured cutout parts, 19 named joint targets, 8 authored key states. Reuses original PR62 overhead raster artwork. Editable polygons, pivots, joint coordinates and timing; not a new fully articulated 3D mesh or clean multilayer artistic master.
- scripts/export-motion-rig.py: Pillow-based reproducible 25-frame x 10-row export; 3200x1280 PNG. Original contact cell #6 copied exactly for all 10 layers. No paid asset or new rights claim.
- source/export.json, contact-sheet.png, contact-and-layer-proof.json: hashes, source preview, registration and layer coverage. The file hash identifies the decoded PR62 RGBA source and exported PNG as documented in exporter.
- The two fixture records in source/fixtures.json are copied from the existing six-match archive, not regenerated. Prior corrected count: 129 long rallies.

## Runtime
Near: fresh net_pressure point 10, stroke 3 (zero-based), Mateo, returned smash followed by glass_return; opponents win point. Exact full event hash 4e4402aa66f2011b411e7d66b85744586467da9fa22bcfd418afea6051fcd02c.
Far: fresh balanced point 3, stroke 5, opponent, returned smash followed by lob; opponents win point. Exact full event hash 476fef4efb3cb8f2f03f518e321f8b758294109edfa2f77db292530470f44919.
The pilot uses the shared normalized presentation phase for stroke advancement, ball sampling, actor root interpolation and rig frames; pause captures the last displayed phase. The registered overhead contact frame is aligned to flight start .22. Unsupported actions still use baseline poses with phase-based visibility; supporting actors are not fully articulated. Reduced motion bypasses animated rig. Live pilot audio timers disabled to avoid confounding/split-clock audio; audio not a comparison result.
Preserved: shot sequence, recorded coordinates/timing function, winners, draft equality, existing save key, court plate and projection. Four actor DOM entries checked per sample; physical occlusion and biological foot lock not fully verified.
Optional visual effects disabled for this motion-only proof: kinetic trail, contact burst, animated glass ring, bounce ripple, celebration pulse. Essential path guide, ball/core/shadow, glass location indicator, actor/receiver/score cues retained. Not a finished A variant or A/B/C/D comparison.

## Reproduction
Use bun install --frozen-lockfile, bun run build, Playwright and ffmpeg.
PADEL_BROWSER_ROOT points to a package.json containing Playwright; PADEL_CHROMIUM optional executable.
- node_modules/.bin/tsx scripts/smoke-bplus-motion-rig.mjs
- MOTION_FAR=1 MOTION_CASE=393-1x MOTION_OUT=docs/evidence/bplus-motion-rig/runtime/far node_modules/.bin/tsx scripts/smoke-bplus-motion-rig.mjs
- node_modules/.bin/tsx scripts/prove-motion-rig-gear.tsx
- python3 scripts/check-motion-rig.py (Pillow)
- python3 scripts/export-motion-rig.py (Pillow)
Runtime MP4 and real screenshot contact sheets in runtime/ and runtime/far/. JSON includes trace, actual sampled frames, coordinates, transforms and phase. 393px 1x, 4x, pause; 320px reduced; far 393px 1x. Headless Chrome on Mac; not physical mobile device. All sampled shots and hitters checked against trace, max ball position error 0.0158 logical px across runs. Pause exact after 600ms, including frame and ball coordinates. No horizontal overflow or page errors.
Gear preview separately renders the real production RasterAthlete/ArtKit with catalog IDs 1:jersey:common + 2:racket:rare vs 2:jersey:rare + 3:racket:epic. 12/12 paired frame/scale screenshots show changed pixels (157-356). It is a visual renderer preview, not an earned/equipped gameplay save or a new equipment shape. All 25 frames have nonempty gear masks; contact matches PR62 all ten layers. No stat/economy change.
Contact mask nearest screen-pixel distance: near 0.267 (1x/4x), far 1.460 (1x). Root translation drift 0px in sampled planted phase .22-.46 (13/4/10 samples). These are registration proxies, not proof of exact physical contact or planted foot.

## Quality boundary
The raster-part method preserves the established texture better than a generic procedural mannequin, and proves real limb/racket motion, editable keys, gear alignment and a common clock. It does not solve natural body twist, head orientation, depth/layer order, clean joint seams or physically correct stride cycles. The source contact pose has a fixed facing; large rotations expose cutout limitations. Existing support cast, Mia appearance, glass occlusion and non-smash movement remain unresolved. The source polygons are an exploratory segmentation, not a production skin/rig. At phone scale the motion is visible but a credible premium sequence for all four athletes has not been established. No claim of retention, LTV, or preference.
Stop spectacle expansion at this gate. Reuse this integration, clock, fixture/evidence and renderer contract in the next authored motion quality attempt. Need artist-quality separate parts or a custom original 3D athlete mesh with rig, sport-specific poses and clean sprite export; compare only after that source meets the gate. Human/physical/rights remain open.
