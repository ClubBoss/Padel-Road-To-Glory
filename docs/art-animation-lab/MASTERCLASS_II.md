# Art Masterclass II — authored sporting animation (PR80, isolated draft)

Continues checkpoint `179f964`. Baseline `d67ece5` (current-state doc on origin/main `9f6fbd7` read; no contradiction with this work). Gameplay (PR79), career (PR81) and economy untouched. Atlas note: art direction was checked against the uploaded v2.2 *snapshot* before the live-Atlas sync; nothing here depends on it beyond "Authenticity First, Spectacle Second".

## 1. Stage A — capabilities actually available (honest)
| Capability | Result |
|---|---|
| Image generation / consistent-character generation / image-to-video / sprite-sheet generation | **None available.** No image or video model, API key or GPU in the cloud session; claude.ai connectors installed: Gmail (not connected), Remote Desktop Commander. Registry offers (Picsart, Stewdio…) are third-party, not installed; activating them would send project art to external services, so not used. Local diffusion on 4 CPUs was rejected (no GPU, third-party weights/rights). |
| Local tooling used | Python 3 + Pillow + numpy (already present), Playwright Chromium, ffmpeg, esbuild, vitest. No new project dependency. |
| Reference-based editing, pose registration, pixel clean-up, visual QA | Built in `tools/art-pipeline/` (below). |
| Existing authored art | The owner-attested AI Studio sheets in `src/assets/integrated-match/` already contain **real authored key poses** (Alex rear: overhead reach, glass scoop, forehand/backhand, low serve…). These were the only genuine authored material, so Stage B uses them instead of inventing new procedural deformation. |
| Subagents / skills | Not used (no independent method existed to evaluate). Design/critique skills not needed. |

## 2. Stage B — representative authored smash (Alex, rear)
Sequence from authored frames: `compactRecover → glassScoopUp (airborne) → overheadReach (contact) → fhExtend → fhFollowWrap → recovery`, stepped timing with a held contact frame, racket composed at the registered grip socket, **ball launch derived from the racket-head position of the contact frame** (not the other way round). Same ordering as PR76's atlas `smash`; the lab adds clean extraction, audited sockets and contact derivation.

Evidence (`docs/art-animation-lab/v2/`): `compare_procedural_vs_authored.webm` (left C+ procedural, right authored), `baseline_vs_authored_sheet.jpg`, `mobile_scale_393_procedural_vs_authored.jpg`, `*_mobile_393x852.webm`.
Verdict: **clear advantage** over the C+ procedural baseline. The procedural smash is a forehand bitmap with a leap and no racket; the authored one shows a real overhead reach, airborne scoop, racket head meeting the ball, and a readable follow-through. Remains readable at 393 px width (figure ≈ 90 px tall).

Finding (grip registration, corrected): the audit detects the racket-arm wristband/fist and compares it with the atlas grip sockets. 6 of 13 registered sockets lie 6.4–12.9 % of sprite height off the fist, 3 are within tolerance, 4 are unverifiable (hand hidden). **Reading PR79's actual runtime (`14f591f`, read-only) shows its skin-snap already moves all 6 onto the fist (0.1–2.3 % residual), so no socket change is needed**; the earlier suggestion to adopt corrected anchors and the "racket detaches from the hand" claim were wrong for the runtime (the lab renders sockets without the snap). See `PR79_HANDOFF.md`.

Not achieved (needs new authored frames): a true overhead *load* frame (racket behind head), a proper smash follow-through (current follow poses are forehand poses, so the racket swings out horizontally), a landing frame; also **rear backhand and serve sequences** — only one rear backhand-ish frame (`bhImpactLeft`, hand at shoulder) exists, and the serve reuses `lowServe` (which is correct for padel: underhand, below waist). Specified, not faked: see §5.

## 3. Stage C — reusable pipeline (`tools/art-pipeline/`, Pillow+numpy only)
1. `extract_sheet.py <cells.json> <out> [runtime_height]` — magenta chroma key with edge despill, tight crop, foot anchor, atlas-registered grip socket, manifest (`padel-art-pack/1`) with source SHA-256 + provenance; optional runtime downscale.
2. `register_hand.py <out>` — audits/re-registers right-hand sockets (`handDetected`, `handStatus`, `handDeltaPctHeight`).
3. `validate_pack.py <out>` — QA gate: schema, provenance, magenta halo, height stability, foot anchor, cell-edge clipping, socket status, byte size. **Both Alex packs PASS** (13 frames; the first extraction FAILED on pink fringe, which the gate caught and the despill fixed).
4. `capture_frames.cjs` / `render_footage.sh` — deterministic Playwright frame capture + ffmpeg encode.
Output packs: `public/lab/art-animation/authored/alex-rear-{fs,bg}/` (13 PNG, 1.5 MB at full sheet resolution; runtime variant at 290 px height ≈ 0.5 MB/athlete lossless PNG, ≈ 0.35 MB lossless WebP). Racket sweet-spot: the lab derives a racket head at ≈0.78 of racket length along the socket angle (the hybrid-art racket); per-racket sweet-spot offsets already exist in `spriteAtlas.ts` and should replace this constant at integration. Per-character effort: write one `cells.json` (rects + sockets), run three scripts, review the audit overlay.
No new animation framework is introduced; the lab remains an isolated harness.

## 4. Stages D/E/F
**D (reactions):** only the existing `celebrate` bitmaps are authored; the reaction poses in `reactions.ts` stay procedural posture layered on them (retained as evidence, not claimed premium). Six authored reaction frames are specified in §5 (three-quarter turn so near-court athletes face the camera).
**E (spectacle A/B/C, identical event, authored smash):** `spectacle_tiers_A_B_C.webm`, `tiers_A_B_C_sheet.jpg`. A restrained (no hit-stop/push/effects, natural closure only); B selective (smash shock + chalk, 70 ms hit-stop, small push); C signature (+ contact flash at the registered racket head, vignette pulse, 1.4× hit-stop, 1.15× push). `authored_reduced_motion.webm` shows tier C with reduced motion = restrained. Recommendation: **B default, C only via `presentationTier`**; A is the fallback and reduced-motion path. Ball trail is a 5-sample fade only while fast.
**Effect budget reconciliation (art layer):** `selectEffect` cap (2/rally) and cooldown (1.2 s) bind non-decisive contacts only; a decisive contact always plays its one effect (never reduced-motion); `presentationTier` adds the signature budget (decisive smash or match point; ≤3/match; ≥20 s apart, match point exempt from the cooldown). 18 unit tests.
**F (measured):** software-rendered Chromium, 600×660 canvas: median 1.8 ms / p95 3.4 ms per frame for the authored smash with tier C (CPU raster in headless, not a phone; phone performance unmeasured). Asset size above. Reuse across athletes/equipment: pipeline is per-sheet; racket and equipment recolour stay runtime concerns (the sheets are racket-free, so racket skins reuse the same sockets).

## 5. Reference pack for the owner's AI Studio route
`reference-pack/missing_frames_spec.json` (frame list, poses, anchors, identity lock, prompt template, acceptance commands) and `alex_rear_identity_and_pose_reference.png` (13 current frames on the magenta key). Uses project-owned references only.

## 6. PR79 integration contract (compact; presentation only)
- Consume `AthleteActionKind` and `actionProgress` from the authoritative engine; never feed anything back. Results, scoring and saves stay in gameplay; closure/score animation is presentation timing.
- Sprites: load `authored/<pack>/manifest.json` + PNG; draw with foot anchor at the athlete's ground point; per-action key table like `SMASH_KEYS` (frame id + `until` progress; hold the contact frame across `CONTACT_AT`); keep the atlas `handX/handY` (PR79's skin snap resolves the grip); take ball contact from the racket head only for *presentation* markers, never to move the engine ball.
- Closure variants: ordinary point = `winner_floor|error_net|error_out|double_bounce` plan (score at `plan.scoreAt`, reaction `pickWinnerReaction/pickLoserReaction`, no slow-mo beyond 0.9×); exceptional = `smash_winner|winner_glass` (hit-stop ≤70 ms, slow-down ≥0.6×, push ≤0.45) and, if budget allows, signature tier. All of it off under reduced motion.
- Do not reimplement `closure.ts`/`spectacle.ts`; import them. The lab bundle and page are not part of runtime.

## 7. Rejected / limits
Rejected: more procedural deformation (STOP per Atlas); local diffusion; installing third-party connectors; building a sprite-animation framework. Limits: single athlete and single action proven; stepped limited animation, no in-betweens; follow-through poses are borrowed forehand poses; racket scale (0.42 × figure height) is a readability choice, not true-to-life; hand sockets from a colour heuristic (verified visually on 10/13 frames, 3 unverified); no human/physical playtest; no sound work done (existing `soundFx.ts` cues untouched).

## 8. Recommendations
KEEP: extraction + audit + QA pipeline (the socket audit is a re-check tool for new sheets, not a correction table); authored smash sequence as the proof; tier B default, A fallback. ITERATE: commission the §5 frames (overhead load/follow/land, rear backhand, serve) and re-run the lab; adopt WebP runtime packs. DEFER: reactions beyond posture, signature tier tuning until a human playtest, other athletes.
