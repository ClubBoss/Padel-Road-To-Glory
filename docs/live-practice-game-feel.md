# Live practice: game-feel wave

Branch `claude/project-thread-6awhnt`, from the accepted live-practice SHA `d180e6f` (career baseline `d67ece5` untouched). Simulation rules for default (Balanced vs Balanced) play are unchanged: same fixed 60 Hz step, same seeds, same replay format (a new optional `styles` field defaults to Balanced).

Owner feedback addressed: (1) excess athlete rotation, (2) too fast, (3) manual control only hurts, (4) court too small, (5) too much UI, (6) tactical styles must stay meaningful.

Reproduce numbers: `bun scripts/game-feel-evidence.ts` (output saved in `docs/game-feel/evidence-output.txt`). Before/after captures are in `docs/game-feel/` (393x852).

## 1. Locomotion coherence

Root cause (confirmed in `practiceFrame.ts`): sprite side came from the sign of `vx` every frame, threshold 0.35 m/s, and stride phase advanced 4 frames per ~0.95 m, cycling through sequences that interleave ready/recovery frames at about 20 frames/s.

Fix (`locomotion.ts`, presentation only, never touches simulation state): the run pose needs 3.4 m/s to start and drops below 1.3 m/s, with a 0.5 s dwell; the sprite side flips only after a lateral reversal above 2.0 m/s has been held for 0.5 s; lean is smoothed; stride runs at roughly 0.95 frames per metre, 2 frames per stride. Slow and mostly forward/back movement keeps the padel-ready stance. Existing artwork only.

| Metric (auto rallies, 72 points) | Before | After |
| --- | --- | --- |
| Sprite pose changes per athlete-second | 3.49 | 1.64 |
| Left/right sprite flips per athlete-second | 1.01 | 0.01 |

Limit: no dedicated lateral-shuffle or backpedal art exists, so a fast sidestep still uses the run pose. Needs owner review on device.

## 2. Pace and readability

Fixed timestep kept. Presentation pace multiplies wall-clock time only (`?pace=` or the menu: 1.0 / 0.85 / 0.75), identical for Auto and manual; no manual-only slowdown. Default is 0.85x, an experimental starting point. At 1.0x a mean point is 18.5 s and 1.29 strokes/s; 0.85x gives 21.8 s and 1.10 strokes/s; 0.75x gives 24.7 s and 0.97 strokes/s.

Readability aids (no outcome effect): a 9-sample ball trail, and a soft teal landing marker on the floor showing where an unbounced ball will first land. The deeper anticipation questions (AI replanning, 83 ms windup, 2.4 s prediction) were not changed; changing them would alter Auto and the recorded replays.

Not verified: which pace feels best. That needs a human play session.

## 3. Court-first UI

The lab layout (title, scenario tabs, goal text, score bar, action buttons, help paragraph) is gone from the match view. The court is now the full-screen touch surface; permanent UI is a back button, a compact score pill (with a manual-control indicator), pause and a menu button. Scenario, pace, tactics, language and restart live in a bottom-sheet menu that pauses the rally. Help text shows only as a short hint before the point starts. Results appear as one card with Play again.

The accepted C+ stage is scaled 1.07x and centred (`courtFirstStage`), which enlarges the court and athletes without cropping any court line. Larger enlargement would crop the near baseline corners at 393 px wide; a tighter crop would need new art and was not attempted. Landscape was not touched.

## 4. Positive sporting agency

Matched start states (same scenario and seed), Alex steered by a simple policy, everything else Auto, 300 seeds per cell, percentage of points won by Alex and Mateo:

| Policy | Reach | Glass | Coverage |
| --- | --- | --- | --- |
| Auto | 51% | 62% | 56% |
| Hold the back and shadow the ball side | 73% | 82% | 70% |
| Rush the net after hitting | 32% | 22% | 32% |
| Walk away from the ball | 0% | 0% | 48% |

So a good positioning decision beats Auto, a naive net rush and a bad decision both lose. Caveat: this also shows Auto's idle position (mid-court) is not optimal against this kernel's shot model, so a stay-deep decision is strong. Auto was left unchanged on purpose. The joystick (dead zone, throw, braking, handoff) was only changed so that taps on buttons no longer arm it; sensitivity tuning needs real-device play.

## 5. Tactical styles

`STYLE_PROFILES` in `simulation.ts` reuses the career taxonomy (Balanced, Net Pressure, Patient Defense) in the live kernel: resting depth, net occupation, attack threshold, flat versus safe arc, risk (aim scatter), lob depth, short-corner use and partner cover width. Selectable per team in the menu or with `?near=` / `?far=`. Win % of row vs column (sides averaged) and mean point length:

| | Balanced | Net Pressure | Patient Defense |
| --- | --- | --- | --- |
| Balanced | 50% / 19 s | 44% / 21 s | 39% / 16 s |
| Net Pressure | 56% / 21 s | 50% / 26 s | 59% / 16 s |
| Patient Defense | 61% / 16 s | 41% / 16 s | 50% / 11 s |

No style dominates (range 39 to 61%), but Balanced, the baseline, is the weakest and should be revisited. The profiles are a first representative cut, not a rebalanced career-grade model; they do not consume `rivalProfiles.ts` data yet.

## Verification

Typecheck, lint, 381 tests (13 new) pass; `balance:sim` output identical to the baseline; production build succeeds; `scripts/smoke-live-practice.mjs` (updated for the new menu, run at `pace=1`) passes in Chromium including replay equality for all recorded points.
