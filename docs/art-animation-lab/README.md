# Premium Art & Animation Lab (isolated, not wired into the game)

Branch `claude/project-thread-tkytlg`, from accepted main `d67ece5`. Touches only `src/lab/artAnimation/`, `public/lab/art-animation/`, `scripts/build-art-lab.mjs` and this folder. No gameplay, career, economy, dependency or workflow change.

## What it is
Pure, deterministic TypeScript (no DOM, no `Math.random`) that layers motion on the **existing accepted C+ cut-out frames** (`public/assets/hybrid-art/*`). It does not claim premium authored animation; it is a procedural layer (Atlas: procedural *rig* iteration is STOP, so this is bounded to timing, posture and presentation, and never touches contact or trajectory).

| Module | Purpose |
|---|---|
| `motion.ts` | `strokePose` load → strike → follow → recover with foot-pivoted lean, crouch, leap (smash), shadow shrink; `runCycle`, `splitStep`, `idleBreath`, `composePose`, `hitStopMs` (selective, 0 under reduced motion), `frameFor` (picks an existing frame) |
| `closure.ts` | `planClosure(ending)` beats contact → flight → settle → reaction → score → reset; **score may change only after the ball is dead and the reaction has started**; bounded slow-down (`timeScaleAt`, ≥0.6), camera push; `ballSettle` decaying bounces + roll |
| `reactions.ts` | Temperament-based winner/loser reactions (composed/fiery/playful/stoic), staggered so loser acknowledges after the winner pop; ends neutral |
| `spectacle.ts` | Budgeted effects (≤2 per rally, 1.2 s cooldown, ordinary serve/return none), seeded particles, input = existing `SpectacleKind` from `bplus/spectacle.ts` |

## Preview
Open `public/lab/art-animation/index.html` (after `node scripts/build-art-lab.mjs`; bundle is committed). Scenarios: smash winner, glass scramble → net error, reaction gallery; selector for Baseline (score snaps, no reaction) vs Lab; reduced-motion toggle.
Footage (rendered with Playwright/Chromium, encoded with ffmpeg VP9): `smash_lab.webm` vs `smash_base.webm`, `smash_red.webm` (reduced motion), `glass.webm`, `reactions.webm`, plus contact sheets `*_sheet.png`.

## Integration note (for the Sporting-Experience stream, later)
1. `integratedMatch/PadelMatchRenderer.ts` already draws actors from `actionProgress` and `kinematics`. Replace/augment its kinematics with `strokePose(kind, actionProgress, side)` composed with `runCycle(stridePhase, speed)`; the renderer already pivots at the foot anchor. Map `AthleteActionKind` → `StrokeKind` (forehand, backhand, serve, volley_*→volley, lob, bandeja, smash, glass_recover_*→glass_recover).
2. Point end: when the engine reports the point winner, call `planClosure(ending, {matchPoint, reduced})`; hold the scoreboard/store commit until `plan.scoreAt` (UI timing only; the result is already decided and saved by the engine). Drive winner/loser with `pickWinnerReaction/pickLoserReaction` + `reactionPose`; the `celebrate` frame exists only for Alex front, others use `ready` + posture (a coverage gap, below).
3. Spectacle: feed `spectacleEvent().kind` to `selectEffect`, keep a per-rally `BudgetState`, render `emit()` particles; `reduced` must come from the app reduced-motion setting.
4. Nothing here alters trajectories, contact timing or rewards. Do not use hit-stop on the engine clock, only on presentation time.

## Honest limits
- Only frames that exist: no rear backhand for Alex, no overhead/serve bitmap, no `celebrate` for Mateo/Leo/Mia, so smash shows the forehand bitmap with a leap. Closing this needs new authored frames (owner's AI Studio route), not more procedural work.
- Tuning is by eye from stills/video, not playtested. Reaction readability, hit-stop feel and slow-down need human playtest (Atlas: human/physical gates OPEN).
- Effects are original procedural shapes; no third-party assets used. Court/sprites are the owner-attested assets (see `docs/integrated-match-asset-provenance.md`).
- Tools actually used: Playwright Chromium for rendering, ffmpeg for encoding, esbuild for the bundle, Pillow for contact sheets. No image-generation or animation tool was used.

---
**Masterclass II (authored sequence, pipeline, tiers, PR79 contract):** see [MASTERCLASS_II.md](MASTERCLASS_II.md).
