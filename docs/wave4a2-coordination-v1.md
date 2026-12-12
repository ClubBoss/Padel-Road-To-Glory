# Wave IV.A2: Doubles Coordination Closure

Stacked on PR89 3657e14d0c6b5d3e17adfd7e65ab6936abbe1029. Experimental, practice route only
(`&capability=2`), selected by serialized `racket-coordination-v1`. capability-v1 (`&capability=1`) and A/B/C are unchanged.
Both pairs run identical rules. No physical coefficient, reach, Auto advantage or guaranteed return changed.

## Root cause (reproduced: wrong-way 14 ticks, intensity 1, seed 16)
`findIntercept` returns the first probe sample where the nearer athlete can reach the ball. When Alex has been displaced the
wrong way, no sample is reachable by estimate any more, and the function fell back to the **last** probe sample
(~2.4 s ahead, after the glass rebound). The chaser there is whoever is closer in distance, which is Mateo, so at
tick 92/96 the role flipped, Alex became the cover and walked to the opposite side while the ball he was almost
reaching (slack -0.27 m, best of the pair) was abandoned; Mateo was also infeasible (-0.56 m). Not an athlete-speed effect:
same partner build in all stages. Result: ball dies on second bounce.

## Correction
When nothing is clearly reachable, keep the **most reachable opportunity** (largest reach slack of either athlete)
instead of the last sample, and add 0.1 m slack hysteresis so the incumbent chaser keeps the role unless the partner
is clearly better. Early stage still hands over when the partner is genuinely better (0.35 m hysteresis was tried and
rejected: early partner returns 144 to 72).

## Measurements (glass grid 17 delays x4 intensities x8 seeds = 544/stage, same construction as the IV.A probe)
| Stage | Version | Alex | Partner | No return | chaser switches/trial |
|---|---|---|---|---|---|
| early | D (cap-v1) | 384 | 144 | 16 | .265 |
| early | A2 | 408 | 120 | 16 | .221 |
| intermediate | D | 424 | 0 | 120 | .221 |
| intermediate | A2 | 440 | 0 | 104 | .088 |
| advanced | D | 424 | 0 | 120 | .221 |
| advanced | A2 | 448 | 0 | 96 | .074 |

Remaining no-returns are all large wrong-way drifts (>=15-17 ticks at intensity .75-1, or 21 ticks at .5). Trace of
delay 17 / .75: Alex chases at full effort and arrives ~1.2 m short while Mateo is 5.6 m across the court; neither can
legitimately reach it. Not forced.

Auto full points (6 scenes x 96 seeds per stage per receiving side, identical rules both pairs): second-bounce points
early 168/180 -> 130/144, intermediate 204/176 -> 159/139, advanced 234/225 -> 176/166; strokes +9-12 %;
flight chaser switches per point lower or equal in every cell (e.g. intermediate near .615 -> .502). Near win count in
these scenes drifts slightly down (e.g. early near 222 -> 202 of 576) because the opposing pair improves under the same
rule; deliberately not tuned toward any win rate. Replay parity 100 % (all 544 glass trials, all Auto points).

Mirrored side: the receiving-pair code is team-symmetric; Auto far-receiver runs show the same direction of change.
Manual takeover: glass trials use real manual input from tick 73, then Auto resumes; chaser logic is unchanged for manual
authority (`actor === alex && input` still overrides target).

## driveToCapped infeasible flight
Instrumented 442 278 `driveToCapped` calls over the full grid (96 seeds, all stages, both sides, manual+Auto): 0 returned false.
Not reachable in tested legitimate play; no code change. Limitation: no proof over every conceivable ball state (unchanged
from IV.A). The hit-time call site (simulation.ts ~934) still ignores a false return.

## Reproduce
`tsx scripts/wave4a2/trace-glass.ts [stage]` (V=A2 for the new version), `SEEDS=96 tsx scripts/wave4a2/a2-grid.ts > out.json`,
`python3 scripts/wave4a2/summarize.py out.json`. Evidence: /mnt/project-files/wave4/a2/ (SHA256SUMS).

## Gate A2: PASS with stated limits
Cause confirmed; intermediate/advanced no-return -13 % / -20 % and seed-16 case fixed; early stage and switching not worse;
replay deterministic; targeted tests (`coordinationV1.test.ts`) green. Limit: the unreachable tail remains by design.
