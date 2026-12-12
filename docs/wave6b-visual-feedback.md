# Wave VI.B: visual game feel

Authority: Atlas §47.200–§47.202, T06.03, H46. Base: PR94 `b2f3f215d291000d6b96cc819c9ce81953ef73ca` (`claude/wave6a-match-pacing`). Opt-in presentation-only route: `/?liveCareer=1&physical=1|2&execution=power-v1&visual=feedback-v1`. Default (without `visual=feedback-v1`) and shared renderer callers retain bit-identical PR94 presentation; physics, AI, scoring, rewards, replay, and 1x/2x/3x pacing are unchanged.

## What changes

1. **Shot contact & impact feedback** (`practiceFrame.ts`, `PadelMatchRenderer.ts`):
   - Populates the existing `impactBurst` slot from real kernel stroke events (10-tick window, intensity & restrained tint derived from real ball speed and pressure/finesse resolution: warm gold for pressure/smash, cool sky for lob/finesse, crisp ivory for standard drives) with a brief sweet-spot flash core and expanding ring (off under `prefers-reduced-motion`).
   - Populates `ball.squash` for 4 ticks on real stroke or floor contact (`0.8 -> 1.0` recovery).
   - Enables the existing `renderGlassPlaneHighlight` for `side_left` and `side_right` glass planes in addition to `rear_near` and `rear_far`.
2. **Ball tracking & trajectory readability** (`locomotion.ts`, `LivePractice.tsx`, `practiceFrame.ts`, `PadelMatchRenderer.ts`):
   - Records ball trail samples per simulation tick (`LocomotionTracker.recordBall`) so the trajectory arc stays smooth and continuous at 1x, 2x, and 3x instead of thinning out at accelerated speeds.
   - Adds a subtle dark backing stroke and slightly higher core contrast on the ball trail (up to 10 segments, with subtle cool tint on lobs), plus a soft penumbra + crisp core on the ball ground shadow for height readability.
   - Visually distinguishes `floorBounces` by `kind`: expanding ripple + early contact pip for real bounces, dashed target ellipse + center dot for predicted landing, and crisp reticle ellipse for manual aim.
3. **Animation responsiveness & control authority cues** (`practiceFrame.ts`, `PadelMatchRenderer.ts`, `LivePractice.tsx`):
   - Populates grounded knee-bend `kinematics.crouchPx` (`0..2.5px`, within the `0..3.5px` contract and off under `prefers-reduced-motion`) during preparation coil and stroke load into contact.
   - Reflects live `authority` (`auto` vs `manual`) on Alex's grounded turf ring (crisp mint-teal ring + subtle outer halo under manual control, warm gold on active strike, restrained slate-teal in Auto).
   - Auto-expires transient bottom cues (`floor`, `rearGlass`, `recovery`, `lob`, `whiff`, `downgrade`, `smash`, `takeover`) after ~75–110 simulation ticks so `"First bounce"` no longer stays pinned for the entire rally.
4. **Narrow-screen header score wrap** (`livePractice.css`):
   - Adds `white-space: nowrap` to `.live-practice-score` and `.live-practice-points` and tightens narrow-screen (`<= 359px`) score padding/gap/size so `0–0` / `30–15` stays single-line at 320px in EN and RU with zero overlap.

## Checks

- `bun run typecheck && bun run lint && bun run test && bun run build`: 0 type/lint issues, all 119 test files passing (including new `src/experimental/livePractice/visualFeedback.test.ts` and `playbackSpeed.test.ts`).
- `node scripts/qa/wave6a-pacing-browser.mjs` against PR94 baseline (`b2f3f21`):
  - 320px / 393px EN & RU layouts: `overlap: false`, 0 axe violations, 0 console errors, single-line score pill at 320px.
  - Takeover & touch cancel at 3x: returns immediately to 1x with `"You have control · 1×"`, 0 stale swings.
  - Complete 3x Auto career set: `4–0`, `26` attempts, `matchId: 0e913fda660c60`, `outcomeDigest: 1df911de79a058`, `claimsAfterReload: 1`.
- Matched 1x & 3x performance vs PR94 baseline (`b2f3f215d291000d6b96cc819c9ce81953ef73ca`, 3 interleaved trials each under `no-preference` motion):
  - `feedback-v1` 1x & 3x: `frameP50 = 16ms`, `frameP95 = 16ms`, `frameMax = 16ms`, **0 long tasks across all 6 candidate trials** (confirming the earlier single trial-0 106ms long task was cold-start jitter; PR94 baseline had 1 trial-0 215ms long task and 0 thereafter).
  - Reduced motion (`prefers-reduced-motion: reduce`): disables `impactBurst`, `floorBounces`, `crouchPx`, and `ball.squash`.

## Rollback

Revert this commit to return cleanly to PR94 (`b2f3f21`).
