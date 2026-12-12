# Wave V.A: RPG progression calibration

Stacked on PR91 `e0e7186899d04273f7b63dc4d5a8ca47fc76e5a2`. PR91, PR89, PR88, PR83 untouched. Disposable career only; no economy, reward, save-authority or global kernel-coefficient change. Default off.
Reproduce: `tsx scripts/wave5/{chain,sensitivity,decompose,challenge,devcurve,career}.ts` (env in each header). Evidence: `/mnt/project-files/wave5/` (SHA256SUMS).

## Confirmed causal chain (hero builds, other three athletes fixed, Auto, paired seeds)

1. **Projection saturation (primary, confirmed).** `physicalAxisV1` marginal build per earned point is 0.52 at 4, 0.24 at 13, 0.13 at 21, 0.06 at 30. Kernel speed/reach/scatter terms are linear in build, so one earned point is worth about 4x less at the advanced stage than at the start.
2. **Kernel realisation is roughly linear but modest.** +2 build on all hero axes (N=400/stage): +0.006 (early, noisy), +0.022 (intermediate), +0.028 (advanced) match-point share, about +2 / +10 / +11 wins/100. About +5 wins/100 per build unit on all axes at intermediate and advanced.
3. **Per axis (+2 build, N=400):** Intermediate/advanced: Control +5..6 wins/100, Agility +3..5, Power +0.5..1.5; early cells are noise (-3..+5). All within roughly +-6.5 noise, so only the ordering Control > Agility > Power is suggested, not proven. Power only flattens arcs (0.06*axis) and trims pace-error scatter; Auto picks its shot from profile and target, not from Power, so Power is nearly inert downstream. Exact smash cap (34 m/s, Wave IV.A) is already near the advanced contact. Not fixed here: it needs a coefficient or Auto-behaviour change (out of scope; flagged).
4. **Physical limits, arrival/recovery.** Agility +2 build trims mean recovery 19.5 to 18.9 ticks and widens the reach envelope; Auto whiffs are 0 in all cells. Not the bottleneck.
5. **Doubles.** Partner +2 alone is +0.0 to +1 wins/100; hero+partner is additive. The existing coordination correction (racket-coordination-v1) is kept unchanged.
6. **Assisted vs Auto.** Same build lift gives a similar effect (intermediate +14 vs +10, advanced +6 vs +11, all within noise): no evidence Auto realises less of an upgrade.
7. **Statistical noise.** Paired per-set match-point-share SD about 0.12, so 600 paired sets resolve about +-0.01 (+-5 wins/100). A single ordinary +1 upgrade is worth 0.2 to 0.5 wins/100 under any bounded curve and is never visible per match. Progress must be judged cumulatively.
8. **Range is the hard bound.** Builds are capped at 10, so a curve can only move reward between early and late; total 6 to 30 earned development is worth about +0.05 to +0.06 match-point share in either curve.

## Challengers (same execution, same kernel, all four athletes mapped by the same actor-local function)

- A: PR91 `physical-coordination-v1`, `1+9(1-exp(-e/12))`.
- B: exponential, tau 20 normalised to 10 at 40 earned. Late slope +40%, but the measured gain over A is within noise (advanced +9 earned: pts +0.017 vs +0.014); and it lowers early builds. Rejected.
- C: `physical-progression-v2`, `1 + 9*min(1, e/36)`. Justified by finding 1.

Discovery (N=600/cell) and holdout (new seeds, N=600/cell), hero +9 earned on all axes, win-rate change per 100 sets (95% CI):

| stage | A discovery | A holdout | C discovery | C holdout |
|---|---|---|---|---|
| early | +11.5 (5.2) | +10.7 (5.7) | +5.0 (5.5) | +3.8 (5.5) |
| intermediate | +10.0 (5.4) | +6.0 (5.4) | +14.3 (5.3) | +10.7 (5.6) |
| advanced | +1.7 (5.2) | +4.5 (5.4) | +18.3 (5.5) | +12.8 (5.5) |

Development grid, hero all axes 6 to 30 earned vs career-level rival (14), N=300, discovery: A win 24/30/34/36/44%, C 37/39/44/50/54%; vs stronger rival (20): A 17..34%, C 21..49%; vs weaker (10): A 30..58%, C 35..64%.

Result: v2 reallocates reward from the first points to the mid and late career (and gives a higher ceiling against strong rivals). It does not increase total development value, and early upgrades are worth less (replicated in holdout). It also lowers the absolute build of every athlete, so early stage fixtures get easier (hero base win vs the same rivals: intermediate 0.29 to 0.39, early and advanced unchanged within noise).

## Career proof (disposable career, 12 matched careers x 3 scenarios x 14 sets, discovery and holdout)

No detectable development effect in either version inside a 14-set window: ordinary training adds about +1.3 earned per axis, worth +0.3 build (v2) or +0.65 (v1), i.e. 1 to 3 wins/100 against noise of +-7. Paired same-opponent train-minus-none: v1 +2.6 / -2.6, v2 +4.0 / -6.1 wins/100 (discovery / holdout), all CI cross 0. Do not use short career windows to claim progression; use the controlled grid. Overall early-career win rate (none scenario): v1 0.32 / 0.40, v2 0.49 / 0.51 (a re-baseline, not progression). All sets settled exactly once; replay verified.

## Decision and limits

Recommended: keep PR91 `physical-coordination-v1` as default; `physical-progression-v2` (`?liveCareer=1&physical=2`) is a default-off candidate that helps mid/late development and costs early reward. Owner decision (product): accept the early cost, or keep v1. Hybrid options are bounded by the 1..10 range; raising the ceiling is a coefficient change and was not tried.
Versioning: new scale `physical-progression-v2`, kernel `live-kernel-physical-progression-1` (same replayer, setupDigest binds the scale). v1 records, receipts and checkpoints are unchanged and cross-scale relabelling is refused (tests).
Rollback: ignore `physical=2`; PR91 `e0e7186` unchanged.
