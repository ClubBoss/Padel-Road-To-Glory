# T06.03 - Blender motion challenger

Disposition: PARTIAL; decision boundary reached. Premium Motion Acceptance NOT MET. A/B/C/D NOT RUN. No art lock or merge.
Immutable control: PR62 e47b7320ed54f182d7bbdb084e54309001afed7d.
Technical parent: PR63 6a569a8cc0203ca61145772da4f7f682a0f27dd5 (FFmpeg workflow dependency correction; 3 hosted PASS / 5 SKIP).

## Editable original 3D attempt
source/athlete-smash.blend: original stylized athlete, 17-bone armature, 52 original skinned or bone-bound mesh surfaces, 8 authored key states, 25 baked frames. Sculpted ring-section head/torso/limb meshes, separate kit and perforated racket. Created with local Blender 5.3, no downloaded assets or paid service. This is procedural authored geometry, not a premium artist-sculpted master or motion-captured movement. No commercial rights closure implied.
scripts/build-blender-motion-pilot.py is the editable geometry/animation generator. It saves the native Blender project and renders 25 beauty + 25 ID frames. scripts/export-blender-motion-pilot.py creates the PR63 25x10 texture atlas using one fixed uniform registration transform. No per-frame scaling. Cap row intentionally empty; wristband can be occluded/subpixel. Existing cap-wearing characters are not represented faithfully by this master.
Source projection and export metadata in source/. Output atlas SHA256 f85eb406f4b6c19a696015c457c3a654ee7d49876f9b630a7683705c01a8f13f.

## Matched technical evidence
Route: /delta/?sportfirst=bplus-sport-blender-motion. Separate save key padel_road_to_glory_experiment_bplus_blender_motion_v1; same presentation clock, camera, court, timing, sporting trace and initial save fixtures as PR63. No sporting engine, physics, economy, equipment stats, talents or storage schema edits.
Near fixture event 10 stroke 3 net_pressure, Mateo, returned smash + glass return, opponents win point. Hash 4e4402aa66f2011b411e7d66b85744586467da9fa22bcfd418afea6051fcd02c.
Far fixture event 3 stroke 5 balanced, opponent smash + lob, opponents win point. Hash 476fef4efb3cb8f2f03f518e321f8b758294109edfa2f77db292530470f44919.
Five runtime recordings, actual Chrome mobile viewport on Mac: 393 1x/4x/pause, 320 reduced motion, far 393 1x. Total 1690 sampled trace/ball/actor checks; P95 17ms each; max 19/21/19/32/28ms respectively. Max ball error 0.01717 logical px. No overflow/page errors. Pause holds phase 0.3226/frame8/ball 133.47,145.3 for 600ms, resumes. Preserved exact draft and old control save. No physical phone claim.
Final projected racket face centre at raw atlas (94.84,38.00) vs registered target (94,38); nearest mask screen-pixel proxy near 0.137/0.267 at 1x/4x, far 2.353. Root drift 0 screen px in sampled planted phase. Authored projected toe target drift <=0.0001 px in source 192px coordinates during .14-.46; not independent actual shoe mesh or physical collision proof.
Gear preview uses actual catalog IDs and real production renderer: 12/12 comparisons show 80-202 changed pixels. Visual kit preview only; no acquisition or equipment-state changes.
The side-by-side runtime MP4 combines independently recorded clips of the same fixture from their capture starts; not frame-exact temporal registration. Left PR63, right Blender. source/matched-atlas-contact-sheet.png aligns exact exported frame indices. Both show identical sporting trace but different authored body assets. No VFX comparison.
Optional VFX and audio settings identical to PR63 motion-only proof. Non-smash actions and supporting cast remain legacy/PR62, causing identity and pose transitions; net/glass occlusion not independently established.

## Reproduction
Use free local Blender 5.x and Python with Pillow/NumPy.
Set PADEL_BLENDER_OUT to a new temporary directory. Run Blender -b --factory-startup --noaudio --python scripts/build-blender-motion-pilot.py, then python3 scripts/export-blender-motion-pilot.py with same env. Rendered pixel atlas is committed. Source blend can be opened and edited independently. Export reproducibility on same machine verified by generation; cross-platform bitwise parity not claimed.
Run bun install --frozen-lockfile and bun run build. Set PADEL_BROWSER_ROOT to Playwright package directory, PADEL_CHROMIUM if necessary, PADEL_FFMPEG if necessary.
MOTION_BLENDER=1 MOTION_OUT=docs/evidence/bplus-blender-motion/runtime node_modules/.bin/tsx scripts/smoke-bplus-motion-rig.mjs
MOTION_BLENDER=1 MOTION_FAR=1 MOTION_CASE=393-1x MOTION_OUT=docs/evidence/bplus-blender-motion/runtime/far node_modules/.bin/tsx scripts/smoke-bplus-motion-rig.mjs
MOTION_BLENDER=1 MOTION_GEAR_OUT=docs/evidence/bplus-blender-motion/gear node_modules/.bin/tsx scripts/prove-motion-rig-gear.tsx

## Decision
Technical: KEEP the shared clock, trace registration, mask export and independent presentation route. The original 3D rig demonstrates a reusable method with fixed limb lengths and authored motion, not a proven production art pipeline.
Artistic judgment: PR63 better preserves the textured sporting identity and silhouette. Blender original has more flexible body rotation and planted target control, but looks toy-like/less detailed, has weak expressive anatomy, inconsistent supporting cast identity, insufficient believable anticipation and recovery, and incomplete equipment/occlusion coverage. Reject this particular generated master for production. Do not select between A/B/C/D using weak motion. No retention/LTV claims.
Manager decision required: resolve source-art quality via artist-authored master or equivalent qualified production capability, or explicitly revise target/cost/scope. Retain PR62 control and green PR63 technical checkpoint; do not reopen baseline or repeat procedural model experiments. No Atlas writes, paid resources, production merge or art lock. Human/physical/rights remain OPEN.
