# Live practice, Masterclass IV: mastery and a complete match slice

Unrewarded, isolated, deterministic. No career, economy or save changes. `balance:sim` output is byte-identical.

## What changed
- **A. Continuous intelligence.** Each receiver now has its own reaction time and a graded anticipation
  (awareness grows as `(age/tau)^1.5`, blending rest position into the planned target). Pressure target depth
  follows the aim drag length (`pressureDepth`), and smash/pressure/open-space arcs depend on a continuous contact
  comfort instead of a hard availability gate. This removed the Pressure reachability cliff.
- **D. Control holdout outlier.** The earlier 83% Control result in the `high` scenario came from the discrete overhead
  gate (stretch < 0.8): one build path got a ~37 m/s unreachable smash. Replaced by continuous comfort. **Caveat:**
  Control still tops `high` in the regenerated holdout (82%, Agility 69%, Balanced/Power ~30%) so the outlier is
  reduced elsewhere but not closed. This is reported as an open finding, not tuned away to equalise rates.
  See `docs/game-feel/control-investigation.txt`.
- **F. Natural closure.** When a point is scored the result is frozen, then the ball keeps moving (dead-ball physics:
  floor bounce, wall reflection, rolling friction) and athletes brake and settle for ~2.2 s. Score is counted once;
  replay data is unaffected (closure is presentation only).
- **E. Match slice.** `?mode=match` plays first to 7 points over six scenarios, alternating receiver side (far-receive is
  a 180 degree rotation). Limits: starts are alternating feeds, not legal serves; no deuce or golden point; no rally cap
  (about 4-7% of points reach the 60 s limit; 107 timeouts over ~2400 benchmark points).
- **G. Signature moments.** Cue tiers normal / strong / exceptional (speed > 24 / > 30 m/s, off-glass recovery winners),
  restrained vs enhanced setting, reduced motion respected.
- **Replay parity.** Browser/Node floating point mismatch was caused by `**` with non-integer exponent; replaced with
  multiplication and sqrt. Chromium smoke compares exactly again.

## Evidence (`docs/game-feel/`)
kernel-benchmark discovery/holdout, kernel-ablation, agency-benchmark discovery/holdout, control-investigation, match-benchmark.
Match benchmark (200 matches): near wins 45%, points per match p50 12 (p10-p90 9-14), match length p50 233 s,
receiver wins the point near 48% / far 50%.

## B/C. Why Move-only does not beat Auto
Scripted Move-only policies tie Auto within noise, and Move+Aim pressure helps Power/Balanced builds (52%/48% vs 40%/43% Auto)
but hurts Agility/Control (47%/48% vs 52%/62%) because Auto already finds their strong openings and the scripted aimer lengthens
rallies (shots/pt 30+). These are scripted policies, not human skill evidence. No manual bonuses were added and Auto was not weakened.
2D aim is partially present: drag direction sets pressure vs finesse and drag length sets pressure depth.

## Recommendation
KEEP the closure, graded anticipation and match slice. ITERATE builds (Control `high` outlier, Agility expression) and rally-length cap.
DEFER serve rules and career wiring (see `live-practice-career-mapping.md`).
