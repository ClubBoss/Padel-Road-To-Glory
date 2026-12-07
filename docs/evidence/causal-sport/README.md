# MC VIII - bounded causal sporting proof (HOLD)
Base: 3b2993a116d3d48c740973b54a6778181e245a3f (MC VII).
Route: /delta/?sportfirst=4 ; new save key padel_road_to_glory_experiment_causal_sport_v1.
MC VII route 3 and MC VI route 2 remain unchanged. No migration or monetization.

## Reproduction
- npm run typecheck; npm run lint; npm test; npm run balance:sim; npm run build
- tsx scripts/check-athlete-kit.ts --sporting-baseline > docs/evidence/causal-sport/career-baseline.json
- tsx scripts/check-athlete-kit.ts --sporting-candidate > docs/evidence/causal-sport/career-candidate.json
- tsx scripts/check-causal-sport.ts > docs/evidence/causal-sport/controlled.json
- With a local preview on port 4698 and Playwright installed, PADEL_BROWSER_ROOT=<playwright root> tsx scripts/smoke-causal-sport.mjs
- Browser captures are automated mobile-sized Chrome, not human or device acceptance.

## Design
Existing points keep their legacy semantics unless the challenger resolves a lob, glass retrieval or smash in a non-error exchange. Named deterministic stage draws, bounded positional consequences, explicit conditional execution, actual finishing events, and validation of the recorded causal branch. Non-targeted trajectories remain illustrative; no full physics or individual-player simulation. Existing signatures are contextual only; no new technique tree. Cues are localized. V3 Glass/Precision mastery counts won points following successful actual retrieval/lob instead of a terminal defensive winner, with unchanged thresholds and payout rules. Prior receipts and V1/V2 remain intact. V3 is experimental and requires review; styles tours are included in simulations, mastery completion is not comprehensively validated.

## Results
120 simulated careers, 17,280 settled sets, same policies and starting seeds (point streams and trajectories differ between engines). Ordinary Elite 12/12 baseline vs 11/12 candidate, median among completions 111 vs 135. Common-only 12/12 vs 8/12. Low engagement Elite eligible 5/12 vs 0/12; Crown 12/12 vs 8/12, maximum loss streak 42 vs 55. Free recovery low engagement eligible 12/12 vs 4/12, completion 1/12 vs 0/12. All runner ledger, PP, entitlement, exactly-once, and periodic save assertions passed. Do not adopt candidate as career default. No balance tuning after observing results.

Controlled: 16 factor arms x 3 requested actions x 1024 indexed inputs. Denominators distinguish attempts and success; smash only follows short lob. Base deep lob 601/1024, glass retrieval 692/1024 (346 won points after retrieval), smash conversion 206/407 opportunities. Precision signature 653/1024 lobs, glass signature 737/1024 retrievals. Point-win intervals are paired normal approximations over the deterministic seed cohort, not population/human confidence intervals. Gear comparisons add half the actual catalog bonus to pair axes; not earned inventory trajectories.
Actual engine matchup: 108 cells x 128 sets = 13,824 simulated sets, 4 synthetic equal-mass builds, 3 existing Arena rivals, 3 plans, 3 partners. Attacker wins most in all three pooled rival profiles; no evidence of balanced soft counters. Absolute success is low, so this is a stress test, not endgame calibration.
Architecture sensitivity: 432 cells x 64 sets = 27,648 projected sets, from 12 candidate ordinary career checkpoints at 24/72/144 sets. A retains permanent growth; B removes all permanent baseline growth and uses current limited signatures; C retains 60% of permanent growth plus current signature. Basic vs earned effective-axis delta, no new competency implementation. Fresh frozen partner and readiness for all arms; eligible signatures projected for control/agility only. Not complete B/C architectures, no actual economy/progression rerun. B wins zero at these checkpoints; C underperforms A. A remains control; test better bounded competency model separately, do not infer globally optimal gear share.

## QA and limitations
Local typecheck, strict lint, 286 tests/71 files, inherited balance, build pass. Vite existing chunk-size advisory. Local dependencies copied from identical manifest/lock baseline; hosted frozen lock run is authoritative. Browser EN 393 and RU 320 causal cue, draft reload, result settlement/reload and unchanged MC VII storage pass. Browser cross-tab race and human/physical device gates are not closed here. No evidence of human retention, WTP, conversion or LTV. Rating, presets, full technique tree and new content deferred. No Atlas writes. KEEP VII, ITERATE causal proof, HOLD promotion.
